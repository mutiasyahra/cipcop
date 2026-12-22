import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  getSessionSecretKey,
} from "@/lib/auth";
import { AUTH_CONFIG } from "@/lib/config-asumsi";

export async function POST(req: NextRequest) {
  try {
    getSessionSecretKey();

    const body = await req.json().catch(() => ({}));
    const username = String(body.username ?? "").trim();
    const password = String(body.password ?? "");
    const isDemo = Boolean(body.demo);

    if (!isDemo && (!username || !password)) {
      return NextResponse.json(
        { success: false, message: "Username dan password wajib diisi" },
        { status: 400 },
      );
    }

    // Mode Pure Dummy / Portfolio:
    // Langsung lolos verifikasi untuk tombol Demo Admin atau kredensial demo (admin / admin123, demo / demo)
    const isValidDemoCreds =
      isDemo ||
      (username === "admin" && password === "admin123") ||
      (username === "demo" && password === "demo") ||
      (process.env.ADMIN_USERNAME &&
        username === process.env.ADMIN_USERNAME &&
        password === process.env.ADMIN_PASSWORD);

    if (!isValidDemoCreds) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Username atau password salah. Gunakan akun demo: admin / admin123 atau klik tombol Demo Admin.",
        },
        { status: 401 },
      );
    }

    const adminUser = {
      id: 1,
      username: isDemo ? "demo-admin" : username || "admin",
      namaTampil: "Demo Admin (Portfolio)",
    };

    const token = await createSessionToken(adminUser);

    const response = NextResponse.json({
      success: true,
      user: adminUser,
      message: "Login demo berhasil",
    });

    response.cookies.set({
      name: AUTH_CONFIG.cookieName,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: AUTH_CONFIG.sessionDurationSeconds,
      path: "/",
    });

    return response;
  } catch (error: any) {
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json(
      { success: false, message: error.message ?? "Terjadi kesalahan internal server" },
      { status: 500 },
    );
  }
}
