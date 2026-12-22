import { NextResponse, NextRequest } from "next/server";
import { parseExcelSheet } from "@/lib/excel-parser";
import { getAllSanitasiRecords } from "@/lib/db";
import { MAX_REQUEST_SIZE_BYTES } from "@/lib/config-asumsi";
import { requireAdmin } from "@/lib/auth";

/**
 * POST /api/sanitasi/preview-import
 * Menerima JSON body: { rows: any[][] }
 * Menghasilkan pratinjau validasi sebelum konfirmasi import.
 * Wajib sesi admin.
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdmin(request);
    if ("response" in auth) return auth.response;

    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > MAX_REQUEST_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, message: `Ukuran request melebihi batas maksimum (${MAX_REQUEST_SIZE_BYTES / 1024 / 1024} MB)` },
        { status: 413 }
      );
    }

    const body = await request.json().catch(() => ({}));
    if (!body.rows || !Array.isArray(body.rows)) {
      return NextResponse.json(
        { success: false, message: "Body harus berisi field 'rows' berupa array" },
        { status: 400 }
      );
    }

    const todayJkt = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    const parseResult = parseExcelSheet(body.rows as any[][], todayJkt);

    // Cek duplikat terhadap data aktif & cek penggunaan No Batch
    const existing = await getAllSanitasiRecords();

    const existingKeySet = new Set(
      existing.map((r) => `${r.stationId}_${r.tanggal}_${r.shift}_${String(r.batchId || "").trim()}_${String(r.product || "").trim()}`)
    );
    const existingBatchMap = new Map<string, string>();
    existing.forEach((r) => {
      if (r.batchId) existingBatchMap.set(String(r.batchId).trim(), `${r.stationId} (${r.tanggal})`);
    });

    const fileSeenKeys = new Set<string>();
    const finalValid: typeof parseResult.valid = [];
    const finalInvalid = [...parseResult.invalid];

    for (const item of parseResult.valid) {
      const key = `${item.data.stationId}_${item.data.tanggal}_${item.data.shift}_${String(item.data.batchId || "").trim()}_${String(item.data.product || "").trim()}`;

      // 1. Cek duplikat station+tanggal+shift di database -> DITOLAK
      if (existingKeySet.has(key)) {
        finalInvalid.push({
          valid: false,
          rowNum: item.rowNum,
          alasan: `DITOLAK: Data duplikat di database untuk station ${item.data.stationId} pada ${item.data.tanggal} Shift ${item.data.shift}.`,
          rawData: [],
        });
        continue;
      }

      // 2. Cek duplikat dalam file yang sama -> DITOLAK
      if (fileSeenKeys.has(key)) {
        finalInvalid.push({
          valid: false,
          rowNum: item.rowNum,
          alasan: `DITOLAK: Duplikat dalam file untuk station ${item.data.stationId} pada ${item.data.tanggal} Shift ${item.data.shift}.`,
          rawData: [],
        });
        continue;
      }
      fileSeenKeys.add(key);

      // 3. Cek apakah No Batch sudah dipakai di catatan aktif lain -> PERINGATAN (bukan tolak)
      if (item.data.batchId && existingBatchMap.has(item.data.batchId)) {
        parseResult.warnings.push({
          rowNum: item.rowNum,
          type: "BATCH_REUSED",
          pesan: `Baris ${item.rowNum}: No Batch '${item.data.batchId}' sudah pernah dicatat sebelumnya di ${existingBatchMap.get(item.data.batchId)}.`,
        });
      }

      finalValid.push(item);
    }

    return NextResponse.json({
      success: true,
      preview: {
        totalRows: parseResult.totalRows,
        validCount: finalValid.length,
        invalidCount: finalInvalid.length,
        ignoredColumns: parseResult.ignoredColumns,
        statusDiffCount: parseResult.statusDiffCount,
        warnings: parseResult.warnings,
        validRows: finalValid.map((r) => ({
          rowNum: r.rowNum,
          tanggal: r.data.tanggal,
          shift: r.data.shift,
          product: r.data.product,
          stationId: r.data.stationId,
          batchId: r.data.batchId,
          standar:
            (r.data as any).standar ??
            (r.data.stationId === "StickInserter" || r.data.stationId === "FinalExtractor"
              ? 400
              : 200),
          periodic: r.data.periodic,
          beforeManual: r.data.beforeManual,
          beforeManualTeks: r.data.beforeManualTeks,
          resultTpc: r.data.resultTpc,
          nilaiAsli: r.data.nilaiAsli,
          status: r.computedStatus,
          statusFg: r.data.statusFg,
          pic: r.data.pic,
          spv: r.data.spv,
        })),
        invalidRows: finalInvalid.map((r) => ({
          rowNum: r.rowNum,
          alasan: r.alasan,
        })),
      },
    });
  } catch (error: any) {
    console.error("POST /api/sanitasi/preview-import error:", error);
    return NextResponse.json(
      { success: false, message: error.message ?? "Gagal memproses pratinjau import" },
      { status: 500 }
    );
  }
}
