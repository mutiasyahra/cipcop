import { NextResponse, NextRequest } from "next/server";
import { initDatabase } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    // Nonaktifkan jika NODE_ENV === 'production'
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        {
          success: false,
          message: "Aksi reset dinonaktifkan di environment production demi keamanan data.",
        },
        { status: 403 }
      );
    }

    // Wajib login admin
    const auth = await requireAdmin(request);
    if ("response" in auth) return auth.response;

    await initDatabase();
    return NextResponse.json({
      success: true,
      message: "Database siap. Untuk seeding dummy gunakan skrip manual 'npm run seed:dummy'.",
    });
  } catch (error: any) {
    console.error("POST /api/sanitasi/reset error:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Gagal memproses reset database" },
      { status: 500 }
    );
  }
}
