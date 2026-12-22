import { NextResponse, NextRequest } from "next/server";
import { getMasterStations, updateMasterStation, createMasterStation } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

// ── GET /api/master-station (Publik) ──────────────────────────────────────────
export async function GET() {
  try {
    const stations = await getMasterStations();
    return NextResponse.json({ success: true, data: stations });
  } catch (error: any) {
    console.error("GET /api/master-station error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Gagal mengambil data master station" },
      { status: 500 }
    );
  }
}

// ── POST /api/master-station (Admin only: Tambah Station) ──────────────────────
export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if ("response" in auth) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    if (!body.id || !body.nama || !body.kategori || !body.periodic) {
      return NextResponse.json(
        { success: false, message: "ID, Nama, Kategori, dan Periodic wajib diisi" },
        { status: 400 }
      );
    }

    const created = await createMasterStation(
      {
        id: String(body.id).trim(),
        nama: String(body.nama).trim(),
        kategori: body.kategori,
        periodic: body.periodic,
        satuan: body.satuan || (body.kategori === "COP" ? "CFU/swab" : "CFU/mL"),
        kontakProduk: body.kontakProduk !== false,
        aktif: body.aktif !== false,
        mulaiDipantau: body.mulaiDipantau || new Date().toISOString().slice(0, 10),
      },
      auth.user.username
    );

    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/master-station error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Gagal menambahkan master station" },
      { status: 500 }
    );
  }
}

// ── PUT /api/master-station (Admin only: Update Station) ───────────────────────
export async function PUT(request: NextRequest) {
  const auth = await requireAdmin(request);
  if ("response" in auth) return auth.response;

  try {
    const body = await request.json().catch(() => ({}));
    const stationId = String(body.id ?? "").trim();
    if (!stationId) {
      return NextResponse.json(
        { success: false, message: "Station ID wajib disertakan" },
        { status: 400 }
      );
    }

    const updated = await updateMasterStation(stationId, body, auth.user.username);
    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    console.error("PUT /api/master-station error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Gagal memperbarui master station" },
      { status: 500 }
    );
  }
}
