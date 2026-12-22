import { NextResponse, NextRequest } from "next/server";
import { updateSanitasiRecord, softDeleteSanitasiRecord } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

// ── PATCH / PUT /api/sanitasi/[id] — Edit satu record (Admin only) ─────────────
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if ("response" in auth) return auth.response;

  const { id } = await params;
  const recordId = Number(id);
  if (isNaN(recordId) || recordId <= 0) {
    return NextResponse.json({ success: false, message: "ID tidak valid" }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => ({}));

    // Validasi tanggal jika dikirim
    if (body.tanggal) {
      const todayJkt = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());
      if (body.tanggal > todayJkt) {
        return NextResponse.json(
          { success: false, message: `Tanggal ${body.tanggal} tidak boleh di masa depan (hari ini: ${todayJkt})` },
          { status: 400 }
        );
      }
    }

    const updated = await updateSanitasiRecord(recordId, body, auth.user.username);
    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    console.error(`PATCH /api/sanitasi/${id} error:`, error);
    return NextResponse.json(
      { success: false, message: error.message ?? "Gagal mengubah data" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return PATCH(request, context);
}

// ── DELETE /api/sanitasi/[id] — Soft delete (Admin only) ───────────────────────
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if ("response" in auth) return auth.response;

  const { id } = await params;
  const recordId = Number(id);
  if (isNaN(recordId) || recordId <= 0) {
    return NextResponse.json({ success: false, message: "ID tidak valid" }, { status: 400 });
  }

  try {
    await softDeleteSanitasiRecord(recordId, auth.user.username);
    return NextResponse.json({ success: true, message: `Record ${recordId} berhasil dihapus (soft delete)` });
  } catch (error: any) {
    console.error(`DELETE /api/sanitasi/${id} error:`, error);
    return NextResponse.json(
      { success: false, message: error.message ?? "Gagal menghapus data" },
      { status: 500 }
    );
  }
}
