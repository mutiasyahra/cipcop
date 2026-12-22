import { NextResponse, NextRequest } from "next/server";
import { getAllSanitasiRecords, hitungWeekPabrik, SanitasiRow } from "@/lib/db";

/**
 * GET /api/sanitasi/ringkasan
 * Mengembalikan data agregasi rincian harian bertingkat atau tren berdasarkan granularitas:
 * - level=week: ringkasan per Week Pabrik
 * - level=hari: ringkasan per hari dalam satu Week Pabrik tertentu
 * - level=catatan: daftar catatan lengkap untuk tanggal tertentu
 * - level=trend: agregasi tren berdasarkan granularitas (hari | week | bulan)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const level = searchParams.get("level") || "week";
    const granularitas = searchParams.get("granularitas") || "week";
    const weekParam = searchParams.get("week");
    const tanggalParam = searchParams.get("tanggal");
    const tanggalDari = searchParams.get("tanggal_dari") || undefined;
    const tanggalSampai = searchParams.get("tanggal_sampai") || undefined;
    const stationId = searchParams.get("station");
    const kategori = searchParams.get("kategori");
    const status = searchParams.get("status");
    const page = searchParams.get("page") ? Number(searchParams.get("page")) : 1;
    const limit = searchParams.get("limit") ? Number(searchParams.get("limit")) : 20;

    const allRows = await getAllSanitasiRecords({
      tanggalDari,
      tanggalSampai,
      stationId: stationId && stationId !== "all" ? stationId : undefined,
      kategori: kategori && kategori !== "all" ? kategori : undefined,
      status: status && status !== "all" ? status : undefined,
    });

    const summarize = (rows: SanitasiRow[]) => {
      const totalAktivitas = rows.length;
      const inSpecCount = rows.filter((r) => r.status === "In Spec").length;
      const outSpecCount = rows.filter((r) => r.status === "Out Spec").length;
      const perluTinjauanCount = rows.filter((r) => r.status === "Perlu Tinjauan").length;
      const cipCount = rows.filter((r) => r.stationKategori === "CIP").length;
      const copCount = rows.filter((r) => r.stationKategori === "COP").length;
      const passRate = totalAktivitas > 0 ? Math.round((inSpecCount / totalAktivitas) * 1000) / 10 : 0;
      return {
        totalAktivitas,
        inSpecCount,
        outSpecCount,
        perluTinjauanCount,
        cipCount,
        copCount,
        passRate,
      };
    };

    if (level === "trend") {
      const groups = new Map<string, SanitasiRow[]>();
      for (const r of allRows) {
        let key = "";
        if (granularitas === "hari") {
          key = r.tanggal;
        } else if (granularitas === "bulan") {
          key = r.tanggal.slice(0, 7);
        } else {
          key = String(r.weekPabrik ?? hitungWeekPabrik(r.tanggal));
        }
        const list = groups.get(key) ?? [];
        list.push(r);
        groups.set(key, list);
      }

      const sortedKeys = Array.from(groups.keys()).sort((a, b) =>
        granularitas === "week" ? Number(a) - Number(b) : a.localeCompare(b)
      );

      const data = sortedKeys.map((key) => {
        const rows = groups.get(key)!;
        const dates = rows.map((r) => r.tanggal).sort();
        return {
          periodKey: granularitas === "week" ? Number(key) : key,
          minTanggal: dates[0],
          maxTanggal: dates[dates.length - 1],
          ...summarize(rows),
        };
      });

      return NextResponse.json({ success: true, level: "trend", granularitas, data });
    }

    if (level === "hari") {
      const targetWeek = weekParam ? Number(weekParam) : null;
      const weekRows = targetWeek
        ? allRows.filter((r) => (r.weekPabrik ?? hitungWeekPabrik(r.tanggal)) === targetWeek)
        : allRows;

      const byDate = new Map<string, SanitasiRow[]>();
      for (const r of weekRows) {
        const list = byDate.get(r.tanggal) ?? [];
        list.push(r);
        byDate.set(r.tanggal, list);
      }

      const data = Array.from(byDate.entries())
        .sort((a, b) => b[0].localeCompare(a[0]))
        .map(([tanggal, rows]) => ({
          tanggal,
          ...summarize(rows),
        }));

      return NextResponse.json({ success: true, level: "hari", week: targetWeek, data });
    }

    if (level === "catatan") {
      const filtered = tanggalParam
        ? allRows.filter((r) => r.tanggal === tanggalParam)
        : allRows;
      const total = filtered.length;
      const offset = (page - 1) * limit;
      const data = filtered.slice(offset, offset + limit);

      return NextResponse.json({
        success: true,
        level: "catatan",
        tanggal: tanggalParam,
        data,
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      });
    }

    // Default: level === "week"
    const byWeek = new Map<number, SanitasiRow[]>();
    for (const r of allRows) {
      const w = r.weekPabrik ?? hitungWeekPabrik(r.tanggal);
      const list = byWeek.get(w) ?? [];
      list.push(r);
      byWeek.set(w, list);
    }

    const data = Array.from(byWeek.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([weekPabrik, rows]) => {
        const dates = rows.map((r) => r.tanggal).sort();
        return {
          weekPabrik,
          minTanggal: dates[0],
          maxTanggal: dates[dates.length - 1],
          ...summarize(rows),
        };
      });

    return NextResponse.json({ success: true, level: "week", data });
  } catch (error: any) {
    console.error("GET /api/sanitasi/ringkasan error:", error);
    return NextResponse.json(
      { success: false, message: error.message ?? "Gagal memuat ringkasan" },
      { status: 500 }
    );
  }
}
