/**
 * lib/sanitasi-helpers.ts
 * Helper fungsional terpusat untuk kalkulasi bisnis CIP/COP Dashboard:
 * - Timezone Asia/Jakarta
 * - Week Pabrik (kalender operasional Line Alpha)
 * - Evaluasi Overdue & Early Warning (A6)
 * - Top 10 Agregat per Station (A4)
 * - KPI TPC per Kategori (CIP / COP terpisah)
 */

import { OVERDUE_CONFIG, NILAI_PERLU_TINJAUAN } from "./config-asumsi";
import { MASTER_STATION_DATA, MasterStationRow } from "./master-station-data";
import { getOperationalWeek } from "./operational-calendar";

/** Ambil tanggal hari ini dalam format YYYY-MM-DD dengan timezone Asia/Jakarta */
export function getJakartaDate(): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date()); // YYYY-MM-DD
}

/** Ambil string jam sekarang dengan timezone Asia/Jakarta */
export function getJakartaClockDisplay(): string {
  const d = new Date();
  const months = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
  ];
  const parts = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(d);

  const getP = (type: string) => parts.find((p) => p.type === type)?.value || "";
  const day = getP("day");
  const monthIdx = Number(getP("month")) - 1;
  const year = getP("year");
  const hour = getP("hour");
  const minute = getP("minute");
  const second = getP("second");

  return `${day} ${months[monthIdx] || ""} ${year} • ${hour}:${minute}:${second} WIB`;
}

/**
 * Kalender 2026 memakai tabel DATE_TO_WEEK_2026; tahun lain memakai ISO Week - 1.
 */
export function getWeekPabrik(tanggal: string | Date | null | undefined): number {
  return getOperationalWeek(tanggal) ?? 1;
}

// ─── STATUS JADWAL & OVERDUE (A6) ──────────────────────────────────────────

export interface StationScheduleStatus {
  stationId: string;
  stationName: string;
  kategori: "CIP" | "COP";
  periodic: "Batch" | "Week" | "Month";
  satuan: string;
  hasRecord: boolean;
  lastRecordDate: string | null;
  lastRecordResult: number | null;
  lastRecordNilaiAsli: string | null;
  lastRecordStatus: string | null;
  dueDate: string | null;
  daysLeft: number | null;
  statusJadwal: "BELUM_ADA_DATA" | "OVERDUE" | "DUE_TODAY" | "EARLY_WARNING" | "ON_SCHEDULE";
  statusJadwalLabel: string;
  badgeClass: string;
  lastProduct?: string | null;
  lastShift?: number | null;
  lastPic?: string | null;
  lastSpv?: string | null;
}

/**
 * Hitung status jatuh tempo Timeline Siklus khusus catatan berperiodic Week dan Month (A6 & Poin 12-14).
 * - Tanggal acuan = tanggal catatan Week/Month terakhir station tersebut.
 * - Bila belum ada catatan: tanggal acuan = mulai_dipantau (master_station).
 *   * Jika mulai_dipantau + interval sudah lewat = Overdue ("Belum pernah dicatat sejak <tanggal>").
 *   * Jika belum lewat = "Belum ada data" (netral, "Jadwal pertama: <tanggal>").
 * - Station Batch dikecualikan dari Timeline Siklus (ditampilkan di Rantai Batch).
 */
