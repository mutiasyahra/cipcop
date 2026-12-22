/**
 * app/api/sanitasi/delete-all/route.ts
 * POST /api/sanitasi/delete-all
 * Hapus SEMUA record sanitasi (Mode Pure Dummy). Hanya bisa diakses Admin.
 */

import { NextResponse, NextRequest } from "next/server";
import { deleteAllSanitasiRecords } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if ("response" in auth) return auth.response;

  try {
    const deleted = await deleteAllSanitasiRecords();

    return NextResponse.json({
      success: true,
      deleted,
      message: `Berhasil menghapus ${deleted} record sanitasi.`,
    });
  } catch (error: any) {
    console.error("POST /api/sanitasi/delete-all error:", error);
    return NextResponse.json(
      {
        success: false,
        message: error.message ?? "Gagal menghapus semua data",
      },
      { status: 500 },
    );
  }
}
