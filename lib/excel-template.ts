/**
 * lib/excel-template.ts
 * Generator template file Excel (.xlsx) resmi & export data sanitasi.
 *
 * Sesuai Format Resmi Line Alpha (14 Kolom):
 * 1. No
 * 2. Tanggal
 * 3. Shift (1/2/3)
 * 4. Nama Produk
 * 5. No Batch
 * 6. Station Mesin
 * 7. Kategori (COP/CIP)
 * 8. Periodic (Batch/Week/Month)
 * 9. Std TPC (200 / 400)
 * 10. Result
 * 11. Status (In Spec / Out Spec)
 * 12. Hasil Mikrobiologi Finish Good (Good / Not Good)
 * 13. PIC
 * 14. SPV
 */

import ExcelJS from "exceljs";
import { MASTER_STATION_DATA, PERSONIL_SEED } from "./master-station-data";

export const MASTER_PRODUCT_LIST: string[] = [
  "Choco Crunch",
  "Vanilla Cup",
  "Strawberry Bar",
];

// Kolom index (1-based) — 14 kolom sinkron antara Template & Export
export const EXCEL_COLUMNS = {
  NO: 1,
  TANGGAL: 2,
  SHIFT: 3,
  PRODUK: 4,
  BATCH: 5,
  STATION: 6,
  KATEGORI: 7,
  PERIODIC: 8,
  STD_TPC: 9,
  RESULT: 10,
  STATUS: 11,
  STATUS_FG: 12,
  PIC: 13,
  SPV: 14,
};

export const EXCEL_HEADERS = [
  "No",
  "Tanggal",
  "Shift",
  "Nama Produk",
  "No Batch",
  "Station Mesin",
  "Kategori",
  "Periodic",
  "Std TPC",
  "Result",
  "Status",
  "Status Finished Good",
  "PIC",
  "SPV",
];

export const EXCEL_COL_WIDTHS = [
  6, // No
  15, // Tanggal (YYYY-MM-DD atau DD-MMM-YY)
  8, // Shift
  34, // Nama Produk
  18, // No Batch
  26, // Station Mesin
  12, // Kategori
  12, // Periodic
  11, // Std TPC
  12, // Result
  14, // Status
  24, // Status Finished Good
  20, // PIC
  20, // SPV
];

const HEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FF002D55" }, // Navy blue khas Line Alpha (#002D55)
};

const HEADER_FONT: Partial<ExcelJS.Font> = {
  name: "Calibri",
  bold: true,
  color: { argb: "FFFFFFFF" },
  size: 11,
};

const BORDER_THIN: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFE2E8F0" } },
  bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
  left: { style: "thin", color: { argb: "FFE2E8F0" } },
  right: { style: "thin", color: { argb: "FFE2E8F0" } },
};

/**
 * Setup sheet referensi "Daftar_Pilihan"
 */
function setupDaftarPilihan(wb: ExcelJS.Workbook) {
  const wsPilihan = wb.addWorksheet("Daftar_Pilihan");
  wsPilihan.views = [{ state: "frozen", ySplit: 1 }];

  // Hanya station aktif
  const activeStations = MASTER_STATION_DATA.filter((s) => s.aktif);
  const stationNames = activeStations.map((s) => s.nama);
  const picNames = PERSONIL_SEED.filter(
    (p) => p.peran === "pic" || p.peran === "both",
  ).map((p) => p.nama);
  const spvNames = PERSONIL_SEED.filter(
    (p) => p.peran === "spv" || p.peran === "both",
  ).map((p) => p.nama);

  wsPilihan.columns = [
    { header: "Station Mesin", key: "a", width: 26 },
    { header: "Kategori", key: "b", width: 12 },
    { header: "Periodic", key: "c", width: 12 },
    { header: "", key: "d", width: 3 },
    { header: "Nama Produk", key: "e", width: 34 },
    { header: "", key: "f", width: 3 },
    { header: "PIC", key: "g", width: 22 },
    { header: "", key: "h", width: 3 },
    { header: "SPV", key: "i", width: 22 },
  ];

  const phRow = wsPilihan.getRow(1);
  phRow.height = 24;
  phRow.font = { bold: true, color: { argb: "FF002D55" } };

  const maxRef = Math.max(
    activeStations.length,
    MASTER_PRODUCT_LIST.length,
    picNames.length,
    spvNames.length,
  );

  for (let i = 0; i < maxRef; i++) {
    const st = activeStations[i];
    wsPilihan.addRow([
      stationNames[i] || "",
      st?.kategori || "",
      st?.periodic || "",
      "",
      MASTER_PRODUCT_LIST[i] || "",
      "",
      picNames[i] || "",
      "",
      spvNames[i] || "",
    ]);
  }

  const stLen = activeStations.length;
  const prLen = MASTER_PRODUCT_LIST.length;
  const picLen = picNames.length;
  const spvLen = spvNames.length;

  return {
    stationRef: `Daftar_Pilihan!$A$2:$A$${stLen + 1}`,
    produkRef: `Daftar_Pilihan!$E$2:$E$${prLen + 1}`,
    picRef: `Daftar_Pilihan!$G$2:$G$${picLen + 1}`,
    spvRef: `Daftar_Pilihan!$I$2:$I$${spvLen + 1}`,
  };
}