export function computeStationSchedules(
  records: any[],
  refDateStr: string = getJakartaDate(),
  customStations?: MasterStationRow[]
): StationScheduleStatus[] {
  const refDate = new Date(refDateStr + "T00:00:00");

  const stations = customStations || MASTER_STATION_DATA;

  // Temukan semua station yang memiliki catatan berperiodic Week atau Month di dataset
  const stationPeriodicMap = new Map<string, "Week" | "Month">();
  for (const r of records) {
    if (r.periodic === "Week" || r.periodic === "Month") {
      const sId = r.stationId || r.stationKey;
      if (sId) {
        if (!stationPeriodicMap.has(sId) || r.periodic === "Month") {
          stationPeriodicMap.set(sId, r.periodic);
        }
      }
    }
  }

  // Timeline Siklus: station kontak produk aktif yang berperiodic Week/Month di master
  // ATAU yang memiliki catatan Week/Month di dataset
  const cycleStations = stations.filter(
    (s) => s.kontakProduk && s.aktif && (s.periodic === "Week" || s.periodic === "Month" || stationPeriodicMap.has(s.id))
  );

  return cycleStations.map((station) => {
    // Ambil catatan khusus Week atau Month untuk station ini
    const stRecords = records.filter(
      (r) =>
        (r.stationId === station.id || r.stationKey === station.id) &&
        (r.periodic === "Week" || r.periodic === "Month")
    );

    const effectivePeriodic: "Week" | "Month" =
      station.periodic === "Week" || station.periodic === "Month"
        ? station.periodic
        : (stationPeriodicMap.get(station.id) || "Week");

    const intervalDays = effectivePeriodic === "Week" ? OVERDUE_CONFIG.weekDays : OVERDUE_CONFIG.monthDays;

    if (stRecords.length === 0) {
      // Belum pernah ada catatan historis Week/Month: acuan = mulai_dipantau
      const mulaiDipantauStr = station.mulaiDipantau || "2026-09-21";
      const dtMulai = new Date(mulaiDipantauStr + "T00:00:00");
      const due = new Date(dtMulai);
      due.setDate(due.getDate() + intervalDays);
      const dueDateStr = due.toISOString().slice(0, 10);
      const daysLeft = Math.round((due.getTime() - refDate.getTime()) / (1000 * 60 * 60 * 24));

      if (daysLeft < 0) {
        return {
          stationId: station.id,
          stationName: station.nama,
          kategori: station.kategori,
          periodic: effectivePeriodic,
          satuan: station.satuan,
          hasRecord: false,
          lastRecordDate: null,
          lastRecordResult: null,
          lastRecordNilaiAsli: null,
          lastRecordStatus: null,
          dueDate: dueDateStr,
          daysLeft,
          statusJadwal: "OVERDUE",
          statusJadwalLabel: `Belum pernah dicatat sejak ${mulaiDipantauStr}`,
          badgeClass: "badge-due",
        };
      } else {
        return {
          stationId: station.id,
          stationName: station.nama,
          kategori: station.kategori,
          periodic: effectivePeriodic,
          satuan: station.satuan,
          hasRecord: false,
          lastRecordDate: null,
          lastRecordResult: null,
          lastRecordNilaiAsli: null,
          lastRecordStatus: null,
          dueDate: dueDateStr,
          daysLeft,
          statusJadwal: "BELUM_ADA_DATA",
          statusJadwalLabel: `Jadwal pertama: ${dueDateStr}`,
          badgeClass: "badge-pending",
        };
      }
    }

    // Ada catatan: Urutkan untuk dapatkan record terakhir
    const sorted = [...stRecords].sort(
      (a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime()
    );
    const last = sorted[0];

    const lastProduct = last.product || null;
    const lastShift = last.shift != null ? Number(last.shift) : null;
    const lastPic = last.pic || null;
    const lastSpv = last.spv || null;

    // Hitung jatuh tempo dari catatan terakhir
    const lastDate = new Date(last.tanggal + "T00:00:00");
    const due = new Date(lastDate);
    due.setDate(due.getDate() + intervalDays);
    const dueDateStr = due.toISOString().slice(0, 10);
    const daysLeft = Math.round((due.getTime() - refDate.getTime()) / (1000 * 60 * 60 * 24));

    let statusJadwal: StationScheduleStatus["statusJadwal"] = "ON_SCHEDULE";
    let statusJadwalLabel = `Tersisa ${daysLeft} hari`;
    let badgeClass = "badge-in-spec";

    if (daysLeft < 0) {
      statusJadwal = "OVERDUE";
      statusJadwalLabel = `OVERDUE (Terlambat ${Math.abs(daysLeft)} hari)`;
      badgeClass = "badge-due";
    } else if (daysLeft === 0) {
      statusJadwal = "DUE_TODAY";
      statusJadwalLabel = "Jatuh Tempo Hari Ini (H-0)";
      badgeClass = "badge-warn";
    } else if (daysLeft <= OVERDUE_CONFIG.warningHorizonDays) {
      statusJadwal = "EARLY_WARNING";
      statusJadwalLabel = `Peringatan H-${daysLeft}`;
      badgeClass = "badge-warn";
    }

    return {
      stationId: station.id,
      stationName: station.nama,
      kategori: station.kategori,
      periodic: effectivePeriodic,
      satuan: station.satuan,
      hasRecord: true,
      lastRecordDate: last.tanggal,
      lastRecordResult: last.resultTpc ?? null,
      lastRecordNilaiAsli: last.nilaiAsli ?? null,
      lastRecordStatus: last.status ?? last.statusTpc,
      dueDate: dueDateStr,
      daysLeft,
      statusJadwal,
      statusJadwalLabel,
      badgeClass,
      lastProduct,
      lastShift,
      lastPic,
      lastSpv,
    };
  });
}

// ─── TOP 10 PER STATION (A4 & A8: dari AFTER saja) ───────────────────────────

export interface Top10StationResult {
  stationId: string;
  stationName: string;
  kategori: string;
  satuan: string;
  avgTpc: number;
  totalRecords: number;
  outSpecCount: number;
  inSpecCount: number;
}

export function computeTop10(records: any[]): {
  topInSpec: Top10StationResult[];
  topOutSpec: Top10StationResult[];
} {
  const stationAgg = new Map<string, {
    stationId: string;
    stationName: string;
    kategori: string;
    satuan: string;
    tpcSum: number;
    tpcCount: number;
    totalRecords: number;
    outSpecCount: number;
    inSpecCount: number;
  }>();

  records.forEach((r) => {
    const sId = r.stationId || r.stationKey;
    if (!sId) return;

    if (!stationAgg.has(sId)) {
      const meta = MASTER_STATION_DATA.find((m) => m.id === sId);
      const cat = r.stationKategori || r.category || meta?.kategori || "CIP";
      const sat = r.stationSatuan || meta?.satuan || (cat === "COP" ? "CFU/swab" : "CFU/mL");
      stationAgg.set(sId, {
        stationId: sId,
        stationName: r.stationNama || meta?.nama || sId,
        kategori: cat,
        satuan: sat,
        tpcSum: 0,
        tpcCount: 0,
        totalRecords: 0,
        outSpecCount: 0,
        inSpecCount: 0,
      });
    }

    const agg = stationAgg.get(sId)!;
    agg.totalRecords++;

    // Hitung status HANYA dari nilai After/Result (A8)
    const statusVal = r.status || r.statusTpc;
    const isOut = statusVal === "Out Spec" || (r.resultTpc != null && r.resultTpc > (r.stdTpc || 200));
    if (isOut) {
      agg.outSpecCount++;
    } else if (statusVal === "In Spec") {
      agg.inSpecCount++;
    }

    if (r.resultTpc !== null && r.resultTpc !== undefined) {
      agg.tpcSum += Number(r.resultTpc);
      agg.tpcCount++;
    }
  });

  const allAggList: Top10StationResult[] = Array.from(stationAgg.values())
    .filter((a) => a.totalRecords > 0)
    .map((a) => ({
      stationId: a.stationId,
      stationName: a.stationName,
      kategori: a.kategori,
      satuan: a.satuan,
      avgTpc: a.tpcCount > 0 ? Math.round((a.tpcSum / a.tpcCount) * 10) / 10 : 0,
      totalRecords: a.totalRecords,
      outSpecCount: a.outSpecCount,
      inSpecCount: a.inSpecCount,
    }));

  const topInSpec = allAggList
    .filter((a) => a.outSpecCount === 0)
    .sort((a, b) => a.avgTpc - b.avgTpc || b.totalRecords - a.totalRecords)
    .slice(0, 10);

  const topOutSpec = allAggList
    .filter((a) => a.outSpecCount > 0)
    .sort((a, b) => b.outSpecCount - a.outSpecCount || b.avgTpc - a.avgTpc)
    .slice(0, 10);

  return { topInSpec, topOutSpec };
}

// ─── KPI SUMMARY (CIP & COP Terpisah) ─────────────────────────────────────────

export interface KpiSummaryResult {
  totalAktivitas: number;
  inSpecCount: number;
  outSpecCount: number;
  reviewCount: number;
  inSpecPct: number;
  outSpecPct: number;
  avgCipTpc: number | null;
  avgCopTpc: number | null;
  avgCipStr: string;
  avgCopStr: string;
  avgTpc: number;
  numericTpcCount: number;
  cipCount: number;
  copCount: number;
  overdueCount: number;
  warningCount: number;
}

export function computeKpiSummary(
  records: any[],
  schedules: StationScheduleStatus[] = []
): KpiSummaryResult {
  const total = records.length;
  let inSpecCount = 0;
  let outSpecCount = 0;
  let reviewCount = 0;

  let cipSum = 0;
  let cipCount = 0;
  let copSum = 0;
  let copCount = 0;
  let allSum = 0;
  let allCount = 0;

  records.forEach((r) => {
    const statusVal = r.status || r.statusTpc;
    const cat = r.stationKategori || r.category || (r.stationId?.startsWith("AT") || r.stationId?.startsWith("Line") ? "CIP" : "COP");
    const tpc = r.resultTpc;
    const numericTpc =
      typeof tpc === "number"
        ? tpc
        : typeof tpc === "string" && tpc.trim() !== ""
          ? Number(tpc)
          : Number.NaN;

    if (statusVal === "In Spec") inSpecCount++;
    else if (statusVal === "Out Spec") outSpecCount++;
    else if (statusVal === "Perlu Tinjauan") reviewCount++;

    if (Number.isFinite(numericTpc)) {
      allSum += numericTpc;
      allCount++;
      if (cat === "CIP") {
        cipSum += numericTpc;
        cipCount++;
      } else {
        copSum += numericTpc;
        copCount++;
      }
    }
  });

  const validTotal = inSpecCount + outSpecCount;
  const inSpecPct = validTotal > 0 ? Math.round((inSpecCount / validTotal) * 100) : 100;
  const outSpecPct = validTotal > 0 ? Math.round((outSpecCount / validTotal) * 100) : 0;

  const avgCipTpc = cipCount > 0 ? Math.round((cipSum / cipCount) * 10) / 10 : null;
  const avgCopTpc = copCount > 0 ? Math.round((copSum / copCount) * 10) / 10 : null;
  const avgTpc = allCount > 0 ? Math.round((allSum / allCount) * 10) / 10 : 0;

  const avgCipStr = avgCipTpc !== null ? `${avgCipTpc} CFU/mL` : "-";
  const avgCopStr = avgCopTpc !== null ? `${avgCopTpc} CFU/swab` : "-";

  const overdueCount = schedules.filter((s) => s.statusJadwal === "OVERDUE").length;
  const warningCount = schedules.filter((s) => s.statusJadwal === "EARLY_WARNING" || s.statusJadwal === "DUE_TODAY").length;

  return {
    totalAktivitas: total,
    inSpecCount,
    outSpecCount,
    reviewCount,
    inSpecPct,
    outSpecPct,
    avgCipTpc,
    avgCopTpc,
    avgCipStr,
    avgCopStr,
    avgTpc,
    numericTpcCount: allCount,
    cipCount,
    copCount,
    overdueCount,
    warningCount,
  };
}
