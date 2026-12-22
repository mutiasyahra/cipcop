import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const admin = await getCurrentAdmin(req);
    return NextResponse.json({
      success: true,
      authenticated: Boolean(admin),
      isAdmin: Boolean(admin),
      user: admin || null,
    });
  } catch (error: any) {
    console.error("GET /api/auth/me error:", error);
    return NextResponse.json(
      { success: false, authenticated: false, isAdmin: false, user: null },
      { status: 500 }
    );
  }
}
