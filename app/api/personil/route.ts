import { NextResponse, NextRequest } from "next/server";
import { getPersonilList, addPersonil } from "@/lib/db";

export async function GET() {
  try {
    const list = await getPersonilList();
    return NextResponse.json({ success: true, data: list });
  } catch (error: any) {
    console.error("GET /api/personil error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Gagal mengambil daftar personil" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.nama || typeof body.nama !== "string") {
      return NextResponse.json(
        { success: false, message: "Field 'nama' wajib diisi" },
        { status: 400 }
      );
    }
    const peran = body.peran === "spv" ? "spv" : body.peran === "both" ? "both" : "pic";
    const added = await addPersonil(body.nama, peran);
    return NextResponse.json({ success: true, data: added }, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/personil error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Gagal menambahkan personil" },
      { status: 500 }
    );
  }
}
