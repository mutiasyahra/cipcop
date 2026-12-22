"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Chart, registerables, Plugin } from "chart.js";
import * as XLSX from "xlsx";

import {
  STATION_MASTER,
  DB_KEY,
  SanitasiRecord,
} from "./data";
import {
  getJakartaDate,
  getJakartaClockDisplay,
  getWeekPabrik,
  computeStationSchedules,
  computeKpiSummary,
} from "@/lib/sanitasi-helpers";
import {
  DATE_TO_WEEK_2026,
  MONTH_TO_WEEKS_2026,
  getOperationalMonthForDate,
  getOperationalWeekRange2026,
} from "@/lib/operational-calendar";
import { MASTER_STATION_DATA } from "@/lib/master-station-data";
import { MASTER_PRODUCT_LIST } from "@/lib/excel-template";

import { Navbar } from "./components/Navbar";
import { Subnav } from "./components/Subnav";
import { SlicerRibbon } from "./components/SlicerRibbon";
import { KpiRow } from "./components/KpiRow";
import { OverviewVisualRow } from "./components/OverviewVisualRow";
import { TrendChartSection, TrendGranularity } from "./components/TrendChartSection";
import { MatrixTableSection } from "./components/MatrixTableSection";
import { MasterLampiran } from "./components/MasterLampiran";
import { InputModal } from "./components/InputModal";
import { RincianHarianSection } from "./components/RincianHarianSection";
import { ToastContainer, ToastItem } from "./components/ToastNotification";
import { ImportConfirmModal, ImportPreviewData } from "./components/ImportConfirmModal";
import { LoginAdminModal } from "./components/LoginAdminModal";
import { RantaiBatchSection } from "./components/RantaiBatchSection";

Chart.register(...registerables);

function getRecordMonthKey(date: string): string {
  const year = Number(date.slice(0, 4));
  const month = getOperationalMonthForDate(date);
  return month ? `${year}-${String(month).padStart(2, "0")}` : "";
}

function getRecordWeekKey(date: string): string {
  return `${date.slice(0, 4)}-${getWeekPabrik(date)}`;
}

