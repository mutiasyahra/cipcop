/**
 * lib/excel-parser.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Parser dan validator baris Excel untuk import ke sanitasi_records.
 * Memenuhi seluruh spesifikasi Poin 3 & Poin 5:
 * - Pembacaan kolom via NAMA HEADER (case-insensitive & toleran spasi).
 * - Deteksi kolom lama (waktu mulai, selesai, durasi, status) -> diabaikan dan dilaporkan.
 * - Status dihitung ulang dari Result vs Std TPC (hitung selisih vs isi file).
 * - Wajib: Tanggal, Shift, Station, Result, PIC, SPV.
 * - No Batch opsional. Peringatan bila batch_id sudah dipakai di catatan aktif lain.
 * - Periodic beda default station DITERIMA dan dilaporkan (selain Batch/Week/Month ditolak).
 * - Before opsional (boleh kosong / kolom tidak ada).
 * - Tanggal masa depan dan duplikat ditolak.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { resolveStationAlias, STATION_MAP } from "./master-station-data";
import { NILAI_PERLU_TINJAUAN } from "./config-asumsi";
import { hitungStatus, type BulkImportRow, type StatusSanitasi } from "./db";

export interface ImportWarning {
  rowNum: number;
  type: "PERIODIC_DIFF" | "BATCH_REUSED" | "STATUS_RECALCULATED";
  pesan: string;
}

/** Satu baris yang berhasil divalidasi */
export interface ValidRow {
  valid: true;
  rowNum: number;
  data: BulkImportRow;
  computedStatus: StatusSanitasi;
  fileStatus?: string | null;
  warnings?: string[];
}

/** Satu baris yang ditolak beserta alasannya */
export interface InvalidRow {
  valid: false;
  rowNum: number;
  alasan: string;
  rawData: any[];
}

export type ParsedRow = ValidRow | InvalidRow;

export interface ParseResult {
  valid: ValidRow[];
  invalid: InvalidRow[];
  totalRows: number;
  ignoredColumns: string[];
  statusDiffCount: number;
  warnings: ImportWarning[];
}

/**
 * Cek apakah nilai termasuk kategori "Perlu Tinjauan" (TNTC, <10, dll.)
 */
function isNilaiPerluTinjauan(val: string): boolean {
  const upper = val.trim().toUpperCase();
  return NILAI_PERLU_TINJAUAN.some((v) => v.toUpperCase() === upper);
}

/**
 * Parse tanggal dari berbagai format Excel:
 * - String "YYYY-MM-DD" atau "DD/MM/YYYY"
 * - Angka serial Excel (44927 = 1 Jan 2023)
 */
function parseTanggal(raw: any): string | null {
  if (raw === null || raw === undefined || raw === "") return null;

  if (typeof raw === "number") {
    const msPerDay = 86400000;
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const date = new Date(excelEpoch.getTime() + raw * msPerDay);
    if (isNaN(date.getTime())) return null;
    return date.toISOString().slice(0, 10);
  }

  const s = String(raw).trim();
  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  // DD/MM/YYYY
  const m1 = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m1) return `${m1[3]}-${m1[2].padStart(2, "0")}-${m1[1].padStart(2, "0")}`;
  // DD-MM-YYYY
  const m2 = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (m2) return `${m2[3]}-${m2[2].padStart(2, "0")}-${m2[1].padStart(2, "0")}`;
  // Coba Date.parse sebagai fallback
  const d = new Date(s);
  if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return null;
}

/**
 * Parse nilai result TPC dari teks bebas.
 */
