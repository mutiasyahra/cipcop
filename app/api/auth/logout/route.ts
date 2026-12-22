import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin, recordAuditLog } from "@/lib/auth";
import { AUTH_CONFIG } from "@/lib/config-asumsi";

export async function POST(req: NextRequest) {
  try {
    const admin = await getCurrentAdmin(req);
    if (admin) {
      await recordAuditLog("LOGOUT", admin.id, null, null, admin.username);
    }

    const response = NextResponse.json({
      success: true,
      message: "Logout berhasil",
    });

    response.cookies.set({
      name: AUTH_CONFIG.cookieName,
      value: "",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    });

    return response;
  } catch (error: any) {
    console.error("POST /api/auth/logout error:", error);
    return NextResponse.json(
      { success: false, message: error.message ?? "Gagal logout" },
      { status: 500 }
    );
  }
}
