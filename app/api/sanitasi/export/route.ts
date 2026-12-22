/**
 * app/api/sanitasi/export/route.ts
 * POST /api/sanitasi/export
 * Endpoint ekspor data sanitasi Line RIA ke file Excel (.xlsx) dengan 16 kolom resmi,
 * styling navy #002D55 ala sistem reminder, AutoFilter, dan Data Validation dropdown.
 */

import { NextResponse } from "next/server";
import { generateSanitasiExcelExport } from "@/lib/excel-template";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const items = Array.isArray(body?.items) ? body.items : [];

    const buffer = await generateSanitasiExcelExport(items);

    const arrayBuffer = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength
    ) as ArrayBuffer;

    const todayStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    return new Response(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="Laporan_Sanitasi_Line_RIA_${todayStr}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err: any) {
    console.error("[sanitasi/export] error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
