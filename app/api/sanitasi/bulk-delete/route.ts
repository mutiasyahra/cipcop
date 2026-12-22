/**
 * app/api/sanitasi/bulk-delete/route.ts
 * POST /api/sanitasi/bulk-delete
 * Endpoint untuk menghapus banyak record sanitasi sekaligus (soft delete)
 * Memerlukan otentikasi sesi Admin.
 */

import { NextResponse, NextRequest } from "next/server";
import { bulkSoftDeleteSanitasiRecords } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if ("response" in auth) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const ids: number[] = Array.isArray(body?.ids)
      ? body.ids.map((x: any) => Number(x)).filter((n: number) => !isNaN(n) && n > 0)
      : [];

    if (ids.length === 0) {
      return NextResponse.json(
        { success: false, message: "Tidak ada ID record yang valid untuk dihapus" },
        { status: 400 }
      );
    }

    const result = await bulkSoftDeleteSanitasiRecords(ids, auth.user.username);

    return NextResponse.json({
      success: true,
      deleted: result.deleted,
      message: `Berhasil menghapus ${result.deleted} record sanitasi.`,
    });
  } catch (error: any) {
    console.error("POST /api/sanitasi/bulk-delete error:", error);
    return NextResponse.json(
      { success: false, message: error.message ?? "Gagal menghapus data secara massal" },
      { status: 500 }
    );
  }
}