function parseResult(raw: any): {
  resultTpc: number | null;
  nilaiAsli: string | null;
  perluTinjauan: boolean;
} {
  if (raw === null || raw === undefined || raw === "") {
    return { resultTpc: null, nilaiAsli: null, perluTinjauan: false };
  }
  const str = String(raw).trim();
  if (isNilaiPerluTinjauan(str)) {
    return { resultTpc: null, nilaiAsli: str, perluTinjauan: true };
  }
  const num = Number(str);
  if (!isNaN(num) && num >= 0) {
    return { resultTpc: num, nilaiAsli: str, perluTinjauan: false };
  }
  if (!isNaN(num) && num < 0) {
    return { resultTpc: null, nilaiAsli: str, perluTinjauan: false };
  }
  return { resultTpc: null, nilaiAsli: str, perluTinjauan: true };
}

export interface ColumnMapping {
  colTanggal: number;
  colShift: number;
  colProduct: number;
  colBatchId: number;
  colStation: number;
  colKategori: number;
  colPeriodic: number;
  colStd: number;
  colBefore: number;
  colResult: number;
  colPic: number;
  colSpv: number;
  colStatus: number;
  colStatusFg: number;
  // Kolom lama yang diabaikan jika ada di file
  colWaktuMulai: number;
  colWaktuSelesai: number;
  colDurasi: number;
  ignoredHeaders: string[];
}

/**
 * Deteksi letak indeks kolom berdasarkan NAMA HEADER (baris 0 file Excel).
 * Tidak peka huruf besar/kecil dan spasi.
 */
export function detectColumnMapping(headerRow: any[] = []): ColumnMapping {
  const norm = headerRow.map((h) =>
    String(h ?? "").toLowerCase().trim().replace(/\s+/g, " ")
  );

  const findIdx = (...keywords: string[]) =>
    norm.findIndex((h) => keywords.some((k) => h === k || h.includes(k)));

  const colTanggal = findIdx("tanggal", "tgl", "date");
  const colShift = findIdx("shift");
  const colProduct = findIdx("nama produk", "produk", "product");
  const colBatchId = findIdx("no batch", "batch id", "batch");
  const colStation = findIdx("station mesin", "station", "mesin", "alat");
  const colKategori = findIdx("kategori", "kat");
  const colPeriodic = findIdx("periodic", "periode");
  const colStd = findIdx("std tpc", "std", "standar");
  const colBefore = findIdx("before (opsional)", "before", "sebelum");
  const colResult = findIdx("result (after)", "result", "hasil", "after");
  const colPic = findIdx("pic", "operator", "pelaksana");
  const colSpv = findIdx("spv", "supervisor");
  const colStatusFg = findIdx("status finished good", "status finish good", "status fg", "hasil mikrobiologi finish good", "hasil mikrobiologi", "finish good");
  const colStatus = norm.findIndex((h) => h === "status" || h === "status tpc" || h === "status sanitasi");

  // Deteksi kolom lama yang diabaikan
  const colWaktuMulai = findIdx("waktu mulai", "mulai", "start");
  const colWaktuSelesai = findIdx("waktu selesai", "selesai", "finish", "end");
  const colDurasi = findIdx("durasi (mnt)", "durasi", "menit", "duration");

  const ignoredHeaders: string[] = [];
  if (colWaktuMulai !== -1) ignoredHeaders.push(String(headerRow[colWaktuMulai] || "Waktu Mulai"));
  if (colWaktuSelesai !== -1) ignoredHeaders.push(String(headerRow[colWaktuSelesai] || "Waktu Selesai"));
  if (colDurasi !== -1) ignoredHeaders.push(String(headerRow[colDurasi] || "Durasi"));

  return {
    colTanggal,
    colShift,
    colProduct,
    colBatchId,
    colStation,
    colKategori,
    colPeriodic,
    colStd,
    colBefore,
    colResult,
    colPic,
    colSpv,
    colStatus,
    colStatusFg,
    colWaktuMulai,
    colWaktuSelesai,
    colDurasi,
    ignoredHeaders,
  };
}

/**
 * Validasi dan parse satu baris array dari sheet Excel
 */