/**
 * Terapkan data validation dropdown pada sheet data (aman per sel, tanpa crash ExcelJS)
 */
function applyDataValidations(
  ws: ExcelJS.Worksheet,
  refs: {
    stationRef: string;
    produkRef: string;
    picRef: string;
    spvRef: string;
  },
  maxRow: number = 100,
) {
  const shiftVal: ExcelJS.DataValidation = {
    type: "list",
    allowBlank: false,
    formulae: ['"1,2,3"'],
  };
  const produkVal: ExcelJS.DataValidation = {
    type: "list",
    allowBlank: true,
    formulae: [refs.produkRef],
  };
  const stationVal: ExcelJS.DataValidation = {
    type: "list",
    allowBlank: false,
    formulae: [refs.stationRef],
  };
  const periodicVal: ExcelJS.DataValidation = {
    type: "list",
    allowBlank: true,
    formulae: ['"Batch"'], // Week & Month di-comment sementara, saat ini otomatis Batch
  };
  const statusVal: ExcelJS.DataValidation = {
    type: "list",
    allowBlank: true,
    formulae: ['"In Spec,Out Spec"'],
  };
  const statusFgVal: ExcelJS.DataValidation = {
    type: "list",
    allowBlank: true,
    formulae: ['"Good,Not Good"'],
  };
  const picVal: ExcelJS.DataValidation = {
    type: "list",
    allowBlank: true,
    formulae: [refs.picRef],
  };
  const spvVal: ExcelJS.DataValidation = {
    type: "list",
    allowBlank: false,
    formulae: [refs.spvRef],
  };

  const limitRow = Math.min(maxRow, 200);
  for (let r = 2; r <= limitRow; r++) {
    ws.getCell(`C${r}`).dataValidation = shiftVal;
    ws.getCell(`D${r}`).dataValidation = produkVal;
    ws.getCell(`F${r}`).dataValidation = stationVal;
    ws.getCell(`H${r}`).dataValidation = periodicVal;
    ws.getCell(`K${r}`).dataValidation = statusVal;
    ws.getCell(`L${r}`).dataValidation = statusFgVal;
    ws.getCell(`M${r}`).dataValidation = picVal;
    ws.getCell(`N${r}`).dataValidation = spvVal;
  }
}

/**
 * Format baris header utama (14 kolom, freeze baris 1, wrap text, auto filter)
 */
function setupMainSheetHeader(ws: ExcelJS.Worksheet) {
  ws.views = [{ state: "frozen", ySplit: 1 }];

  ws.columns = EXCEL_HEADERS.map((h, i) => ({
    header: h,
    key: h,
    width: EXCEL_COL_WIDTHS[i],
  }));

  const headRow = ws.getRow(1);
  headRow.height = 30;
  headRow.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
    cell.border = {
      top: { style: "thin", color: { argb: "FF001C35" } },
      bottom: { style: "medium", color: { argb: "FF001C35" } },
      left: { style: "thin", color: { argb: "FF001C35" } },
      right: { style: "thin", color: { argb: "FF001C35" } },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: "center",
      wrapText: true,
    };
  });

  ws.autoFilter = { from: "A1", to: "N1" };
}

