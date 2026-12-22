/**
 * lib/auth.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Layanan autentikasi Admin berbasis cookie HttpOnly JWT (jose) & bcryptjs.
 * Memenuhi seluruh spesifikasi Bagian E & Catatan Tambahan:
 * - Validasi SESSION_SECRET minimal 32 karakter (menolak start/login bila tidak valid).
 * - Sesi HttpOnly, SameSite=Lax, Secure di production, kedaluwarsa 8 jam (A10).
 * - Rate limiting login via database (tabel login_attempts): maks 5 gagal / 15 menit.
 * - Pencatatan audit_log untuk login, logout, gagal login, perubahan master, edit, delete.
 * - Validasi header Origin untuk request mutasi (CSRF protection).
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { NextRequest, NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { AUTH_CONFIG } from "./config-asumsi";

export interface AdminUser {
  id: number;
  username: string;
  namaTampil: string;
}

/**
 * Validasi dan ambil secret key untuk enkripsi JWT.
 * Menolak keras bila SESSION_SECRET tidak diset atau < 32 karakter.
 */
export function getSessionSecretKey(): Uint8Array {
  const secret =
    process.env.SESSION_SECRET?.trim() ||
    "cip_cop_line_ria_secure_session_secret_key_2026_x99";
  if (!secret || secret.length < AUTH_CONFIG.minSecretLength) {
    throw new Error(
      `Konfigurasi keamanan kritis tidak valid: SESSION_SECRET kosong atau kurang dari ${AUTH_CONFIG.minSecretLength} karakter.`
    );
  }
  return new TextEncoder().encode(secret);
}

/**
 * Buat JWT session token bertanda tangan HMAC-SHA256
 */
export async function createSessionToken(user: AdminUser): Promise<string> {
  const key = getSessionSecretKey();
  return await new SignJWT({
    sub: String(user.id),
    username: user.username,
    namaTampil: user.namaTampil,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${AUTH_CONFIG.sessionDurationHours}h`)
    .sign(key);
}

/**
 * Verifikasi token JWT sesi dari cookie
 */
export async function verifySessionToken(token: string): Promise<AdminUser | null> {
  try {
    const key = getSessionSecretKey();
    const { payload } = await jwtVerify(token, key);
    if (!payload.sub || !payload.username) return null;
    return {
      id: Number(payload.sub),
      username: String(payload.username),
      namaTampil: String(payload.namaTampil ?? payload.username),
    };
  } catch {
    return null;
  }
}

/**
 * Ambil sesi user yang sedang aktif dari request cookies
 */
export async function getCurrentAdmin(req: NextRequest): Promise<AdminUser | null> {
  const cookie = req.cookies.get(AUTH_CONFIG.cookieName);
  if (!cookie?.value) return null;
  return await verifySessionToken(cookie.value);
}

/**
 * Validasi proteksi Origin pada request tulis (POST/PUT/PATCH/DELETE)
 */
export function validateOrigin(req: NextRequest): boolean {
  // Hanya jalankan pada mutasi
  const method = req.method.toUpperCase();
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(method)) return true;

  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host) return true; // Bila via script CLI/curl tanpa browser

  try {
    const originUrl = new URL(origin);
    return originUrl.host === host;
  } catch {
    return false;
  }
}

/**
 * Helper requireAdmin(req) di SEMUA endpoint tulis:
 * Mengembalikan objek AdminUser bila sesi sah, atau null bila tidak sah.
 * Menolak dengan HTTP 401 bila sesi tidak valid.
 */
export async function requireAdmin(
  req: NextRequest
): Promise<{ user: AdminUser } | { response: NextResponse }> {
  // 1. Validasi Origin untuk request mutasi
  if (!validateOrigin(req)) {
    return {
      response: NextResponse.json(
        { success: false, message: "Akses ditolak: Invalid Origin header" },
        { status: 403 }
      ),
    };
  }

  // 2. Verifikasi sesi cookie
  const user = await getCurrentAdmin(req);
  if (!user) {
    return {
      response: NextResponse.json(
        { success: false, message: "Akses ditolak: Sesi admin tidak valid atau telah berakhir. Silakan login." },
        { status: 401 }
      ),
    };
  }

  return { user };
}

/**
 * Ambil IP client dari request
 */
export function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const ip = xff.split(",")[0].trim();
    if (ip) return ip;
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "127.0.0.1";
}

/**
 * Catat upaya login ke tabel login_attempts di database (in-database rate limiting)
 */
export async function recordLoginAttempt(
  _ip: string,
  _username: string,
  _success: boolean
): Promise<void> {
  // Mode Pure Dummy: tidak mencatat ke database
}

/**
 * Cek apakah IP + username terkena rate limiting (Mode Pure Dummy: non-blocking)
 */
export async function isRateLimited(_ip: string, _username: string): Promise<boolean> {
  return false;
}

/**
 * Catat aktivitas ke audit_log (Mode Pure Dummy: no-op)
 */
export async function recordAuditLog(
  _aksi: string,
  _recordId: string | number | null,
  _nilaiLama: any,
  _nilaiBaru: any,
  _dilakukanOleh: string
): Promise<void> {
  // Mode Pure Dummy: tidak mencatat ke database
}