export function parseExcelRow(
  row: any[],
  rowNum: number,
  todayStr: string,
  colMap: ColumnMapping
): ParsedRow {
  const nonEmpty = row.filter((c) => c !== null && c !== undefined && c !== "");
  if (nonEmpty.length === 0) {
    return {
      valid: false,
      rowNum,
      alasan: "Baris kosong",
      rawData: row,
    };
  }

  const warnings: string[] = [];

  // 1. Tanggal (Wajib)
  if (colMap.colTanggal === -1) {
    return { valid: false, rowNum, alasan: "Header kolom Tanggal tidak ditemukan di file", rawData: row };
  }
  const rawTanggal = row[colMap.colTanggal];
  if (rawTanggal === null || rawTanggal === undefined || rawTanggal === "") {
    return {
      valid: false,
      rowNum,
      alasan: "DITOLAK: Tanggal kosong (sistem tidak mengisi turun secara otomatis).",
      rawData: row,
    };
  }
  const tanggal = parseTanggal(rawTanggal);
  if (!tanggal) {
    return {
      valid: false,
      rowNum,
      alasan: `DITOLAK: Format tanggal tidak dikenal: "${rawTanggal}". Gunakan YYYY-MM-DD.`,
      rawData: row,
    };
  }
  if (tanggal > todayStr) {
    return {
      valid: false,
      rowNum,
      alasan: `DITOLAK: Tanggal ${tanggal} berada di masa depan (hari ini: ${todayStr}).`,
      rawData: row,
    };
  }

  // 2. Shift (Wajib 1, 2, 3)
  if (colMap.colShift === -1) {
    return { valid: false, rowNum, alasan: "Header kolom Shift tidak ditemukan di file", rawData: row };
  }
  const shiftRaw = row[colMap.colShift];
  const shift = Number(shiftRaw);
  if (![1, 2, 3].includes(shift)) {
    return {
      valid: false,
      rowNum,
      alasan: `DITOLAK: Shift tidak valid: "${shiftRaw}". Harus 1, 2, atau 3.`,
      rawData: row,
    };
  }

  // 3. Nama Produk
  const product = colMap.colProduct !== -1 ? String(row[colMap.colProduct] ?? "").trim() : "";
  const productFinal = product || "-";

  // 4. No Batch (Opsional)
  let batchId: string | null = null;
  if (colMap.colBatchId !== -1 && row[colMap.colBatchId] !== undefined) {
    const rawB = String(row[colMap.colBatchId] ?? "").trim();
    if (rawB && rawB !== "-") batchId = rawB;
  }

  // 5. Station (Wajib via alias_station)
  if (colMap.colStation === -1) {
    return { valid: false, rowNum, alasan: "Header kolom Station Mesin tidak ditemukan di file", rawData: row };
  }
  const rawStation = String(row[colMap.colStation] ?? "").trim();
  if (!rawStation) {
    return {
      valid: false,
      rowNum,
      alasan: "DITOLAK: Station Mesin kosong.",
      rawData: row,
    };
  }
  let stationId = resolveStationAlias(rawStation);
  // Auto-disambiguate per Line berdasarkan produk jika nama generik digunakan
  if (stationId === "FruitFeeder" && productFinal.toLowerCase().includes("tam-tam")) {
    stationId = "PC_FruitFeeder";
  } else if (stationId === "Filler" && productFinal.toLowerCase().includes("tam-tam")) {
    stationId = "PC_FillerPC";
  } else if (stationId === "Filler" && productFinal.toLowerCase().includes("choc rock")) {
    stationId = "FL_FillerFlex";
  } else if (stationId === "TangkiChocolate" && productFinal.toLowerCase().includes("choc rock")) {
    stationId = "FL_ChocoTank";
  }

  if (!stationId) {
    return {
      valid: false,
      rowNum,
      alasan: `DITOLAK: Station "${rawStation}" tidak dapat dipetakan ke master station resmi Line Alpha / Line Beta / Line Gamma.`,
      rawData: row,
    };
  }
  const stationMaster = STATION_MAP.get(stationId)!;

  // 6. Periodic: toleransi jika berbeda dari master station
  let periodic: "Batch" | "Week" | "Month" = stationMaster.periodic;
  if (colMap.colPeriodic !== -1 && row[colMap.colPeriodic] !== undefined) {
    const rawP = String(row[colMap.colPeriodic] ?? "").trim();
    if (rawP) {
      const pCap = rawP.charAt(0).toUpperCase() + rawP.slice(1).toLowerCase();
      if (!["Batch", "Week", "Month"].includes(pCap)) {
        return {
          valid: false,
          rowNum,
          alasan: `DITOLAK: Periodic "${rawP}" tidak valid. Harus Batch, Week, atau Month.`,
          rawData: row,
        };
      }
      periodic = pCap as "Batch" | "Week" | "Month";
      if (periodic !== stationMaster.periodic) {
        warnings.push(`Periodic '${periodic}' berbeda dari default station (${stationMaster.periodic}).`);
      }
    }
  }

  // 7. Result TPC (Wajib, >= 0, atau TNTC/<10)
  if (colMap.colResult === -1) {
    return { valid: false, rowNum, alasan: "Header kolom Result (After) tidak ditemukan di file", rawData: row };
  }
  const rawResult = row[colMap.colResult];
  if (rawResult === null || rawResult === undefined || rawResult === "") {
    return {
      valid: false,
      rowNum,
      alasan: "DITOLAK: Kolom Result (After) kosong.",
      rawData: row,
    };
  }
  const { resultTpc, nilaiAsli, perluTinjauan } = parseResult(rawResult);
  if (!perluTinjauan && resultTpc === null && nilaiAsli !== null) {
    return {
      valid: false,
      rowNum,
      alasan: `DITOLAK: Nilai Result "${rawResult}" tidak valid. Gunakan angka >= 0, atau TNTC/<10.`,
      rawData: row,
    };
  }
  if (resultTpc !== null && resultTpc < 0) {
    return {
      valid: false,
      rowNum,
      alasan: `DITOLAK: Nilai Result negatif (${resultTpc}) tidak diterima. Minimal 0.`,
      rawData: row,
    };
  }

  // 8. Before (Opsional)
  let beforeManual: number | null = null;
  let beforeManualTeks: string | null = null;
  if (colMap.colBefore !== -1 && row[colMap.colBefore] !== undefined && row[colMap.colBefore] !== null && row[colMap.colBefore] !== "") {
    const parsedBf = parseResult(row[colMap.colBefore]);
    if (parsedBf.perluTinjauan) {
      beforeManualTeks = parsedBf.nilaiAsli;
    } else if (parsedBf.resultTpc !== null) {
      beforeManual = parsedBf.resultTpc;
    }
  }

  // 9. PIC (Wajib)
  if (colMap.colPic === -1) {
    return { valid: false, rowNum, alasan: "Header kolom PIC tidak ditemukan di file", rawData: row };
  }
  const pic = String(row[colMap.colPic] ?? "").trim();
  if (!pic) {
    return {
      valid: false,
      rowNum,
      alasan: "DITOLAK: Kolom PIC kosong.",
      rawData: row,
    };
  }

  // 10. SPV (Wajib)
  if (colMap.colSpv === -1) {
    return { valid: false, rowNum, alasan: "Header kolom SPV tidak ditemukan di file", rawData: row };
  }
  const spv = String(row[colMap.colSpv] ?? "").trim();
  if (!spv) {
    return {
      valid: false,
      rowNum,
      alasan: "DITOLAK: Kolom SPV kosong.",
      rawData: row,
    };
  }

  // 11. Baca atau tentukan Std TPC (Stick Inserter & Final Extractor standar = 400)
  let stdTpc = (stationId === "StickInserter" || stationId === "FinalExtractor") ? 400 : 200;
  if (colMap.colStd !== -1 && row[colMap.colStd] !== undefined && row[colMap.colStd] !== null) {
    const rawStd = String(row[colMap.colStd]).replace(/[^0-9.]/g, "");
    const parsedStd = parseFloat(rawStd);
    if (!isNaN(parsedStd) && parsedStd > 0) {
      stdTpc = parsedStd;
    }
  }
  let fileStatus: string | null = null;
  if (colMap.colStatus !== -1 && row[colMap.colStatus] !== undefined) {
    fileStatus = String(row[colMap.colStatus] ?? "").trim() || null;
  }
  const calculatedStatus = hitungStatus(nilaiAsli, resultTpc, stdTpc);
  const computedStatus =
    resultTpc === null && fileStatus?.toLowerCase() === "out spec"
      ? "Out Spec"
      : calculatedStatus;

  // 12. Status FG / Hasil Mikrobiologi Finish Good (opsional, fallback dari status)
  let statusFg: string | null = null;
  if ((colMap as any).colStatusFg !== undefined && (colMap as any).colStatusFg !== -1 && row[(colMap as any).colStatusFg] !== undefined) {
    const raw = String(row[(colMap as any).colStatusFg] ?? "").trim();
    if (raw) {
      // Normalisasi: Good/Not Good atau Layak/Tidak Layak
      const upper = raw.toLowerCase();
      if (upper === "good" || upper === "layak") statusFg = "Layak";
      else if (upper === "not good" || upper === "tidak layak") statusFg = "Tidak Layak";
      else statusFg = raw;
    }
  }
  if (!statusFg) {
    statusFg = computedStatus === "Out Spec" ? "Tidak Layak" : "Layak";
  }

  return {
    valid: true,
    rowNum,
    data: {
      rowNum,
      tanggal,
      shift: shift as 1 | 2 | 3,
      product: productFinal,
      stationId,
      batchId,
      standar: stdTpc,
      resultTpc,
      nilaiAsli: nilaiAsli ?? (perluTinjauan ? String(rawResult) : null),
      pic,
      spv,
      periodic,
      beforeManual,
      beforeManualTeks,
      statusFg,
    },
    computedStatus,
    fileStatus,
    warnings: warnings.length > 0 ? warnings : undefined,
  };
}

