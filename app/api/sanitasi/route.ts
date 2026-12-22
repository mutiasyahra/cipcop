import { NextResponse, NextRequest } from "next/server";
import {
  getSanitasiList,
  insertSanitasiRecord,
  type QueryParams,
  type InsertPayload,
} from "@/lib/db";
import { MASTER_STATION_DATA } from "@/lib/master-station-data";
import { NILAI_PERLU_TINJAUAN, INPUT_BUTUH_LOGIN } from "@/lib/config-asumsi";
import { requireAdmin, getCurrentAdmin } from "@/lib/auth";

// ── GET /api/sanitasi ─────────────────────────────────────────────────────────
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const params: QueryParams = {
      tanggalDari: searchParams.get("tanggal_dari") ?? undefined,
      tanggalSampai: searchParams.get("tanggal_sampai") ?? undefined,
      kategori: searchParams.get("kategori") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      stationId: searchParams.get("station") ?? undefined,
      periodic: searchParams.get("periodic") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      page: searchParams.get("page") ? Number(searchParams.get("page")) : 1,
      limit: searchParams.get("limit") ? Number(searchParams.get("limit")) : 50,
    };

    const result = await getSanitasiList(params);
    return NextResponse.json({ success: true, ...result });
  } catch (error: any) {
    console.error("GET /api/sanitasi error:", error);
    return NextResponse.json(
      { success: false, message: error.message ?? "Gagal mengambil data sanitasi" },
      { status: 500 }
    );
  }
}

// ── POST /api/sanitasi ────────────────────────────────────────────────────────
export async function POST(request: NextRequest) {
  try {
    let performedBy = "system";

    // A9: INPUT_BUTUH_LOGIN
    if (INPUT_BUTUH_LOGIN) {
      const auth = await requireAdmin(request);
      if ("response" in auth) return auth.response;
      performedBy = auth.user.username;
    } else {
      const current = await getCurrentAdmin(request);
      if (current) performedBy = current.username;
    }

    const body = await request.json().catch(() => ({}));

    // Bila INPUT_BUTUH_LOGIN = false tetapi mengisi Before manual -> tetap butuh login admin
    if (!INPUT_BUTUH_LOGIN && (body.beforeManual !== undefined && body.beforeManual !== null)) {
      const auth = await requireAdmin(request);
      if ("response" in auth) return auth.response;
      performedBy = auth.user.username;
    }

    // Validasi field wajib
    const required = ["tanggal", "shift", "product", "stationId", "pic", "spv"];
    for (const field of required) {
      if (!body[field] && body[field] !== 0) {
        return NextResponse.json(
          { success: false, message: `Field "${field}" wajib diisi` },
          { status: 400 }
        );
      }
    }

    // Validasi tanggal tidak di masa depan (menggunakan timezone Asia/Jakarta resmi)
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

    // Validasi shift
    if (![1, 2, 3].includes(Number(body.shift))) {
      return NextResponse.json(
        { success: false, message: "Shift harus 1, 2, atau 3" },
        { status: 400 }
      );
    }

    // Validasi station
    const stationValid = MASTER_STATION_DATA.find((s) => s.id === body.stationId);
    if (!stationValid) {
      return NextResponse.json(
        { success: false, message: `Station ID tidak dikenal: ${body.stationId}` },
        { status: 400 }
      );
    }

    // Validasi periodic - fleksibel, default Batch
    let periodic = (body.periodic && String(body.periodic).trim()) || stationValid.periodic || "Batch";

    // Validasi result TPC
    let resultTpc: number | null = null;
    let nilaiAsli: string | null = body.nilaiAsli ?? null;
    const rawResult = body.resultTpc;

    if (rawResult !== null && rawResult !== undefined && rawResult !== "") {
      const strVal = String(rawResult).trim();
      const isNonNumeric = NILAI_PERLU_TINJAUAN.some(
        (v) => v.toUpperCase() === strVal.toUpperCase()
      );
      if (isNonNumeric) {
        nilaiAsli = strVal;
        resultTpc = null;
      } else {
        const num = Number(strVal);
        if (isNaN(num)) {
          return NextResponse.json(
            { success: false, message: `Nilai TPC "${strVal}" tidak valid. Gunakan angka >= 0, atau TNTC.` },
            { status: 400 }
          );
        }
        if (num < 0) {
          return NextResponse.json(
            { success: false, message: "Nilai TPC tidak boleh negatif" },
            { status: 400 }
          );
        }
        resultTpc = num;
        nilaiAsli = strVal;
      }
    } else {
      return NextResponse.json(
        { success: false, message: "Nilai Result (After) TPC wajib diisi" },
        { status: 400 }
      );
    }

    // Before Manual (opsional)
    let beforeManual: number | null = null;
    let beforeManualTeks: string | null = null;
    if (body.beforeManual !== undefined && body.beforeManual !== null && body.beforeManual !== "") {
      const bStr = String(body.beforeManual).trim();
      const isNonNum = NILAI_PERLU_TINJAUAN.some((v) => v.toUpperCase() === bStr.toUpperCase());
      if (isNonNum) {
        beforeManualTeks = bStr;
      } else {
        const bNum = Number(bStr);
        if (!isNaN(bNum) && bNum >= 0) {
          beforeManual = bNum;
        } else {
          return NextResponse.json(
            { success: false, message: "Nilai Before harus angka >= 0 atau TNTC/<10" },
            { status: 400 }
          );
        }
      }
    }

    const statusFg = body.statusFg !== undefined && body.statusFg !== null && body.statusFg !== ""
      ? String(body.statusFg)
      : (resultTpc !== null && resultTpc <= (stationValid.id === "StickInserter" || stationValid.id === "FinalExtractor" ? 400 : 200) ? "Good" : "Not Good");

    const payload: InsertPayload = {
      tanggal: body.tanggal,
      shift: Number(body.shift),
      product: body.product,
      stationId: body.stationId,
      batchId: body.batchId ?? null,
      resultTpc,
      nilaiAsli,
      pic: body.pic,
      spv: body.spv,
      periodic,
      beforeManual,
      beforeManualTeks,
      statusFg,
      sumber: "form",
    };

    const saved = await insertSanitasiRecord(payload, performedBy);
    return NextResponse.json({ success: true, data: saved }, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/sanitasi error:", error);
    const isDuplicate = error.message?.includes("Duplikat");
    return NextResponse.json(
      { success: false, message: error.message ?? "Gagal menyimpan data sanitasi" },
      { status: isDuplicate ? 409 : 500 }
    );
  }
}