/**
 * GENERATOR 1: Template Import Sanitasi Kosong (+ Baris Contoh sesuai format resmi)
 */
export async function generateSanitasiExcelTemplate(): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIP/COP Analytics Line Alpha";
  wb.created = new Date();

  // 1. Sheet Daftar_Pilihan
  const refs = setupDaftarPilihan(wb);

  // 2. Sheet Template_Sanitasi
  const ws = wb.addWorksheet("Template_Sanitasi");
  setupMainSheetHeader(ws);

  // Baris contoh sesuai format resmi Line Alpha (highlight kuning muda lembut)
  const samples = [
    [
      1,
      "2026-01-02",
      1,
      "Kul - Kul Fruity Mango",
      "SG26M02E0R",
      "Filler",
      "COP",
      "Batch",
      200,
      0,
      "In Spec",
      "Good",
      "Dodik",
      "Moga",
    ],
    [
      2,
      "2026-01-02",
      1,
      "Kul - Kul Fruity Mango",
      "SG26M02E0R",
      "Mould",
      "COP",
      "Batch",
      200,
      0,
      "In Spec",
      "Good",
      "Dodik",
      "Moga",
    ],
    [
      3,
      "2026-01-02",
      1,
      "Kul - Kul Fruity Mango",
      "SG26M02E0R",
      "Depositor Product",
      "COP",
      "Batch",
      200,
      10,
      "In Spec",
      "Good",
      "Dodik",
      "Moga",
    ],
    [
      4,
      "2026-01-02",
      1,
      "Kul - Kul Fruity Mango",
      "SG26M02E0R",
      "Stick Inserter",
      "COP",
      "Batch",
      400,
      0,
      "In Spec",
      "Good",
      "Dodik",
      "Moga",
    ],
    [
      5,
      "2026-01-02",
      1,
      "Kul - Kul Fruity Mango",
      "SG26M02E0R",
      "Final Extractor",
      "COP",
      "Batch",
      400,
      20,
      "In Spec",
      "Good",
      "Dodik",
      "Moga",
    ],
    [
      6,
      "2026-01-03",
      3,
      "Choc Rocks Bar Chocomint (50 mL)",
      "SG26M03E0R",
      "Filler",
      "COP",
      "Batch",
      200,
      10,
      "In Spec",
      "Good",
      "Iyus",
      "Satim",
    ],
  ];

  samples.forEach((row) => {
    const r = ws.addRow(row);
    r.height = 22;
    r.eachCell((cell, colNumber) => {
      cell.border = BORDER_THIN;
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFFFF9C4" },
      };
      if ([1, 2, 3, 7, 8, 9, 10, 11, 12].includes(colNumber)) {
        cell.alignment = { vertical: "middle", horizontal: "center" };
      } else {
        cell.alignment = { vertical: "middle", horizontal: "left" };
      }
    });
  });

  // Terapkan dropdown validation
  applyDataValidations(ws, refs, 100);

  // 3. Sheet Petunjuk_Pengisian
  const wsPetunjuk = wb.addWorksheet("Petunjuk_Pengisian");
  wsPetunjuk.columns = [
    { width: 6 },
    { width: 26 },
    { width: 68 },
    { width: 34 },
  ];

  const petunjukRows: any[][] = [
    ["PETUNJUK PENGISIAN IMPORT EXCEL SANITASI"],
    [""],
    ["No", "Kolom", "Aturan Pengisian", "Contoh Nilai"],
    [
      1,
      "Tanggal",
      "WAJIB format YYYY-MM-DD. Tanggal masa depan ditolak.",
      "2026-01-02",
    ],
    [2, "Shift", "WAJIB: 1, 2, atau 3.", "1"],
    [
      3,
      "Nama Produk",
      "Nama varian produk yang diproduksi.",
      "Kul - Kul Fruity Mango",
    ],
    [
      4,
      "No Batch",
      "Kode batch produksi. Boleh diisi atau strip (-).",
      "SG26M02E0R",
    ],
    [5, "Station Mesin", "WAJIB dari dropdown daftar station resmi.", "Filler"],
    [6, "Kategori", "CIP atau COP (referensi dari station mesin).", "COP"],
    [
      7,
      "Periodic",
      "Batch, Week, atau Month (kosong = default station).",
      "Batch",
    ],
    [
      8,
      "Std TPC",
      "Batas standar TPC (Stick Inserter & Final Extractor = 400, lainnya = 200).",
      "200",
    ],
    [
      9,
      "Result",
      "WAJIB: Nilai TPC setelah sanitasi (angka >= 0, atau TNTC / <10).",
      "0",
    ],
    [10, "Status", "Status sanitasi: In Spec atau Out Spec.", "In Spec"],
    [
      11,
      "Status Finished Good",
      "Status finished good: Good atau Not Good (Layak/Tidak Layak).",
      "Good",
    ],
    [12, "PIC", "WAJIB: Nama pelaksana / operator.", "Dodik"],
    [13, "SPV", "WAJIB: Nama supervisor dari dropdown.", "Moga"],
    [""],
    ["CATATAN PENTING:"],
    [
      "- Susunan 14 kolom ini SAMA PERSIS dengan format hasil Export dari sistem.",
    ],
    [
      "- Baris kuning pada template adalah CONTOH; hapus atau timpa sebelum diimpor.",
    ],
  ];

  petunjukRows.forEach((r, i) => {
    const row = wsPetunjuk.addRow(r);
    if (i === 0) {
      row.font = { bold: true, size: 12, color: { argb: "FF002D55" } };
    } else if (i === 2 || i === 17) {
      row.font = { bold: true };
    }
  });

  const raw = await wb.xlsx.writeBuffer();
  return Buffer.from(raw);
}