/**
 * Parse seluruh sheet Excel (array of arrays, baris 0 = header)
 */
export function parseExcelSheet(
  json: any[][],
  todayStr: string
): ParseResult {
  const result: ParseResult = {
    valid: [],
    invalid: [],
    totalRows: 0,
    ignoredColumns: [],
    statusDiffCount: 0,
    warnings: [],
  };

  if (!json || json.length < 2) return result;

  const colMap = detectColumnMapping(json[0]);
  result.ignoredColumns = colMap.ignoredHeaders;

  for (let i = 1; i < json.length; i++) {
    const row = json[i] as any[];
    if (!row || row.length === 0) continue;
    result.totalRows++;
    const parsed = parseExcelRow(row, i + 1, todayStr, colMap);
    if (parsed.valid) {
      // Cek apakah ada perbedaan status file vs status kalkulasi
      if (parsed.fileStatus && parsed.fileStatus.toLowerCase() !== parsed.computedStatus.toLowerCase()) {
        result.statusDiffCount++;
        result.warnings.push({
          rowNum: parsed.rowNum,
          type: "STATUS_RECALCULATED",
          pesan: `Baris ${parsed.rowNum}: Status file '${parsed.fileStatus}' dihitung ulang menjadi '${parsed.computedStatus}'.`,
        });
      }

      if (parsed.warnings) {
        parsed.warnings.forEach((w) => {
          result.warnings.push({
            rowNum: parsed.rowNum,
            type: "PERIODIC_DIFF",
            pesan: `Baris ${parsed.rowNum}: ${w}`,
          });
        });
      }

      result.valid.push(parsed);
    } else {
      result.invalid.push(parsed);
    }
  }

  return result;
}
