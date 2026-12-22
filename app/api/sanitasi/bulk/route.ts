import { NextResponse, NextRequest } from "next/server";
import { bulkImportSanitasi, type BulkImportRow } from "@/lib/db";
import { MAX_REQUEST_SIZE_BYTES } from "@/lib/config-asumsi";
import { requireAdmin } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdmin(request);
    if ("response" in auth) return auth.response;

    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > MAX_REQUEST_SIZE_BYTES) {
      return NextResponse.json(
        {
          success: false,
          message: `Ukuran payload melebihi batas maksimum (${MAX_REQUEST_SIZE_BYTES / 1024 / 1024} MB)`,
        },
        { status: 413 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const rows = (Array.isArray(body) ? body : body.rows || body.records) as BulkImportRow[];
    if (!rows || rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Data baris import kosong" },
        { status: 400 }
      );
    }

    const result = await bulkImportSanitasi(rows, "excel", auth.user.username);

    return NextResponse.json({
      success: true,
      inserted: result.inserted,
      skipped: result.skipped,
      message: `Berhasil mengimpor ${result.inserted} data baru (${result.skipped} duplikat dilewati).`,
    });
  } catch (error: any) {
    console.error("POST /api/sanitasi/bulk error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Gagal bulk insert data" },
      { status: 500 }
    );
  }
}