/**
 * GENERATOR 2: Export Data Sanitasi Terfilter (14 Kolom Sinkron, AutoFilter, & Data Validation)
 */
export async function generateSanitasiExcelExport(
  items: any[],
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CIP/COP Analytics Line Alpha";
  wb.created = new Date();

  const refs = setupDaftarPilihan(wb);

  const ws = wb.addWorksheet("Laporan_Sanitasi");
  setupMainSheetHeader(ws);

  items.forEach((item, idx) => {
    const resultVal =
      item.nilaiAsli ||
      (item.resultTpc !== null && item.resultTpc !== undefined
        ? item.resultTpc
        : "-");

    const stdVal =
      item.stdTpc ||
      item.standar ||
      (item.stationKey === "StickInserter" ||
      item.stationKey === "FinalExtractor" ||
      item.stationId === "StickInserter" ||
      item.stationId === "FinalExtractor"
        ? 400
        : 200);

    const statusVal =
      item.status ||
      item.statusTpc ||
      ((item.resultTpc ?? 0) <= stdVal ? "In Spec" : "Out Spec");

    const statusFgVal =
      item.statusFg || (statusVal === "Out Spec" ? "Not Good" : "Good");

    const row = ws.addRow([
      idx + 1,
      item.tanggalPelaksanaan || item.tanggal || "",
      item.shift || 1,
      item.product || "-",
      item.batchId || "",
      item.stationNama || item.stationName || item.stationKey || "",
      item.category || item.stationKategori || "COP",
      item.periodic || item.stationPeriodic || "Batch",
      stdVal,
      resultVal,
      statusVal,
      statusFgVal,
      item.pic || "-",
      item.spv || "-",
    ]);

    row.height = 22;
    row.eachCell((cell, colNumber) => {
      cell.font = { name: "Calibri", size: 10.5 };
      cell.border = BORDER_THIN;

      if ([1, 2, 3, 7, 8, 9, 10, 11, 12].includes(colNumber)) {
        cell.alignment = { vertical: "middle", horizontal: "center" };
      } else {
        cell.alignment = { vertical: "middle", horizontal: "left" };
      }
    });
  });

  const totalRows = Math.max(items.length, 1);
  ws.autoFilter = {
    from: "A1",
    to: `N${totalRows + 1}`,
  };

  applyDataValidations(ws, refs, Math.max(totalRows + 20, 50));

  const raw = await wb.xlsx.writeBuffer();
  return Buffer.from(raw);
}