export default function DashboardPage() {
  // ── State Dataset ──
  const [sanitasiDataset, setSanitasiDataset] = useState<SanitasiRecord[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  // ── Admin Auth State (Poin 17, 20) ──
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminUser, setAdminUser] = useState<{ id: number; username: string; namaTampil: string } | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isCapturingOverview, setIsCapturingOverview] = useState(false);

  // ── Toast Notification State ──
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const showToast = (toast: Omit<ToastItem, "id">) => {
    const id = Date.now().toString() + Math.random().toString(36).slice(2, 6);
    setToasts((prev) => [...prev, { ...toast, id }]);
  };
  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // ── Import Confirmation Modal State ──
  const [importModalData, setImportModalData] = useState<{
    isOpen: boolean;
    preview: ImportPreviewData | null;
    loading: boolean;
  }>({
    isOpen: false,
    preview: null,
    loading: false,
  });

  // ── Tab State (Tersimpan di localStorage & hash saat refresh) ──
  const [activeTab, setActiveTab] = useState<"overview" | "matrix" | "lampiran">(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash.replace("#", "");
      if (hash === "overview" || hash === "matrix" || hash === "lampiran") return hash;
      const saved = localStorage.getItem("cip_cop_active_tab");
      if (saved === "overview" || saved === "matrix" || saved === "lampiran") return saved;
    }
    return "overview";
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash.replace("#", "");
      if (hash === "overview" || hash === "matrix" || hash === "lampiran") {
        setActiveTab(hash);
      } else {
        const saved = localStorage.getItem("cip_cop_active_tab");
        if (saved === "overview" || saved === "matrix" || saved === "lampiran") {
          setActiveTab(saved);
        }
      }
    }
  }, []);

  // Tanggal hari ini WIB (Jakarta)
  const todayJkt = useMemo(() => getJakartaDate(), []);

  // ── Slicer Filters State (Default dinamis mengikuti data / hari ini) ──
  const [slicerYear, setSlicerYear] = useState<string[]>([]);
  const [slicerMonth, setSlicerMonth] = useState<string[]>([]);
  const [slicerWeek, setSlicerWeek] = useState<string[]>([]);
  const [slicerDate, setSlicerDate] = useState<string>("all");
  const [globalPeriodic, setGlobalPeriodic] = useState("all");
  const [slicerCategory, setSlicerCategory] = useState("all");
  const [slicerLine, setSlicerLine] = useState("all");
  const [slicerStation, setSlicerStation] = useState("all");
  const [slicerProduct, setSlicerProduct] = useState<string[]>([]);
  const [slicerShift, setSlicerShift] = useState<string[]>([]);
  const [slicerStatus, setSlicerStatus] = useState("all");
  const [slicerSearch, setSlicerSearch] = useState("");

  const ribbonFileInputRef = useRef<HTMLInputElement>(null);

  // ── Trend Chart Filter ──
  const [selectedChartStations, setSelectedChartStations] = useState<string[]>([]);
  const [multiMonthGranularity, setMultiMonthGranularity] = useState<"week" | "bulan">("week");

  // ── Matrix Table Filters ──
  const [tblSearch, setTblSearch] = useState("");

  // ── Modal State ──
  const [isModalOpen, setIsModalOpen] = useState(false);

  // ── Scatter Link to Rincian Harian Date ──
  const [targetOpenDate, setTargetOpenDate] = useState<string | null>(null);

  // ── Live Clock State ──
  const [liveClockDisplay, setLiveClockDisplay] = useState("Memuat jam...");

  // ── Chart Refs & Instances ──
  const pieCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const comboCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const tpcCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const pieChartInstance = useRef<Chart<any, any, any> | null>(null);
  const comboChartInstance = useRef<Chart<any, any, any> | null>(null);
  const tpcChartInstance = useRef<Chart<any, any, any> | null>(null);

  // ── Database Connection & Status ──
  const [dbStatus, setDbStatus] = useState<string>("Memuat DB...");

  useEffect(() => {
    if (isMounted) {
      setDbStatus(
        sanitasiDataset.length > 0
          ? `DB: Aktif (${sanitasiDataset.length} data)`
          : "DB: Aktif (0 data)"
      );
    }
  }, [isMounted, sanitasiDataset.length]);

  // ── Inisialisasi Dataset dari API Database (Tanpa auto-seed dummy jika kosong) ──
  useEffect(() => {
    setIsMounted(true);
    try {
      const cached = localStorage.getItem("cip_cop_admin_user");
      if (cached) {
        setAdminUser(JSON.parse(cached));
        setIsAdmin(true);
      }
    } catch {}
    async function loadData() {
      try {
        const res = await fetch("/api/sanitasi?limit=5000");
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data)) {
            // Mapping field baru (db) ke kompatibilitas UI
            const mapped: SanitasiRecord[] = json.data.map((r: any) => ({
              no: r.id,
              tanggal: r.tanggal,
              shift: r.shift,
              product: r.product,
              stationKey: r.stationId,
              stationName: r.stationNama,
              category: r.stationKategori || "CIP",
              line: r.line || (STATION_MASTER[r.stationId]?.line) || "Line Alpha",
              isContact: true,
              periodic: r.periodic || r.stationPeriodic || "Batch",
              beforeManual: r.beforeManual,
              beforeManualTeks: r.beforeManualTeks,
              beforeEffective: r.beforeEffective,
              isBeforeOverridden: r.isBeforeOverridden,
              batchId: r.batchId,
              stdTpc: r.standar || 200,
              resultTpc: r.resultTpc,
              nilaiAsli: r.nilaiAsli,
              status: r.status,
              statusTpc: r.status,
              statusFg: r.statusFg,
              pic: r.pic,
              spv: r.spv,
              jadwalCleaning: r.tanggal,
              dueDate: r.tanggal,
              tanggalPelaksanaan: r.tanggal,
              weekPabrik: getWeekPabrik(r.tanggal),
              sumber: r.sumber,
            }));

            setSanitasiDataset(mapped);
            setDbStatus(`DB: Aktif (${mapped.length} data)`);

            // Set default week ke periode data terbaru jika ada
            if (mapped.length > 0) {
              const dates = mapped.map((x) => x.tanggal).sort().reverse();
              const latestDate = dates[0];
              const latestWeek = getWeekPabrik(latestDate);
              // Default tetap semua week ("all")
            }
            return;
          }
        }
      } catch (err) {
        console.warn("Koneksi API database error, mencoba fallback:", err);
      }

      // Jika database kosong, tidak melakukan auto-seed dummy!
      setSanitasiDataset([]);
      setDbStatus("DB: Kosong (Siap Data Baru)");
    }

    loadData();

    // Check admin authentication session (Poin 17, 19, 20)
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((json) => {
        if (json.success && (json.authenticated || json.isAdmin) && json.user) {
          setIsAdmin(true);
          setAdminUser(json.user);
          try { localStorage.setItem("cip_cop_admin_user", JSON.stringify(json.user)); } catch {}
        } else {
          setIsAdmin(false);
          setAdminUser(null);
      try { localStorage.removeItem("cip_cop_admin_user"); } catch {}
          try { localStorage.removeItem("cip_cop_admin_user"); } catch {}
        }
      })
      .catch(() => {
        setIsAdmin(false);
        setAdminUser(null);
      try { localStorage.removeItem("cip_cop_admin_user"); } catch {}
      });
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setIsAdmin(false);
      setAdminUser(null);
      try { localStorage.removeItem("cip_cop_admin_user"); } catch {}
      showToast({
        type: "info",
        title: "Logout Berhasil",
        message: "Anda kembali ke Mode Lihat.",
      });
    } catch (err: any) {
      console.error("Logout error:", err);
    }
  };

  const saveDataset = (newDataset: SanitasiRecord[]) => {
    setSanitasiDataset(newDataset);
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(newDataset));
    } catch (e) {
      console.error(e);
    }
  };

  // ── Live Digital Clock (Timezone Asia/Jakarta) ──
  useEffect(() => {
    const update = () => {
      setLiveClockDisplay(getJakartaClockDisplay());
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  // ── Dynamic Options for Slicers ──
  const weekOptions = useMemo(() => {
    const selectedYears = new Set(slicerYear);
    const weekSet = new Set<number>();

    if (slicerYear.length === 0 || selectedYears.has("2026")) {
      if (slicerMonth.length === 0) {
        DATE_TO_WEEK_2026.forEach(({ week }) => weekSet.add(week));
      } else {
        slicerMonth.forEach((month) => {
          (MONTH_TO_WEEKS_2026[Number(month)] || []).forEach((week) => weekSet.add(week));
        });
      }
    }

    sanitasiDataset.forEach((item) => {
      if (!item.tanggal) return;
      const tglStr = String(item.tanggal).slice(0, 10);
      const year = tglStr.slice(0, 4);
      if (selectedYears.size > 0 && !selectedYears.has(year)) return;
      const month = getOperationalMonthForDate(tglStr);
      if (slicerMonth.length > 0 && (!month || !slicerMonth.includes(String(month)))) return;
      weekSet.add(getWeekPabrik(tglStr));
    });

    const currentWeekNum = todayJkt ? getWeekPabrik(todayJkt) : null;

    return Array.from(weekSet)
      .sort((a, b) => a - b)
      .map((w) => ({
        value: String(w),
        label: w === currentWeekNum ? `Week ${w} (Minggu Ini)` : `Week ${w}`,
      }));
  }, [sanitasiDataset, slicerYear, slicerMonth, todayJkt]);

  const dateOptions = useMemo(() => {
    const selectedYears = new Set(slicerYear);
    const dateSet = new Set<string>();

    const matchesDateFilters = (date: string) => {
      const year = date.slice(0, 4);
      const month = getOperationalMonthForDate(date);
      const week = getWeekPabrik(date);
      if (selectedYears.size > 0 && !selectedYears.has(year)) return false;
      if (slicerMonth.length > 0 && (!month || !slicerMonth.includes(String(month)))) return false;
      if (slicerWeek.length > 0 && !slicerWeek.includes(String(week))) return false;
      return true;
    };

    sanitasiDataset.forEach((item) => {
      if (!item.tanggal) return;
      const tglStr = String(item.tanggal).slice(0, 10);
      if (!matchesDateFilters(tglStr)) return;
      dateSet.add(tglStr);
    });

    if (slicerWeek.length > 0 && (slicerYear.length === 0 || selectedYears.has("2026"))) {
      slicerWeek.forEach((week) => {
        const range = getOperationalWeekRange2026(Number(week));
        if (!range) return;
        const start = new Date(`${range.start}T00:00:00Z`);
        const end = new Date(`${range.end}T00:00:00Z`);
        for (const date = new Date(start); date <= end; date.setUTCDate(date.getUTCDate() + 1)) {
          const dateKey = date.toISOString().slice(0, 10);
          if (matchesDateFilters(dateKey)) dateSet.add(dateKey);
        }
      });
    }

    if (todayJkt) {
      if (matchesDateFilters(todayJkt)) dateSet.add(todayJkt);
    }

    const months = [
      "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
      "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
    ];

    return Array.from(dateSet)
      .sort((a, b) => b.localeCompare(a))
      .map((dStr) => {
        const d = new Date(dStr + "T00:00:00");
        const isToday = dStr === todayJkt;
        const formatted = !isNaN(d.getTime())
          ? `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`
          : dStr;
        return {
          value: dStr,
          label: isToday ? `⚡ ${formatted} (Hari Ini)` : formatted,
        };
      });
  }, [sanitasiDataset, slicerYear, slicerMonth, slicerWeek, todayJkt]);

  // Produk per line — filter sesuai line yang dipilih
  const PRODUCTS_BY_LINE: Record<string, string[]> = {
    "Line Alpha": [
      "Choc Rocks Bar Chocolate", "Choc Rocks Bar DalgonaCoffe", "Choc Rocks Bar Peach Mochi",
      "Choc Rocks Bar Vanilla", "CRB Korean Choco Min", "CRB Korean Goguma",
      "Kul Iglo Choco Flakes", "Kul Iglo Chocolate", "Kul Iglo Vanilla",
      "Kul Kul Choco Sprinklez", "Kul Kul Fruity B Berry+Puree", "Kul Kul Fruity Grape+Puree",
      "Kul Kul Fruity Manggo", "Kul Kul Fruity Orange", "Kul Kul Fruity Strawberry",
      "Lokarasa Kelapa Durian", "Lokarasa Kelapa Kopyor", "Lokarasa Rujak",
      "Choc Rocks Bar Red Velvet",
    ],
    "Line Beta": [
      "Tam-Tam Chocolate", "Tam-Tam Caramello", "Tam-Tam Sweet Corn",
      "Tam-Tam Choco Strawberry Chips", "Tam-Tam Choco Vanilla Chips",
    ],
    "Line Gamma": [
      "Choc Rocks Cone Vanilla", "Choc Rocks Cone Chocolate",
    ],
  };

  const productOptions = useMemo(() => {
    const set = new Set<string>();
    // Tambah produk sesuai line yang dipilih (atau semua jika "all")
    if (slicerLine === "all") {
      MASTER_PRODUCT_LIST.forEach((p) => set.add(p));
    } else {
      (PRODUCTS_BY_LINE[slicerLine] || []).forEach((p) => set.add(p));
    }
    // Tambah produk aktual dari database (sesuai line jika difilter)
    sanitasiDataset.forEach((x) => {
      if (!x.product || x.product === "-") return;
      if (slicerLine !== "all" && x.line !== slicerLine) return;
      set.add(x.product);
    });
    return Array.from(set).sort();
  }, [sanitasiDataset, slicerLine]);

  // ── Slicer Handlers (Cascading Reset) ──
  const handleYearChange = (yr: string[]) => {
    setSlicerYear(yr);
    setSlicerMonth([]);
    setSlicerWeek([]);
    setSlicerDate("all");
  };
  const handleMonthChange = (mo: string[]) => {
    setSlicerMonth(mo);
    setSlicerWeek([]);
    setSlicerDate("all");
  };
  const handleWeekChange = (wk: string[]) => {
    setSlicerWeek(wk);
    if (wk.length > 0) {
      const hasOperationalYear = slicerYear.length === 0 || slicerYear.includes("2026");
      if (hasOperationalYear) {
        const mappedMonths = new Set(Object.entries(MONTH_TO_WEEKS_2026)
          .filter(([, weeks]) => weeks.some((week) => wk.includes(String(week))))
          .map(([month]) => month));
        if (slicerYear.length === 0 || slicerYear.some((year) => year !== "2026")) {
          sanitasiDataset.forEach((item) => {
            const year = item.tanggal.slice(0, 4);
            if (
              year !== "2026" &&
              (slicerYear.length === 0 || slicerYear.includes(year)) &&
              wk.includes(String(getWeekPabrik(item.tanggal)))
            ) {
              mappedMonths.add(String(Number(item.tanggal.slice(5, 7))));
            }
          });
        }
        setSlicerMonth(Array.from(mappedMonths));
      } else {
        const matchingMonths = new Set(
          sanitasiDataset
            .filter((item) =>
              slicerYear.includes(item.tanggal.slice(0, 4)) &&
              wk.includes(String(getWeekPabrik(item.tanggal)))
            )
            .map((item) => String(Number(item.tanggal.slice(5, 7)))),
        );
        setSlicerMonth(Array.from(matchingMonths));
      }
    }
    setSlicerDate("all");
  };
  const handleDateChange = (dt: string) => setSlicerDate(dt);

  const handleSetDateToday = () => {
    const d = new Date(todayJkt + "T00:00:00");
    setSlicerYear([String(d.getFullYear())]);
    setSlicerMonth([String(getOperationalMonthForDate(todayJkt) ?? d.getMonth() + 1)]);
    setSlicerWeek([String(getWeekPabrik(todayJkt))]);
    setSlicerDate(todayJkt);
  };

  const handleResetFilters = () => {
    setGlobalPeriodic("all");
    setSlicerCategory("all");
    setSlicerLine("all");
    setSlicerStation("all");
    setSlicerProduct([]);
    setSlicerShift([]);
    setSlicerStatus("all");
    setSlicerSearch("");
    setSlicerYear([]);
    setSlicerMonth([]);
    setSlicerWeek([]);
    setSlicerDate("all");
  };

  // ── Filter Engine ──
  const filteredDataset = useMemo(() => {
    return sanitasiDataset.filter((item) => {
      if (globalPeriodic !== "all" && item.periodic !== globalPeriodic) return false;
      if (slicerCategory !== "all" && item.category !== slicerCategory) return false;
      if (slicerLine !== "all" && item.line !== slicerLine) return false;
      if (slicerStatus !== "all") {
        const effectiveStatus = item.status || item.statusTpc || "";
        if (slicerStatus === "In Spec:std200") {
          if (effectiveStatus !== "In Spec" || (item.stdTpc || 200) !== 200) return false;
        } else if (slicerStatus === "In Spec:std400") {
          if (effectiveStatus !== "In Spec" || (item.stdTpc || 200) !== 400) return false;
        } else if (slicerStatus === "Out Spec") {
          if (
            effectiveStatus !== "Out Spec" &&
            effectiveStatus !== "Perlu Tinjauan"
          ) {
            return false;
          }
        } else if (effectiveStatus !== slicerStatus) {
          return false;
        }
      }
      if (slicerStation !== "all" && item.stationKey !== slicerStation) return false;
      if (slicerShift.length > 0 && !slicerShift.includes(String(item.shift))) return false;

      if (slicerProduct.length > 0) {
        const p = item.product || "";
        const pBase = p.split(" (")[0].trim();
        const matched = slicerProduct.some((sp) => {
          const sBase = sp.split(" (")[0].trim();
          return p === sp || pBase === sp || p === sBase;
        });
        if (!matched) return false;
      }

      if (slicerSearch.trim()) {
        const q = slicerSearch.toLowerCase().trim();
        const text = `${item.product || ""} ${item.batchId || ""} ${item.stationName || ""} ${item.stationKey || ""} ${item.pic || ""} ${item.spv || ""} ${item.status || ""}`.toLowerCase();
        if (!text.includes(q)) return false;
      }

      if (
        slicerYear.length > 0 ||
        slicerMonth.length > 0 ||
        slicerWeek.length > 0 ||
        slicerDate !== "all"
      ) {
        const year = item.tanggal.slice(0, 4);
        const month = getOperationalMonthForDate(item.tanggal);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(item.tanggal)) return false;
        if (slicerYear.length > 0 && !slicerYear.includes(year)) return false;
        if (slicerMonth.length > 0 && (!month || !slicerMonth.includes(String(month)))) return false;
        if (slicerWeek.length > 0 && !slicerWeek.includes(String(getWeekPabrik(item.tanggal)))) return false;
        if (slicerDate !== "all" && item.tanggal !== slicerDate) return false;
      }
      return true;
    });
  }, [
    sanitasiDataset,
    globalPeriodic,
    slicerCategory,
    slicerLine,
    slicerStation,
    slicerProduct,
    slicerShift,
    slicerStatus,
    slicerSearch,
    slicerYear,
    slicerMonth,
    slicerWeek,
    slicerDate,
  ]);

  // Status jadwal jatuh tempo per station kontak produk (A6)
  const stationScheduleStatuses = useMemo(() => {
    const refDate = slicerDate !== "all" ? slicerDate : todayJkt;
    return computeStationSchedules(filteredDataset, refDate);
  }, [filteredDataset, slicerDate, todayJkt]);

  // ── KPI Summary (Mutu & Jadwal terpisah) ──
  const kpiSummary = useMemo(
    () => computeKpiSummary(filteredDataset, stationScheduleStatuses),
    [filteredDataset, stationScheduleStatuses]
  );

  // ── Penentuan Granularitas Grafik Mengikuti Filter ──
  // Aturan standar:
  // - Pilih Tahun / Semua: grafik per Bulan
  // - Pilih Bulan tertentu: grafik per Week Pabrik
  // - Pilih Week tertentu atau Tanggal: grafik per Hari
  const defaultGranularity: TrendGranularity = useMemo(() => {
    if (slicerWeek.length > 0 || slicerDate !== "all") {
      return "hari";
    }
    if (slicerMonth.length > 0) {
      return "week";
    }
    return "bulan";
  }, [slicerWeek, slicerDate, slicerMonth]);

  const effectiveGranularity: TrendGranularity =
    slicerWeek.length > 0 || slicerDate !== "all"
      ? "hari"
      : slicerMonth.length > 1
      ? multiMonthGranularity
      : defaultGranularity;

  // ── Pie Chart Stats ──
  const inSpecCount = kpiSummary.inSpecCount;
  const outSpecCount = kpiSummary.outSpecCount;
  const inSpecPct = kpiSummary.inSpecPct;
  const outSpecPct = kpiSummary.outSpecPct;

  const selectedChartRecords = useMemo(
    () =>
      selectedChartStations.length === 0
        ? filteredDataset
        : filteredDataset.filter((item) => selectedChartStations.includes(item.stationKey)),
    [filteredDataset, selectedChartStations],
  );
  const chartScopeNote = slicerYear.some((year) => year !== "2026") ||
    (slicerYear.length === 0 && filteredDataset.some((item) => item.tanggal.slice(0, 4) !== "2026"))
    ? "Kalender operasional berlaku untuk 2026. Tahun lain menggunakan bulan kalender dan ISO Week - 1."
    : undefined;
  const isAllChartStations =
    selectedChartStations.length === 0 ||
    selectedChartStations.length === Object.keys(STATION_MASTER).filter(k => slicerLine === "all" || STATION_MASTER[k].line === slicerLine).length;

  // ── Insight Content ──
  const insightContent = useMemo(() => {
    const total = selectedChartRecords.length;
    if (total === 0) {
      return (
        <>
          <div style={{ fontSize: "16px" }}>ℹ️</div>
          <div>
            <b>Tidak ada data sanitasi</b> pada filter yang dipilih. Silakan ubah filter waktu atau impor data baru.
          </div>
        </>
      );
    }

    if (isAllChartStations) {
      return (
        <>
          <div style={{ fontSize: "16px" }}>💡</div>
          <div>
            <b>Insight Kepatuhan {slicerLine === "all" ? "Semua Line" : slicerLine}:</b> Dari <b>{total} aktivitas tercatat</b> pada periode terfilter, tingkat kepatuhan In Spec mencapai <b>{inSpecPct}%</b>.
          </div>
        </>
      );
    } else {
      const stationRecords = selectedChartRecords;
      const stationLabels = selectedChartStations
        .map((station) => STATION_MASTER[station]?.name || station)
        .join(", ");
      const stationLabel = selectedChartStations.length === 1
        ? stationLabels
        : `${selectedChartStations.length} station terpilih (${stationLabels})`;
      if (stationRecords.length > 0) {
        const lastRec = stationRecords[0];
        const isOk = lastRec.status === "In Spec";
        const satuanStr = lastRec.category === "COP" ? "CFU/swab" : "CFU/mL";
        return (
          <>
            <div style={{ fontSize: "16px" }}>🔍</div>
            <div>
              <b>Station Focus [{stationLabel}]:</b> Tercatat {stationRecords.length} aktivitas pada periode ini. Hasil terkini:{" "}
              <b style={{ color: isOk ? "var(--color-in-spec)" : "var(--color-out-spec)" }}>
                {lastRec.status}
              </b>{" "}
              (TPC: {lastRec.resultTpc !== null ? `${lastRec.resultTpc} ${satuanStr}` : lastRec.nilaiAsli}). PIC: <b>{lastRec.pic}</b>, SPV: <b>{lastRec.spv}</b>.
            </div>
          </>
        );
      }
      return (
        <>
          <div style={{ fontSize: "16px" }}>🔍</div>
          <div>
            <b>Station Focus [{stationLabel}]:</b> Belum ada catatan aktivitas pada periode terfilter.
          </div>
        </>
      );
    }
  }, [selectedChartRecords, inSpecPct, isAllChartStations, selectedChartStations]);

  // ── Matriks Kontrol Filter (Mendukung pencarian Batch ID) ──
  const matrixFilteredRecords = useMemo(() => {
    const q = tblSearch.trim().toLowerCase();
    return filteredDataset.filter((item) => {
      if (q) {
        const matchName = (
          STATION_MASTER[item.stationKey]?.name ||
          item.stationName ||
          ""
        ).toLowerCase().includes(q);
        const matchProd = (item.product || "").toLowerCase().includes(q);
        const matchPic = (item.pic || "").toLowerCase().includes(q);
        const matchBatch = (item.batchId || "").toLowerCase().includes(q);
        if (!matchName && !matchProd && !matchPic && !matchBatch) return false;
      }
      return true;
    });
  }, [filteredDataset, tblSearch]);

  // ── Render Charts via useEffect ──
  useEffect(() => {
    if (!isMounted) return;

    const isDark = document.documentElement.dataset.theme === "dark";
    const textColor = isDark ? "#94a3b8" : "#64748b";
    const gridColor = isDark ? "#334155" : "#cbd5e1";

    // 1. Pie Chart
    if (pieCanvasRef.current) {
      if (pieChartInstance.current) pieChartInstance.current.destroy();

      const hasData = inSpecCount + outSpecCount > 0;
      pieChartInstance.current = new Chart(pieCanvasRef.current, {
        type: "doughnut",
        data: {
          labels: hasData ? ["In Spec", "Out Spec"] : ["Belum Ada Data"],
          datasets: [
            {
              data: hasData ? [inSpecCount, outSpecCount] : [1],
              backgroundColor: hasData ? ["#16a34a", "#dc2626"] : ["#cbd5e1"],
              borderColor: isDark ? "#131b2e" : "#ffffff",
              borderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "70%",
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: function (ctx: any) {
                  if (!hasData) return " Belum ada data pada periode ini";
                  return ` ${ctx.label}: ${ctx.raw} Aktivitas (${
                    ctx.label === "In Spec" ? inSpecPct : outSpecPct
                  }%)`;
                },
              },
            },
          },
        } as any,
      });
    }

    // 2. Combo Trend Chart (Mendukung granularitas: Hari, Week Pabrik, Bulan)
    if (comboCanvasRef.current) {
      if (comboChartInstance.current) comboChartInstance.current.destroy();

      const chartItems = selectedChartRecords;

      let labels: string[] = [];
      const inSpecBars: (number | null)[] = [];
      const outSpecBars: (number | null)[] = [];
      const consistencyLine: (number | null)[] = [];
      const pointRadii: number[] = [];
      const pointBgColors: string[] = [];
      const pointBorderColors: string[] = [];
      const pointBorderWidths: number[] = [];
      const metaBuckets: any[] = [];

      if (effectiveGranularity === "hari") {
        const allDays: string[] = [];

        const formatLocalYMD = (d: Date): string => {
          const y = d.getFullYear();
          const m = String(d.getMonth() + 1).padStart(2, "0");
          const day = String(d.getDate()).padStart(2, "0");
          return `${y}-${m}-${day}`;
        };

        if (slicerWeek.length === 1) {
          // Bila user memilih 1 Week tertentu, selalu tampilkan tepat 7 hari (Senin s/d Minggu)
          const wkNum = parseInt(slicerWeek[0]);
          const sampleItem = sanitasiDataset.find((x) =>
            getWeekPabrik(x.tanggal) === wkNum &&
            (slicerYear.length === 0 || slicerYear.includes(x.tanggal.slice(0, 4)))
          );
          if (sampleItem) {
            const d = new Date(sampleItem.tanggal + "T00:00:00");
            const dayOfWeek = d.getDay(); // 0 is Sunday, 1 is Monday...
            const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
            const monday = new Date(d);
            monday.setDate(monday.getDate() + mondayOffset);
            for (let i = 0; i < 7; i++) {
              const cur = new Date(monday);
              cur.setDate(cur.getDate() + i);
              allDays.push(formatLocalYMD(cur));
            }
          }
        }

        if (allDays.length === 0) {
          // Rentang tanggal dari min s/d max pada filteredDataset (atau 7 hari terakhir jika kosong)
          const validDates = chartItems.map((x) => x.tanggal).filter(Boolean).sort();
          let minDStr = validDates[0];
          let maxDStr = validDates[validDates.length - 1];

          if (!minDStr || !maxDStr) {
            const d = new Date(todayJkt + "T00:00:00");
            maxDStr = todayJkt;
            const pastD = new Date(d);
            pastD.setDate(pastD.getDate() - 6);
            minDStr = formatLocalYMD(pastD);
          }

          const curDate = new Date(minDStr + "T00:00:00");
          const endDate = new Date(maxDStr + "T00:00:00");

          // Buat deretan setiap hari (termasuk hari bolong)
          while (curDate <= endDate) {
            allDays.push(formatLocalYMD(curDate));
            curDate.setDate(curDate.getDate() + 1);
          }
        }

        const namaHariInitial = ["M", "S", "S", "R", "K", "J", "S"];

        allDays.forEach((dStr) => {
          const dObj = new Date(dStr + "T00:00:00");
          const dayInitial = namaHariInitial[dObj.getDay()];
          const lbl = `${dObj.getDate()}/${dObj.getMonth() + 1} (${dayInitial})`;
          labels.push(lbl);

          const itemsOnDay = chartItems.filter((x) => x.tanggal === dStr);
          const total = itemsOnDay.length;
          const inCount = itemsOnDay.filter((x) => x.status === "In Spec").length;
          const outCount = itemsOnDay.filter((x) => x.status === "Out Spec").length;
          const reviewCount = itemsOnDay.filter((x) => x.status === "Perlu Tinjauan").length;
          const validTotal = inCount + outCount;

          metaBuckets.push({
            type: "hari",
            tanggal: dStr,
            label: lbl,
            total,
            inCount,
            outCount,
            reviewCount,
          });

          if (total === 0) {
            // Hari tanpa catatan: tidak ada batang, garis terputus (null)
            inSpecBars.push(null);
            outSpecBars.push(null);
            consistencyLine.push(null);
            pointRadii.push(0);
            pointBgColors.push("transparent");
            pointBorderColors.push("transparent");
            pointBorderWidths.push(0);
          } else {
            inSpecBars.push(inCount);
            outSpecBars.push(outCount);
            const pct = validTotal > 0 ? Math.round((inCount / validTotal) * 100) : null;
            consistencyLine.push(pct);

            if (total < 3) {
              // Sampel sedikit (n < 3): titik berongga / lebih pucat
              pointRadii.push(4.5);
              pointBgColors.push("#ffffff");
              pointBorderColors.push("#0284c7");
              pointBorderWidths.push(2);
            } else {
              pointRadii.push(3.5);
              pointBgColors.push("#0284c7");
              pointBorderColors.push("#0284c7");
              pointBorderWidths.push(1);
            }
          }
        });
      } else if (effectiveGranularity === "bulan") {
        // Mode Bulan (YYYY-MM)
        const monthSet = new Set<string>();
        chartItems.forEach((x) => {
          const monthKey = getRecordMonthKey(x.tanggal);
          if (monthKey) monthSet.add(monthKey);
        });
        if (slicerYear.length === 0 || slicerYear.includes("2026")) {
          slicerMonth.forEach((month) => {
            monthSet.add(`2026-${String(Number(month)).padStart(2, "0")}`);
          });
        }
        const sortedMonths = Array.from(monthSet).sort();
        const namaBulan = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

        sortedMonths.forEach((mStr) => {
          const [yr, mo] = mStr.split("-").map(Number);
          const lbl = `${namaBulan[(mo || 1) - 1]} ${yr}`;
          labels.push(lbl);

          const itemsInMo = chartItems.filter((x) => getRecordMonthKey(x.tanggal) === mStr);
          const total = itemsInMo.length;
          const inCount = itemsInMo.filter((x) => x.status === "In Spec").length;
          const outCount = itemsInMo.filter((x) => x.status === "Out Spec").length;
          const reviewCount = itemsInMo.filter((x) => x.status === "Perlu Tinjauan").length;
          const validTotal = inCount + outCount;

          metaBuckets.push({
            type: "bulan",
            monthKey: mStr,
            label: lbl,
            total,
            inCount,
            outCount,
            reviewCount,
          });

          inSpecBars.push(inCount);
          outSpecBars.push(outCount);
          const pct = validTotal > 0 ? Math.round((inCount / validTotal) * 100) : null;
          consistencyLine.push(pct);

          pointRadii.push(4);
          pointBgColors.push("#0284c7");
          pointBorderColors.push("#0284c7");
          pointBorderWidths.push(1);
        });
      } else {
        // Mode Week Pabrik (default)
        const weekSet = new Set<string>();
        chartItems.forEach((x) => {
          if (x.tanggal) weekSet.add(getRecordWeekKey(x.tanggal));
        });
        if (slicerYear.length === 0 || slicerYear.includes("2026")) {
          const mappedWeeks = slicerMonth.length > 0
            ? slicerMonth.flatMap((month) => MONTH_TO_WEEKS_2026[Number(month)] || [])
            : DATE_TO_WEEK_2026.map(({ week }) => week);
          mappedWeeks.forEach((week) => weekSet.add(`2026-${week}`));
        }
        const sortedWeeks = Array.from(weekSet).sort((a, b) => {
          const [yearA, weekA] = a.split("-").map(Number);
          const [yearB, weekB] = b.split("-").map(Number);
          return yearA - yearB || weekA - weekB;
        });

        sortedWeeks.forEach((weekKey) => {
          const [year, weekText] = weekKey.split("-");
          const w = Number(weekText);
          const lbl = year === "2026" ? `Wk ${w}` : `Wk ${w} (${year})`;
          labels.push(lbl);

          const itemsInWk = chartItems.filter((x) => getRecordWeekKey(x.tanggal) === weekKey);
          const total = itemsInWk.length;
          const inCount = itemsInWk.filter((x) => x.status === "In Spec").length;
          const outCount = itemsInWk.filter((x) => x.status === "Out Spec").length;
          const reviewCount = itemsInWk.filter((x) => x.status === "Perlu Tinjauan").length;
          const validTotal = inCount + outCount;

          metaBuckets.push({
            type: "week",
            weekPabrik: w,
            year,
            label: lbl,
            total,
            inCount,
            outCount,
            reviewCount,
          });

          inSpecBars.push(inCount);
          outSpecBars.push(outCount);
          const pct = validTotal > 0 ? Math.round((inCount / validTotal) * 100) : null;
          consistencyLine.push(pct);

          if (total < 3) {
            pointRadii.push(4.5);
            pointBgColors.push("#ffffff");
            pointBorderColors.push("#0284c7");
            pointBorderWidths.push(2);
          } else {
            pointRadii.push(3.5);
            pointBgColors.push("#0284c7");
            pointBorderColors.push("#0284c7");
            pointBorderWidths.push(1);
          }
        });
      }

      // Garis target 90% (horizontal line)
      const target90Line = labels.map(() => 90);

      comboChartInstance.current = new Chart(comboCanvasRef.current, {
        type: "bar",
        data: {
          labels,
          datasets: [
            {
              type: "line" as const,
              label: "Kepatuhan Mutu (%)",
              data: consistencyLine,
              borderColor: "#0284c7",
              backgroundColor: pointBgColors,
              pointBorderColor: pointBorderColors,
              pointBorderWidth: pointBorderWidths,
              borderWidth: 2.5,
              pointRadius: pointRadii,
              pointHoverRadius: 6,
              spanGaps: false, // Terputus jika null (hari bolong)
              yAxisID: "y1",
            },
            {
              type: "bar" as const,
              label: "In Spec",
              data: inSpecBars as any,
              backgroundColor: "#16a34a",
              yAxisID: "y",
            },
            {
              type: "bar" as const,
              label: "Out Spec",
              data: outSpecBars as any,
              backgroundColor: "#dc2626",
              yAxisID: "y",
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          onClick: (_event: any, elements: any[]) => {
            if (elements.length > 0) {
              const el = elements[0];
              const b = metaBuckets[el.index];
              if (b) {
                if (b.type === "hari" && b.tanggal) {
                  setTargetOpenDate(b.tanggal);
                  const elSec = document.getElementById("sectionRincianHarian");
                  if (elSec) elSec.scrollIntoView({ behavior: "smooth" });
                } else if (b.type === "week" && b.weekPabrik) {
                  setSlicerWeek([String(b.weekPabrik)]);
                  const elSec = document.getElementById("sectionRincianHarian");
                  if (elSec) elSec.scrollIntoView({ behavior: "smooth" });
                }
              }
            }
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                title: function (items: any[]) {
                  if (!items.length) return "";
                  const idx = items[0].dataIndex;
                  const b = metaBuckets[idx];
                  if (!b) return "";
                  if (b.type === "hari") return `📅 Tanggal: ${b.tanggal}`;
                  if (b.type === "week") return `🗓️ Week ${b.weekPabrik}`;
                  return `📆 Bulan: ${b.label}`;
                },
                label: function (ctx: any) {
                  const idx = ctx.dataIndex;
                  const b = metaBuckets[idx];
                  if (!b || b.total === 0) return " Tidak ada aktivitas tercatat";

                  if (ctx.dataset.label === "Target KPI (90%)") {
                    return " Target: 90%";
                  }

                  if (ctx.dataset.label === "Kepatuhan Mutu (%)") {
                    const sampleNote = b.total < 3 ? ` [Sampel sedikit (n=${b.total})]` : "";
                    const pctStr = b.inCount + b.outCount > 0 ? `${ctx.raw}%` : "-";
                    return ` Kepatuhan Mutu: ${pctStr}${sampleNote}`;
                  }

                  if (ctx.dataset.label === "In Spec") {
                    return ` In Spec: ${b.inCount} akt`;
                  }

                  if (ctx.dataset.label === "Out Spec") {
                    const reviewStr = b.reviewCount > 0 ? ` (TNTC: ${b.reviewCount})` : "";
                    return ` Out Spec: ${b.outCount} akt${reviewStr}`;
                  }

                  return `${ctx.dataset.label}: ${ctx.raw}`;
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: {
                color: textColor,
                font: { size: 8.5 },
                maxRotation: 45,
                autoSkip: true,
                maxTicksLimit: 14,
              },
            },
            y: {
              type: "linear",
              position: "left",
              grid: { color: gridColor, lineWidth: 1.2 },
              ticks: { color: textColor, font: { size: 9 }, stepSize: 1 },
              title: { display: true, text: "Jumlah Aktivitas", color: textColor, font: { size: 8 } },
            },
            y1: {
              type: "linear",
              position: "right",
              min: 0,
              max: 100,
              grid: { display: false },
              ticks: { color: "#0284c7", font: { size: 9 }, callback: (v) => `${v}%` },
            },
          },
        },
      });
    }

    // 3. TPC Actual Scatter Outlier Plot – sumbu X mengikuti effectiveGranularity (hari/week/bulan)
    if (tpcCanvasRef.current) {
      if (tpcChartInstance.current) tpcChartInstance.current.destroy();

      const chartItems = selectedChartRecords;

      const sortedChartItems = [...chartItems].sort(
        (a, b) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime()
      );
      const numericChartItems = sortedChartItems.filter(
        (item) => item.resultTpc !== null && Number.isFinite(Number(item.resultTpc))
      );

      const namaBulan = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];

      // ── Tentukan bucket keys & fungsi getBucketKey sesuai granularitas ──
      let bucketKeys: string[] = [];
      let getBucketKey: (tanggal: string) => string;
      let formatTickFn: (key: string) => string;
      let xAxisTitle = "Tanggal Pelaksanaan";

      if (effectiveGranularity === "hari") {
        // Mode Hari: bucket = tanggal unik
        const uniqueDates = Array.from(new Set(sortedChartItems.map((x) => x.tanggal))).sort();
        bucketKeys = uniqueDates;
        getBucketKey = (t) => t;
        formatTickFn = (key) => {
          const d = new Date(key + "T00:00:00");
          return isNaN(d.getTime()) ? key : `${d.getDate()}/${d.getMonth() + 1}`;
        };
        xAxisTitle = "Tanggal Pelaksanaan (Hari)";
      } else if (effectiveGranularity === "bulan") {
        // Mode Bulan: bucket = YYYY-MM
        const monthSet = new Set<string>();
        sortedChartItems.forEach((x) => {
          const monthKey = getRecordMonthKey(x.tanggal);
          if (monthKey) monthSet.add(monthKey);
        });
        if (slicerYear.length === 0 || slicerYear.includes("2026")) {
          slicerMonth.forEach((month) => {
            monthSet.add(`2026-${String(Number(month)).padStart(2, "0")}`);
          });
        }
        bucketKeys = Array.from(monthSet).sort();
        getBucketKey = (t) => getRecordMonthKey(t);
        formatTickFn = (key) => {
          const [yr, mo] = key.split("-").map(Number);
          return `${namaBulan[(mo || 1) - 1]} ${yr}`;
        };
        xAxisTitle = "Bulan Pelaksanaan";
      } else {
        // Mode Week Pabrik: bucket = nomor week (string)
        const weekSet = new Set<string>();
        sortedChartItems.forEach((x) => {
          if (x.tanggal) weekSet.add(getRecordWeekKey(x.tanggal));
        });
        if (slicerYear.length === 0 || slicerYear.includes("2026")) {
          const mappedWeeks = slicerMonth.length > 0
            ? slicerMonth.flatMap((month) => MONTH_TO_WEEKS_2026[Number(month)] || [])
            : DATE_TO_WEEK_2026.map(({ week }) => week);
          mappedWeeks.forEach((week) => weekSet.add(`2026-${week}`));
        }
        bucketKeys = Array.from(weekSet).sort((a, b) => {
          const [yearA, weekA] = a.split("-").map(Number);
          const [yearB, weekB] = b.split("-").map(Number);
          return yearA - yearB || weekA - weekB;
        });
        getBucketKey = (t) => (t ? getRecordWeekKey(t) : "");
        formatTickFn = (key) => {
          const [year, week] = key.split("-");
          return year === "2026" ? `Wk ${week}` : `Wk ${week} (${year})`;
        };
        xAxisTitle = "Week";
      }

      const bucketIndexMap = new Map(bucketKeys.map((k, i) => [k, i]));

      // Scatter points: distribusikan titik secara alami & proporsional agar tidak rempet/menumpuk
      const scatterPoints = numericChartItems.map((x, idx) => {
        const bKey = getBucketKey(x.tanggal);
        const baseIdx = bucketIndexMap.get(bKey) ?? 0;
        let xPos = baseIdx;

        if (effectiveGranularity === "bulan") {
          // Sebarkan titik berdasarkan tanggal dalam bulan (1 s/d 31) selebar rentang [-0.42, +0.42]
          const d = new Date(x.tanggal + "T00:00:00");
          const day = isNaN(d.getTime()) ? 15 : d.getDate();
          const yr = isNaN(d.getTime()) ? 2026 : d.getFullYear();
          const mo = isNaN(d.getTime()) ? 7 : d.getMonth() + 1;
          const totalDays = new Date(yr, mo, 0).getDate() || 30;
          const dayProgress = (day - 0.5) / totalDays; // 0.01 s/d 0.99
          const dayOffset = (dayProgress - 0.5) * 0.84; // -0.42 s/d +0.42
          const microJitter = ((idx % 7) - 3) * 0.015; // Jitter halus per baris di hari yang sama
          xPos = baseIdx + dayOffset + microJitter;
        } else if (effectiveGranularity === "week") {
          // Sebarkan titik berdasarkan hari dalam seminggu (Senin s/d Minggu)
          const d = new Date(x.tanggal + "T00:00:00");
          const dayOfWeek = isNaN(d.getTime()) ? 3 : (d.getDay() + 6) % 7; // 0=Senin .. 6=Minggu
          const dayProgress = (dayOfWeek + 0.5) / 7;
          const dayOffset = (dayProgress - 0.5) * 0.82;
          const microJitter = ((idx % 5) - 2) * 0.02;
          xPos = baseIdx + dayOffset + microJitter;
        } else {
          // Mode Hari: sebarkan titik pada hari yang sama menggunakan shift & deterministik
          const jitter = ((idx % 13) - 6) * 0.055; // -0.33 s/d +0.33
          xPos = baseIdx + jitter;
        }

        return {
          x: xPos,
          y: x.resultTpc ?? 0,
          raw: x,
          bucketKey: bKey,
        };
      });

      const isSpecial400 = (x: SanitasiRecord) =>
        x.stationKey === "StickInserter" || x.stationKey === "FinalExtractor" || x.stationKey === "DepositorProduct" || x.stdTpc === 200;

      const isItemOutSpec = (x: SanitasiRecord) => {
        if (x.status === "Out Spec" || x.statusTpc === "Out Spec") return true;
        if (x.status === "In Spec" || x.statusTpc === "In Spec") return false;
        const std = x.stdTpc || (isSpecial400(x) ? 400 : 200);
        return (x.resultTpc ?? 0) > std;
      };

      const pointBgColors = numericChartItems.map((x) => {
        if (isItemOutSpec(x)) return isSpecial400(x) ? "#f97316" : "#ef4444";
        if (isSpecial400(x)) return "#9333ea"; // ungu untuk in-spec 400
        return "rgba(22, 163, 74, 0.65)"; // hijau untuk in-spec 200
      });
      const pointBorderColors = numericChartItems.map((x) => {
        if (isItemOutSpec(x)) return isSpecial400(x) ? "#c2410c" : "#991b1b";
        if (isSpecial400(x)) return "#6b21a8";
        return "rgba(21, 128, 61, 0.9)";
      });
      const pointRadii = numericChartItems.map((x) =>
        isItemOutSpec(x) ? 6.5 : (isSpecial400(x) ? 4.5 : 3.5)
      );

      const xAxisMax = Math.max(0.5, bucketKeys.length - 0.5);
      const datasetsTpc: any[] = [];

      const hasSpecial400Station = selectedChartStations.some(
        (station) => station === "StickInserter" || station === "FinalExtractor",
      );
      const hasStandard200Station = selectedChartStations.some(
        (station) => station !== "StickInserter" && station !== "FinalExtractor",
      );
      const hasSpecial400Limit =
        hasSpecial400Station || numericChartItems.some(isSpecial400);
      const hasStandard200Limit =
        hasStandard200Station || !hasSpecial400Limit;

      if (isAllChartStations || hasStandard200Limit) {
        datasetsTpc.push({
          type: "line",
          label: "Batas Maksimum Std ≤200 CFU/mL",
          data: [{ x: -0.5, y: 100 }, { x: xAxisMax, y: 100 }],
          borderColor: "#dc2626",
          borderWidth: 2.2,
          borderDash: [5, 4],
          pointRadius: 0,
          fill: false,
        });
      }
      if (isAllChartStations || hasSpecial400Limit) {
        datasetsTpc.push({
          type: "line",
          label: isAllChartStations
            ? "Batas Maksimum Std ≤400 CFU/swab (Stick Inserter & Final Extractor)"
            : "Batas Maksimum Std ≤400 CFU/swab",
          data: [{ x: -0.5, y: 200 }, { x: xAxisMax, y: 200 }],
          borderColor: "#f97316",
          borderWidth: 2.2,
          borderDash: [5, 4],
          pointRadius: 0,
          fill: false,
        });
      }

      datasetsTpc.push({
        type: "scatter",
        label: "Hasil TPC",
        data: scatterPoints,
        backgroundColor: pointBgColors,
        borderColor: pointBorderColors,
        borderWidth: 1.5,
        pointRadius: pointRadii,
        pointHoverRadius: 7,
      });

      tpcChartInstance.current = new Chart(tpcCanvasRef.current, {
        type: "scatter",
        data: {
          datasets: datasetsTpc,
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          onClick: (event: any, elements: any[]) => {
            if (elements.length > 0) {
              const el = elements[0];
              const pt: any = scatterPoints[el.index];
              if (pt && pt.raw && pt.raw.tanggal) {
                setTargetOpenDate(pt.raw.tanggal);
                const elSec = document.getElementById("sectionRincianHarian");
                if (elSec) elSec.scrollIntoView({ behavior: "smooth" });
              }
            }
          },
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: function (ctx: any) {
                  const pt = ctx.raw;
                  if (!pt || !pt.raw) return ctx.dataset.label || "";
                  const r = pt.raw;
                  const stName =
                    STATION_MASTER[r.stationKey]?.name || r.stationName || r.stationKey;
                  const sat = r.category === "COP" ? "CFU/swab" : "CFU/mL";
                  const isOut = isItemOutSpec(r);
                  const bucketLabel =
                    effectiveGranularity === "bulan"
                      ? formatTickFn(pt.bucketKey)
                      : effectiveGranularity === "week"
                      ? formatTickFn(pt.bucketKey)
                      : r.tanggal;
                  return [
                    `📅 ${bucketLabel} — ${r.tanggal} (Shift ${r.shift})`,
                    `📍 ${stName} (${r.category || "CIP"})`,
                    `🧪 TPC: ${r.resultTpc} ${sat} ${isOut ? "⚠️ OUT SPEC!" : "✅ In Spec"}`,
                    `🍦 Produk: ${r.product || "-"}`,
                    `👤 PIC: ${r.pic} • SPV: ${r.spv}`,
                    `👉 Klik titik untuk buka rincian`,
                  ];
                },
              },
            },
          },
          scales: {
            x: {
              type: "linear",
              min: -0.5,
              max: xAxisMax,
              grid: { color: gridColor, lineWidth: 1.2 },
              ticks: {
                color: textColor,
                font: { size: 8.5 },
                stepSize: 1,
                maxTicksLimit: 14,
                callback: function (val: any) {
                  const idx = Math.round(Number(val));
                  const key = bucketKeys[idx];
                  if (key === undefined) return "";
                  return formatTickFn(key);
                },
              },
              title: {
                display: true,
                text: xAxisTitle,
                color: textColor,
                font: { size: 8.5, weight: 700 },
              },
            },
            y: {
              min: 0,
              max: 550,
              grid: { color: gridColor, lineWidth: 1.2 },
              ticks: { color: textColor, font: { size: 8.5 }, stepSize: 100 },
              title: {
                display: true,
                text: "TPC (CFU/mL / CFU/swab)",
                color: textColor,
                font: { size: 8.5, weight: 700 },
              },
            },
          },
        },
      });
    }

    const handleResize = () => {
      pieChartInstance.current?.resize();
      comboChartInstance.current?.resize();
      tpcChartInstance.current?.resize();
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [
    isMounted,
    inSpecCount,
    outSpecCount,
    inSpecPct,
    outSpecPct,
    sanitasiDataset,
    selectedChartStations,
    selectedChartRecords,
    isAllChartStations,
    filteredDataset,
    effectiveGranularity,
    todayJkt,
  ]);

  // ── Excel Import Handler (Pratinjau Dua Tahap dengan Modal Konfirmasi Desain Sistem) ──
  const handleExcelFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const rows = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1 });

      if (!rows || rows.length < 2) {
        showToast({
          type: "warning",
          title: "File Tidak Valid",
          message: "File Excel kosong atau tidak memiliki baris data.",
        });
        return;
      }

      // Tahap 1: Pratinjau validasi
      const prevRes = await fetch("/api/sanitasi/preview-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });
      const prevJson = await prevRes.json();
      if (!prevJson.success) {
        showToast({
          type: "error",
          title: "Validasi Template Gagal",
          message: prevJson.message || "File tidak dapat dibaca.",
        });
        return;
      }

      // Tampilkan modal konfirmasi bergaya design system
      setImportModalData({
        isOpen: true,
        preview: prevJson.preview,
        loading: false,
      });
    } catch (err: any) {
      console.error(err);
      showToast({
        type: "error",
        title: "Kesalahan Memproses File",
        message: err.message,
      });
    } finally {
      event.target.value = "";
    }
  };

  // ── Simpan Hasil Import Valid ke Database ──
  const handleConfirmImport = async () => {
    if (!importModalData.preview || !importModalData.preview.validRows) return;
    setImportModalData((prev) => ({ ...prev, loading: true }));
    try {
      const bulkRes = await fetch("/api/sanitasi/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: importModalData.preview.validRows }),
      });
      const bulkJson = await bulkRes.json();

      if (bulkJson.success) {
        showToast({
          type: "success",
          title: "Import Data Berhasil!",
          message: `${importModalData.preview.validCount} baris data sanitasi berhasil disimpan ke database.`,
        });
        setImportModalData({ isOpen: false, preview: null, loading: false });

        // Reload dataset dari database
        const refRes = await fetch("/api/sanitasi?limit=5000");
        if (refRes.ok) {
          const fresh = await refRes.json();
          if (fresh.success && Array.isArray(fresh.data)) {
            const mapped: SanitasiRecord[] = fresh.data.map((r: any) => ({
              no: r.id,
              tanggal: r.tanggal,
              shift: r.shift,
              product: r.product,
              stationKey: r.stationId,
              stationName: r.stationNama,
              category: r.stationKategori || "CIP",
              line: r.line || (STATION_MASTER[r.stationId]?.line) || "Line Alpha",
              isContact: true,
              periodic: r.periodic || r.stationPeriodic || "Batch",
              beforeManual: r.beforeManual,
              beforeManualTeks: r.beforeManualTeks,
              beforeEffective: r.beforeEffective,
              isBeforeOverridden: r.isBeforeOverridden,
              batchId: r.batchId,
              stdTpc: r.standar || 200,
              resultTpc: r.resultTpc,
              nilaiAsli: r.nilaiAsli,
              status: r.status,
              statusTpc: r.status,
              statusFg: r.statusFg,
              pic: r.pic,
              spv: r.spv,
              jadwalCleaning: r.tanggal,
              dueDate: r.tanggal,
              tanggalPelaksanaan: r.tanggal,
              weekPabrik: getWeekPabrik(r.tanggal),
              sumber: r.sumber,
            }));
            setSanitasiDataset(mapped);
          }
        }
      } else {
        setImportModalData((prev) => ({ ...prev, loading: false }));
        showToast({
          type: "error",
          title: "Gagal Menyimpan Data",
          message: bulkJson.message || "Gagal menyimpan baris import.",
        });
      }
    } catch (err: any) {
      setImportModalData((prev) => ({ ...prev, loading: false }));
      showToast({
        type: "error",
        title: "Error Koneksi",
        message: err.message,
      });
    }
  };

  // ── Unduh Template Excel Resmi (generate server-side via API route) ──
  const downloadExcelTemplate = async () => {
    try {
      const res = await fetch("/api/template-excel");
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Template_Import_Sanitasi_Line_RIA.xlsx";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 500);
      showToast({
        type: "success",
        title: "Template Berhasil Diunduh",
        message: "File Template_Import_Sanitasi_Line_RIA.xlsx siap diisi.",
      });
    } catch (err: any) {
      showToast({
        type: "error",
        title: "Gagal Mengunduh Template",
        message: err.message,
      });
    }
  };

  // ── Ekspor Matriks ke Excel (Sinkron 16 Kolom Resmi dengan AutoFilter & Dropdown) ──
  const exportTableToExcel = async () => {
    // Gunakan filteredDataset agar hasil ekspor persis sesuai filter pengguna
    const dataToExport = filteredDataset.length > 0 ? filteredDataset : sanitasiDataset;

    if (dataToExport.length === 0) {
      showToast({
        type: "warning",
        title: "Ekspor Dibatalkan",
        message: "Tidak ada data yang sesuai filter untuk diekspor.",
      });
      return;
    }

    try {
      // 1. Coba ekspor melalui API server dengan ExcelJS (16 kolom resmi, styling navy, AutoFilter & Dropdown)
      const res = await fetch("/api/sanitasi/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: dataToExport }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Laporan_Sanitasi_Line_RIA_${todayJkt}.xlsx`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 500);
    } catch (err: any) {
      console.warn("Gagal ekspor via API server, menggunakan fallback XLSX lokal:", err);

      // Fallback lokal SheetJS dengan 14 kolom resmi
      const rows: any[][] = [
        [
          "No",
          "Tanggal",
          "Shift",
          "Nama Produk",
          "No Batch",
          "Station Mesin",
          "Kategori",
          "Periodic",
          "Std TPC",
          "Before",
          "Result (After)",
          "Status",
          "PIC",
          "SPV",
        ],
      ];

      dataToExport.forEach((item, idx) => {
        rows.push([
          idx + 1,
          item.tanggalPelaksanaan || item.tanggal,
          item.shift,
          item.product || "-",
          item.batchId || "-",
          STATION_MASTER[item.stationKey]?.name || item.stationName || item.stationKey,
          item.category || "CIP",
          item.periodic || "Batch",
          item.stdTpc || 200,
          item.beforeEffective !== null && item.beforeEffective !== undefined ? item.beforeEffective : "-",
          item.nilaiAsli || (item.resultTpc !== null ? item.resultTpc : "-"),
          item.statusTpc || item.status,
          item.pic,
          item.spv,
        ]);
      });

      const ws = XLSX.utils.aoa_to_sheet(rows);
      ws["!cols"] = [
        { wch: 6 },
        { wch: 14 },
        { wch: 8 },
        { wch: 32 },
        { wch: 16 },
        { wch: 26 },
        { wch: 10 },
        { wch: 10 },
        { wch: 10 },
        { wch: 12 },
        { wch: 14 },
        { wch: 14 },
        { wch: 20 },
        { wch: 20 },
      ];
      ws["!autofilter"] = { ref: `A1:N${rows.length}` };

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Laporan_Sanitasi");
      XLSX.writeFile(wb, `Laporan_Sanitasi_Line_RIA_${todayJkt}.xlsx`);
    }
  };

  // ── Unduh Gambar Executive Overview (Tanpa Matriks) ──
  const handleDownloadOverview = async () => {
    if (isCapturingOverview) return;
    setIsCapturingOverview(true);
    try {
      showToast({
        type: "info",
        title: "Memproses Gambar",
        message: "Menyiapkan tangkapan layar Executive Overview (JPG)...",
      });

      await new Promise((resolve) => setTimeout(resolve, 250));

      const captureEl = document.getElementById("executiveOverviewCaptureArea");
      if (!captureEl) {
        throw new Error("Area overview tidak ditemukan");
      }

      const html2canvas = (await import("html2canvas")).default;
      const isDark =
        document.documentElement.getAttribute("data-theme") === "dark" ||
        document.documentElement.dataset.theme === "dark";
      const bgCanvas = isDark ? "#090d16" : "#f1f5f9";

      const canvas = await html2canvas(captureEl, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: bgCanvas,
        windowWidth: captureEl.scrollWidth || 1400,
        onclone: (clonedDoc) => {
          const el = clonedDoc.getElementById("executiveOverviewCaptureArea");
          if (el) {
            el.style.backgroundColor = bgCanvas;
            el.style.padding = "14px";
            el.style.boxSizing = "border-box";
            el.style.borderRadius = "8px";

            // Sembunyikan scrollbar agar hasil unduhan rapi
            const scrollables = el.querySelectorAll(
              ".timeline-list, .lb-list, .risk-feed, .rincian-scroll, .batch-scroll"
            );
            scrollables.forEach((s: any) => {
              s.scrollTop = 0;
            });
          }

          // Sinkronkan gambar canvas chart asli ke canvas clone
          const origCanvases = captureEl.querySelectorAll("canvas");
          const clonedCanvases = clonedDoc.querySelectorAll(
            "#executiveOverviewCaptureArea canvas"
          );
          origCanvases.forEach((orig, idx) => {
            const cloned = clonedCanvases[idx] as HTMLCanvasElement | undefined;
            if (cloned && orig) {
              cloned.width = orig.width;
              cloned.height = orig.height;
              const ctx = cloned.getContext("2d");
              if (ctx) {
                ctx.drawImage(orig, 0, 0);
              }
            }
          });
        },
      });

      const today = new Date().toISOString().slice(0, 10);
      const link = document.createElement("a");
      link.download = `Dashboard_Executive_Overview_LineRIA_${today}.jpg`;
      link.href = canvas.toDataURL("image/jpeg", 0.95);
      link.click();

      showToast({
        type: "success",
        title: "Unduh Berhasil",
        message: "Berhasil mengunduh dashboard sebagai gambar JPG!",
      });
    } catch (err: any) {
      console.error("Gagal mengunduh dashboard:", err);
      showToast({
        type: "error",
        title: "Gagal Mengunduh",
        message: "Gagal membuat gambar dashboard: " + (err?.message || "Unknown error"),
      });
    } finally {
      setIsCapturingOverview(false);
    }
  };

  const toggleTheme = () => {
    const isDark = document.documentElement.dataset.theme === "dark";
    document.documentElement.dataset.theme = isDark ? "light" : "dark";
  };

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  };

  const handleSwitchTab = (tabId: "overview" | "matrix" | "lampiran") => {
    setActiveTab(tabId);
    if (typeof window !== "undefined") {
      localStorage.setItem("cip_cop_active_tab", tabId);
      window.location.hash = tabId;
    }
    if (tabId === "overview") window.scrollTo({ top: 0, behavior: "smooth" });
    else if (tabId === "matrix") {
      setTimeout(() => document.getElementById("sectionMatrixTable")?.scrollIntoView({ behavior: "smooth" }), 50);
    } else if (tabId === "lampiran") {
      setTimeout(() => document.getElementById("sectionMasterLampiran")?.scrollIntoView({ behavior: "smooth" }), 50);
    }
  };

  // ── Tambah Record dari Form InputModal ──
  const handleAddRecord = async (record: SanitasiRecord) => {
    try {
      const res = await fetch("/api/sanitasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tanggal: record.tanggal,
          shift: record.shift,
          product: record.product,
          stationId: record.stationKey,
          batchId: record.batchId,
          periodic: record.periodic,
          beforeManual: record.beforeManual,
          beforeManualTeks: record.beforeManualTeks,
          resultTpc: record.resultTpc,
          nilaiAsli: record.nilaiAsli,
          pic: record.pic,
          spv: record.spv,
        }),
      });

      if (res.status === 401) {
        setIsLoginModalOpen(true);
        showToast({
          type: "warning",
          title: "Sesi Admin Dibutuhkan",
          message: "Silakan login sebagai admin untuk menambahkan data sanitasi.",
        });
        return;
      }

      const json = await res.json();
      if (json.success && json.data) {
        const created: SanitasiRecord = {
          ...record,
          no: json.data.id,
          status: json.data.status,
          statusTpc: json.data.status,
        };
        const updated = [created, ...sanitasiDataset];
        saveDataset(updated);
        showToast({
          type: "success",
          title: "Laporan Sanitasi Berhasil Ditambahkan!",
          message: `Station: ${record.stationName || record.stationKey}\nStatus: ${json.data.status} • TPC: ${record.resultTpc !== null ? record.resultTpc : record.nilaiAsli} ${record.category === "CIP" ? "CFU/mL" : "CFU/swab"}`,
        });
      } else {
        showToast({
          type: "error",
          title: "Gagal Menyimpan Data",
          message: json.message || "Gagal menyimpan record ke database.",
        });
      }
    } catch (err: any) {
      console.error("Gagal simpan record:", err);
      showToast({
        type: "error",
        title: "Error Koneksi",
        message: err.message,
      });
    }
  };

  // ── Edit Record (PATCH /api/sanitasi/[id]) ──
  const handleEditRecord = async (id: number, patch: any) => {
    const res = await fetch(`/api/sanitasi/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });

    if (res.status === 401) {
      setIsLoginModalOpen(true);
      showToast({
        type: "warning",
        title: "Sesi Berakhir",
        message: "Sesi admin berakhir. Silakan login kembali.",
      });
      throw new Error("Sesi admin berakhir");
    }

    const json = await res.json();
    if (!json.success) throw new Error(json.message);

    setSanitasiDataset((prev) =>
      prev.map((r) =>
        (r as any).id === id || r.no === id
          ? {
              ...r,
              product: json.data.product ?? r.product,
              batchId: json.data.batchId !== undefined ? json.data.batchId : r.batchId,
              periodic: json.data.periodic ?? r.periodic,
              beforeManual: json.data.beforeManual !== undefined ? json.data.beforeManual : r.beforeManual,
              resultTpc: json.data.resultTpc !== undefined ? json.data.resultTpc : r.resultTpc,
              nilaiAsli: json.data.nilaiAsli !== undefined ? json.data.nilaiAsli : r.nilaiAsli,
              status: json.data.status ?? r.status,
              statusTpc: json.data.status ?? r.statusTpc,
              pic: json.data.pic ?? r.pic,
              spv: json.data.spv ?? r.spv,
            }
          : r
      )
    );

    showToast({
      type: "success",
      title: "Data Berhasil Diperbarui",
      message: `Record #${id} berhasil diupdate ke database.`,
    });
  };

  // ── Hapus Record (DELETE /api/sanitasi/[id]) ──
  const handleDeleteRecord = async (id: number) => {
    const targetItem = sanitasiDataset.find((r) => (r as any).id === id || r.no === id);
    const stationLabel = targetItem
      ? (STATION_MASTER[targetItem.stationKey]?.name || targetItem.stationName || targetItem.stationKey)
      : `#${id}`;
    const tglLabel = targetItem?.tanggal ? ` (${targetItem.tanggal})` : "";

    const res = await fetch(`/api/sanitasi/${id}`, {
      method: "DELETE",
    });

    if (res.status === 401) {
      setIsLoginModalOpen(true);
      showToast({
        type: "warning",
        title: "Sesi Berakhir",
        message: "Sesi admin berakhir. Silakan login kembali.",
      });
      throw new Error("Sesi admin berakhir");
    }

    const json = await res.json();
    if (!json.success) throw new Error(json.message);

    setSanitasiDataset((prev) => prev.filter((r) => (r as any).id !== id && r.no !== id));

    showToast({
      type: "delete",
      title: "Data Sanitasi Berhasil Dihapus",
      message: `Record ${stationLabel}${tglLabel} telah berhasil dihapus dari sistem.`,
    });
  };

  // ── Hapus Banyak Record Sekaligus (POST /api/sanitasi/bulk-delete) ──
  const handleBulkDeleteRecords = async (ids: number[]) => {
    const res = await fetch("/api/sanitasi/bulk-delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });

    if (res.status === 401) {
      setIsLoginModalOpen(true);
      showToast({
        type: "warning",
        title: "Sesi Berakhir",
        message: "Sesi admin berakhir. Silakan login kembali.",
      });
      throw new Error("Sesi admin berakhir");
    }

    const json = await res.json();
    if (!json.success) throw new Error(json.message);

    const idSet = new Set(ids);
    setSanitasiDataset((prev) =>
      prev.filter((r) => !idSet.has(Number((r as any).id || r.no)))
    );

    showToast({
      type: "delete",
      title: "Hapus Massal Berhasil",
      message: `${ids.length} record data sanitasi berhasil dihapus dari sistem.`,
    });
  };

  // ── Hapus SEMUA Record (POST /api/sanitasi/delete-all) ──
  const handleDeleteAllRecords = async () => {
    const res = await fetch("/api/sanitasi/delete-all", { method: "POST" });
    if (res.status === 401) {
      setIsLoginModalOpen(true);
      showToast({ type: "warning", title: "Sesi Berakhir", message: "Silakan login kembali." });
      return;
    }
    const json = await res.json();
    if (!json.success) {
      showToast({ type: "error", title: "Gagal Hapus", message: json.message });
      return;
    }
    setSanitasiDataset([]);
    showToast({
      type: "delete",
      title: "Semua Data Sanitasi Dihapus",
      message: `${json.deleted || 0} record sanitasi telah berhasil dihapus.`,
    });
  };

  return (
    <>
      {/* 1. TOP NAVBAR */}
      <Navbar
        isMounted={isMounted}
        liveClockDisplay={liveClockDisplay}
        dbStatus={dbStatus}
        isAdmin={isAdmin}
        adminName={adminUser?.namaTampil}
        onOpenLoginModal={() => setIsLoginModalOpen(true)}
        onLogout={handleLogout}
        onExcelImport={handleExcelFileUpload}
        onDownloadTemplate={downloadExcelTemplate}
        onExportExcel={exportTableToExcel}
        onOpenInputModal={() => setIsModalOpen(true)}
        onToggleTheme={toggleTheme}
        onToggleFullScreen={toggleFullScreen}
      />

      {/* SECONDARY TAB RIBBON */}
      <Subnav
        activeTab={activeTab}
        onSwitchTab={handleSwitchTab}
        onDownloadOverview={handleDownloadOverview}
        isDownloadingOverview={isCapturingOverview}
      />

      {/* MAIN WORKSPACE CANVAS */}
      <div className="pbi-workspace">
        {/* Input file tersembunyi untuk tombol Import di SlicerRibbon */}
        <input
          type="file"
          ref={ribbonFileInputRef}
          accept=".xlsx, .xls, .csv"
          style={{ display: "none" }}
          onChange={handleExcelFileUpload}
        />

        {/* EXECUTIVE OVERVIEW CAPTURE CONTAINER (TANPA MATRIKS) */}
        <div
          id="executiveOverviewCaptureArea"
          style={{
            display: activeTab === "lampiran" ? "none" : "flex",
            flexDirection: "column",
            gap: "8px",
            width: "100%",
            backgroundColor: "var(--bg-canvas)",
            borderRadius: "6px",
          }}
        >
        {/* SLICER FILTER UTAMA */}
        <SlicerRibbon
          year={slicerYear}
          onYearChange={handleYearChange}
          month={slicerMonth}
          onMonthChange={handleMonthChange}
          week={slicerWeek}
          weekOptions={weekOptions}
          onWeekChange={handleWeekChange}
          date={slicerDate}
          dateOptions={dateOptions}
          onDateChange={handleDateChange}
          periodic={globalPeriodic}
          onSetPeriodic={setGlobalPeriodic}
          category={slicerCategory}
          onCategoryChange={setSlicerCategory}
          line={slicerLine}
          onLineChange={(l) => { setSlicerLine(l); setSlicerProduct([]); }}
          product={slicerProduct}
          productOptions={productOptions}
          onProductChange={setSlicerProduct}
          shift={slicerShift}
          onShiftChange={setSlicerShift}
          status={slicerStatus}
          onStatusChange={setSlicerStatus}
          onResetFilters={handleResetFilters}
          countBadgeText={`${filteredDataset.length} data`}
        />

        {/* EXECUTIVE KPI ROW */}
        <div
          style={{
            display: activeTab === "lampiran" ? "none" : "contents",
          }}
        >
          <KpiRow
            totalStations={Object.keys(STATION_MASTER).filter(k => slicerLine === "all" || STATION_MASTER[k].line === slicerLine).length}
            activityCount={filteredDataset.length}
            avgTpc={kpiSummary.avgTpc}
            numericTpcCount={kpiSummary.numericTpcCount}
            selectedLine={slicerLine}
          />
        </div>

        {/* MIDDLE ROW VISUALS & TRENDS */}
        <div
          style={{
            display: activeTab === "overview" ? "contents" : "none",
          }}
        >
          <TrendChartSection
            comboCanvasRef={comboCanvasRef}
            tpcCanvasRef={tpcCanvasRef}
            selectedChartStations={selectedChartStations}
            onMachineFilterChange={setSelectedChartStations}
            showGranularitySelector={
              slicerMonth.length > 1 && slicerWeek.length === 0 && slicerDate === "all"
            }
            selectedGranularity={multiMonthGranularity}
            onGranularityChange={setMultiMonthGranularity}
            chartScopeNote={chartScopeNote}
            insightContent={insightContent}
            selectedLine={slicerLine}
            onDownloadCombo={() => {
              const url = comboChartInstance.current?.toBase64Image("image/png", 1.0);
              if (!url) return;
              const a = document.createElement("a");
              a.href = url;
              a.download = `Tren_Kepatuhan_${new Date().toISOString().slice(0, 10)}.png`;
              a.click();
            }}
            onDownloadTpc={() => {
              const url = tpcChartInstance.current?.toBase64Image("image/png", 1.0);
              if (!url) return;
              const a = document.createElement("a");
              a.href = url;
              a.download = `TPC_Aktual_${new Date().toISOString().slice(0, 10)}.png`;
              a.click();
            }}
          />

          <OverviewVisualRow
            pieCanvasRef={pieCanvasRef}
            inSpecCount={inSpecCount}
            outSpecCount={outSpecCount}
            inSpecPct={inSpecPct}
            outSpecPct={outSpecPct}
            stationData={stationScheduleStatuses as any}
            allFilteredData={filteredDataset}
          />

          {/* DUA KARTU BERSEBELAHAN: RANTAI BATCH & RINCIAN HARIAN */}
          <div className="batch-daily-grid">
            {/* KARTU 1: RANTAI BATCH (BEFORE → AFTER) */}
            <RantaiBatchSection
              dataset={filteredDataset}
              onSelectDate={(tgl) => {
                setTargetOpenDate(tgl);
                setSlicerDate(tgl);
              }}
            />

            {/* KARTU 2: RINCIAN HARIAN PER STATION (Drill-down: Week -> Hari -> Catatan) */}
            <RincianHarianSection
              currentWeek={slicerWeek.length === 1 ? slicerWeek[0] : "all"}
              currentDate={slicerDate}
              dataset={filteredDataset}
              targetOpenDate={targetOpenDate}
            />
          </div>
        </div>
        </div>

        {/* MATRIKS KONTROL SANITASI 18 ALAT Line Alpha */}
        <div
          style={{
            display:
              activeTab === "overview" || activeTab === "matrix"
                ? "contents"
                : "none",
          }}
        >
          <MatrixTableSection
            searchQuery={tblSearch}
            onSearchChange={setTblSearch}
            onResetSearch={() => {
              setTblSearch("");
            }}
            recordCountText={`${matrixFilteredRecords.length} dari ${sanitasiDataset.length} data`}
            filteredRecords={matrixFilteredRecords}
            isAdmin={isAdmin}
            onEditRecord={handleEditRecord}
            onDeleteRecord={handleDeleteRecord}
            onBulkDeleteRecords={handleBulkDeleteRecords}
            onOpenInputModal={() => setIsModalOpen(true)}
            onDeleteAllRecords={handleDeleteAllRecords}
          />
        </div>

        {/* MASTER LAMPIRAN */}
        <div
          style={{
            display:
              activeTab === "overview" || activeTab === "lampiran"
                ? "contents"
                : "none",
          }}
        >
          <MasterLampiran forceOpen={activeTab === "lampiran"} />
        </div>
      </div>

      {/* INPUT MODAL FORM */}
      <InputModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmitRecord={handleAddRecord}
      />

      {/* TOAST NOTIFICATION CONTAINER (CIP/COP DESIGN SYSTEM) */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* IMPORT CONFIRMATION MODAL (CIP/COP DESIGN SYSTEM) */}
      <ImportConfirmModal
        isOpen={importModalData.isOpen}
        onClose={() => setImportModalData({ isOpen: false, preview: null, loading: false })}
        onConfirm={handleConfirmImport}
        loading={importModalData.loading}
        preview={importModalData.preview}
      />

      {/* LOGIN ADMIN MODAL (Poin 17, 20) */}
      <LoginAdminModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={(user) => {
          setIsAdmin(true);
          setAdminUser(user);
          try { localStorage.setItem("cip_cop_admin_user", JSON.stringify(user)); } catch {}
          showToast({
            type: "success",
            title: "Login Admin Berhasil",
            message: `Selamat datang, ${user.namaTampil}. Mode Edit telah aktif.`,
          });
        }}
      />
    </>
  );
}
