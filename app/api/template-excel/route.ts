/**
 * app/api/template-excel/route.ts
 * GET /api/template-excel
 * Menghasilkan file .xlsx template import sanitasi dengan dropdown validasi
 * menggunakan ExcelJS (server-side only).
 */

import { NextResponse } from "next/server";
import { generateSanitasiExcelTemplate } from "@/lib/excel-template";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const buffer = await generateSanitasiExcelTemplate();

    // Gunakan Response Web API standar — menerima ArrayBuffer / ReadableStream
    const arrayBuffer = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength
    ) as ArrayBuffer;

    return new Response(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          'attachment; filename="Template_Import_Sanitasi_Line_RIA.xlsx"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err: any) {
    console.error("[template-excel] error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
