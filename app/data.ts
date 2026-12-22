// Data dan Registry Master Line Alpha
// Diekstrak persis dari dashboard-cip-cop.html (baris 3284-4113)
import { getOperationalWeek } from "@/lib/operational-calendar";

export interface StationInfo {
  name: string;
  desc: string;
  cat: string;
  line: string;
  isContact: boolean;
  defaultPeriod: string;
  daysInterval: number | null;
}

export interface SanitasiRecord {
  no: number;
  tanggal: string;
  shift: number;
  product: string;
  stationKey: string;
  stationName?: string;
  periodic: string;
  batchId: string | null;
  stdTpc: number;
  resultTpc: number | null;
  status: string;
  statusTpc?: string;
  pic: string;
  spv: string;
  category?: string;
  line?: string;
  isContact?: boolean;
  jadwalCleaning?: string | null;
  dueDate?: string | null;
  tanggalPelaksanaan?: string;
  waktuMulai?: string | null;
  waktuSelesai?: string | null;
  durasiAktual?: number | null;
  daysLeft?: number | null;
  statusJadwal?: string;
  nilaiAsli?: string | null;
  weekPabrik?: number | null;
  sumber?: string;
  beforeManual?: number | null;
  beforeManualTeks?: string | null;
  beforeEffective?: string | null;
  isBeforeOverridden?: boolean;
  statusFg?: string | null;
}

export const STATION_MASTER: Record<string, StationInfo> = {
  // ── Line Alpha – CIP (8 Station) ──
  AT623: { name: "Tanki-01", desc: "Tangki Ageing Normal", cat: "CIP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  AT624: { name: "Tanki-02", desc: "Tangki Ageing Normal", cat: "CIP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  AT625: { name: "Tanki-03", desc: "Tangki Ageing", cat: "CIP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  AT626: { name: "Tanki-04", desc: "Tangki Ageing", cat: "CIP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  AT504: { name: "Tanki-05", desc: "Tangki Ageing", cat: "CIP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  Line531: { name: "Pipe-01", desc: "Jalur Normal Water Ice", cat: "CIP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  Line532: { name: "Pipe-02", desc: "Jalur Normal Milk Ice", cat: "CIP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  Line518: { name: "Pipe-03", desc: "Jalur Tangki Kecil", cat: "CIP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  // ── Line Alpha – COP (9 Station) ──
  Filler: { name: "Mesin-01", desc: "Filler Unit (09 / BUF)", cat: "COP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  Mould: { name: "Mesin-02", desc: "Mould Line (Cuci Cetakan)", cat: "COP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  TangkiChocolate: { name: "Mesin-03", desc: "Choco Tank Milk Ice", cat: "COP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  BakingChocolate: { name: "Mesin-04", desc: "Baking Choc System", cat: "COP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  DepositorProduct: { name: "Mesin-05", desc: "Depositor & Jalur HSW", cat: "COP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  StickInserter: { name: "Mesin-06", desc: "Penyelip Stik Otomatis", cat: "COP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  OutputFreezer: { name: "Mesin-07", desc: "Tunnel Output Beku", cat: "COP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  FinalExtractor: { name: "Mesin-08", desc: "Bar Extractor Produk", cat: "COP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  FruitFeeder: { name: "Mesin-09", desc: "Pengumpan Buah / Flakes", cat: "COP", line: "Line Alpha", isContact: true, defaultPeriod: "Batch", daysInterval: null },
  // ── Line Beta – COP (3 Station) ──
  PC_FillerPC: {
    name: "Mesin-10",
    desc: "Filler Line Beta",
    cat: "COP",
    line: "Line Beta",
    isContact: true,
    defaultPeriod: "Batch",
    daysInterval: null,
  },
  PC_FruitFeeder: {
    name: "Mesin-11",
    desc: "Fruit Feeder Line Beta",
    cat: "COP",
    line: "Line Beta",
    isContact: true,
    defaultPeriod: "Batch",
    daysInterval: null,
  },
  PC_ByPassValve: {
    name: "Mesin-12",
    desc: "By Pass Valve Line Beta",
    cat: "COP",
    line: "Line Beta",
    isContact: true,
    defaultPeriod: "Batch",
    daysInterval: null,
  },
  // ── Line Gamma – COP (4 Station) ──
  FL_FillerFlex: {
    name: "Mesin-13",
    desc: "Filler Line Gamma",
    cat: "COP",
    line: "Line Gamma",
    isContact: true,
    defaultPeriod: "Batch",
    daysInterval: null,
  },
  FL_ChocoTank: {
    name: "Mesin-14",
    desc: "Choco Tank Line Gamma",
    cat: "COP",
    line: "Line Gamma",
    isContact: true,
    defaultPeriod: "Batch",
    daysInterval: null,
  },
  FL_ChocoBowlSpray: {
    name: "Mesin-15",
    desc: "Choco Bowl Spray Line Gamma",
    cat: "COP",
    line: "Line Gamma",
    isContact: true,
    defaultPeriod: "Batch",
    daysInterval: null,
  },
  FL_ChocoToppingDryTop: {
    name: "Mesin-16",
    desc: "Choco Topping & Dry Topping Line Gamma",
    cat: "COP",
    line: "Line Gamma",
    isContact: true,
    defaultPeriod: "Batch",
    daysInterval: null,
  },
};

export const DB_KEY = "ria_sanitasi_matriks_v9";

export function getFactoryWeek(d: Date | string | null | undefined): number {
  return getOperationalWeek(d) ?? 1;
}

export function generateInitialDataset(): SanitasiRecord[] {
  const list = [
    // ══════════════════════════════════════════════════════════
    // WEEK 36 (07 Sep – 13 Sep 2026) — 14 Aktivitas Sanitasi
    // ══════════════════════════════════════════════════════════
    // CIP – Month: AT623 & AT624 dijadwalkan bulanan, dikerjakan pasca batch awal Sept
    {
      no: 1,
      tanggal: "2026-09-08",
      shift: 1,
      product: "Choc Rock Bar (Vanilla Nuts)",
      stationKey: "AT623",
      periodic: "Month",
      batchId: "B36-CRB-01",
      stdTpc: 200,
      resultTpc: 12,
      pic: "Budi Santoso",
      spv: "Hendra Wijaya",
      dueDate: "2026-10-08",
    },
    {
      no: 2,
      tanggal: "2026-09-08",
      shift: 2,
      product: "Choc Rock Bar (Chocolatenuts)",
      stationKey: "AT624",
      periodic: "Month",
      batchId: "B36-CRB-02",
      stdTpc: 200,
      resultTpc: 28,
      pic: "Rini Wulandari",
      spv: "Dewi Kartika",
      dueDate: "2026-10-08",
    },
    // CIP – Batch: Line531/532/518 dikerjakan setelah batch selesai (dueDate null)
    {
      no: 3,
      tanggal: "2026-09-09",
      shift: 1,
      product: "Kul Kul Fruity (Grape)",
      stationKey: "Line531",
      periodic: "Batch",
      batchId: "B36-KKF-01",
      stdTpc: 200,
      resultTpc: 10,
      pic: "Ahmad Fauzi",
      spv: "Hendra Wijaya",
      dueDate: null,
    },
    {
      no: 4,
      tanggal: "2026-09-10",
      shift: 3,
      product: "Choc Rock Bar (Red Velvet)",
      stationKey: "Line532",
      periodic: "Batch",
      batchId: "B36-CRB-03",
      stdTpc: 200,
      resultTpc: 15,
      pic: "Siti Nurhaliza",
      spv: "Dewi Kartika",
      dueDate: null,
    },
    {
      no: 5,
      tanggal: "2026-09-11",
      shift: 2,
      product: "Kul Kul Igloo (Vanilla Choco)",
      stationKey: "Line518",
      periodic: "Batch",
      batchId: "B36-KKI-01",
      stdTpc: 200,
      resultTpc: 8,
      pic: "Budi Santoso",
      spv: "Bambang Supriyadi",
      dueDate: null,
    },
    // COP – Week: BakingChocolate & TangkiChocolate mingguan (pasca batch)
    {
      no: 6,
      tanggal: "2026-09-07",
      shift: 1,
      product: "Choc Rock Bar (Chocomint)",
      stationKey: "BakingChocolate",
      periodic: "Week",
      batchId: "B36-CRB-04",
      stdTpc: 200,
      resultTpc: 18,
      pic: "Ahmad Fauzi",
      spv: "Hendra Wijaya",
      dueDate: "2026-09-14",
    },
    {
      no: 7,
      tanggal: "2026-09-07",
      shift: 2,
      product: "Choc Rock Bar (Goguma Mochi)",
      stationKey: "TangkiChocolate",
      periodic: "Week",
      batchId: "B36-CRB-05",
      stdTpc: 200,
      resultTpc: 32,
      pic: "Rini Wulandari",
      spv: "Dewi Kartika",
      dueDate: "2026-09-14",
    },
    // COP – Batch: DepositorProduct & Filler setelah batch (dueDate null)
    {
      no: 8,
      tanggal: "2026-09-11",
      shift: 2,
      product: "Kul Kul Fruity (Stroberi)",
      stationKey: "DepositorProduct",
      periodic: "Batch",
      batchId: "B36-KKF-02",
      stdTpc: 200,
      resultTpc: 230,
      pic: "Siti Nurhaliza",
      spv: "Hendra Wijaya",
      dueDate: null,
    }, // Out Spec
    {
      no: 9,
      tanggal: "2026-09-11",
      shift: 1,
      product: "Kul Kul Igloo (Chocolate)",
      stationKey: "Mesin-01",
      periodic: "Batch",
      batchId: "B36-KKI-02",
      stdTpc: 200,
      resultTpc: 5,
      pic: "Budi Santoso",
      spv: "Hendra Wijaya",
      dueDate: null,
    },
    // COP – Week: Mould, StickInserter, OutputFreezer, FruitFeeder mingguan (pasca batch)
    {
      no: 10,
      tanggal: "2026-09-12",
      shift: 3,
      product: "Kul Kul Igloo (Chocolate)",
      stationKey: "Mesin-02",
      periodic: "Week",
      batchId: "B36-KKI-03",
      stdTpc: 200,
      resultTpc: 25,
      pic: "Ahmad Fauzi",
      spv: "Bambang Supriyadi",
      dueDate: "2026-09-19",
    },
    {
      no: 11,
      tanggal: "2026-09-10",
      shift: 1,
      product: "Kul Kul Fruity (Mangga)",
      stationKey: "StickInserter",
      periodic: "Week",
      batchId: "B36-KKF-03",
      stdTpc: 200,
      resultTpc: 14,
      pic: "Rini Wulandari",
      spv: "Dewi Kartika",
      dueDate: "2026-09-17",
    },
    {
      no: 12,
      tanggal: "2026-09-12",
      shift: 2,
      product: "Choc Rock Bar (Dalgona Coffee)",
      stationKey: "OutputFreezer",
      periodic: "Week",
      batchId: "B36-CRB-06",
      stdTpc: 200,
      resultTpc: 42,
      pic: "Budi Santoso",
      spv: "Hendra Wijaya",
      dueDate: "2026-09-19",
    },
    // COP – Batch: FinalExtractor setelah batch (dueDate null)
    {
      no: 13,
      tanggal: "2026-09-10",
      shift: 1,
      product: "Kul Kul Fruity (Jeruk)",
      stationKey: "FinalExtractor",
      periodic: "Batch",
      batchId: "B36-KKF-04",
      stdTpc: 200,
      resultTpc: 18,
      pic: "Ahmad Fauzi",
      spv: "Hendra Wijaya",
      dueDate: null,
    },
    // COP – Week: FruitFeeder mingguan (pasca batch)
    {
      no: 14,
      tanggal: "2026-09-08",
      shift: 3,
      product: "Kul Kul Fruity (Apple)",
      stationKey: "FruitFeeder",
      periodic: "Week",
      batchId: "B36-KKF-05",
      stdTpc: 200,
      resultTpc: 12,
      pic: "Siti Nurhaliza",
      spv: "Dewi Kartika",
      dueDate: "2026-09-15",
    },

    // ══════════════════════════════════════════════════════════
    // WEEK 38 (21 Sep – 27 Sep 2026) — 14 Aktivitas Sanitasi
    // ══════════════════════════════════════════════════════════
    {
      no: 15,
      tanggal: "2026-09-22",
      shift: 1,
      product: "Choc Rock Bar (Vanilla Nuts)",
      stationKey: "AT623",
      periodic: "Month",
      batchId: "B38-CRB-01",
      stdTpc: 200,
      resultTpc: 20,
      pic: "Budi Santoso",
      spv: "Hendra Wijaya",
      dueDate: "2026-10-08",
    },
    {
      no: 16,
      tanggal: "2026-09-22",
      shift: 2,
      product: "Choc Rock Bar (Chocolatenuts)",
      stationKey: "AT624",
      periodic: "Month",
      batchId: "B38-CRB-02",
      stdTpc: 200,
      resultTpc: 35,
      pic: "Rini Wulandari",
      spv: "Dewi Kartika",
      dueDate: "2026-10-08",
    },
    {
      no: 17,
      tanggal: "2026-09-23",
      shift: 1,
      product: "Kul Kul Fruity (Grape)",
      stationKey: "Line531",
      periodic: "Batch",
      batchId: "B38-KKF-01",
      stdTpc: 200,
      resultTpc: 18,
      pic: "Ahmad Fauzi",
      spv: "Hendra Wijaya",
      dueDate: null,
    },
    {
      no: 18,
      tanggal: "2026-09-23",
      shift: 3,
      product: "Choc Rock Bar (Red Velvet)",
      stationKey: "Line532",
      periodic: "Batch",
      batchId: "B38-CRB-03",
      stdTpc: 200,
      resultTpc: 25,
      pic: "Siti Nurhaliza",
      spv: "Dewi Kartika",
      dueDate: null,
    },
    {
      no: 19,
      tanggal: "2026-09-24",
      shift: 2,
      product: "Kul Kul Igloo (Vanilla Choco)",
      stationKey: "Line518",
      periodic: "Batch",
      batchId: "B38-KKI-01",
      stdTpc: 200,
      resultTpc: 12,
      pic: "Budi Santoso",
      spv: "Bambang Supriyadi",
      dueDate: null,
    },
    {
      no: 20,
      tanggal: "2026-09-21",
      shift: 1,
      product: "Choc Rock Bar (Chocomint)",
      stationKey: "BakingChocolate",
      periodic: "Week",
      batchId: "B38-CRB-04",
      stdTpc: 200,
      resultTpc: 22,
      pic: "Ahmad Fauzi",
      spv: "Hendra Wijaya",
      dueDate: "2026-09-28",
    },
    {
      no: 21,
      tanggal: "2026-09-21",
      shift: 2,
      product: "Choc Rock Bar (Goguma Mochi)",
      stationKey: "TangkiChocolate",
      periodic: "Week",
      batchId: "B38-CRB-05",
      stdTpc: 200,
      resultTpc: 225,
      pic: "Rini Wulandari",
      spv: "Dewi Kartika",
      dueDate: "2026-09-28",
    }, // Out Spec
    {
      no: 22,
      tanggal: "2026-09-25",
      shift: 1,
      product: "Kul Kul Fruity (Lemon)",
      stationKey: "DepositorProduct",
      periodic: "Batch",
      batchId: "B38-KKF-02",
      stdTpc: 200,
      resultTpc: 40,
      pic: "Siti Nurhaliza",
      spv: "Hendra Wijaya",
      dueDate: null,
    },
    {
      no: 23,
      tanggal: "2026-09-25",
      shift: 2,
      product: "Kul Kul Igloo (Mint Choc)",
      stationKey: "Mesin-01",
      periodic: "Batch",
      batchId: "B38-KKI-02",
      stdTpc: 200,
      resultTpc: 0,
      pic: "Budi Santoso",
      spv: "Hendra Wijaya",
      dueDate: null,
    },
    {
      no: 24,
      tanggal: "2026-09-26",
      shift: 3,
      product: "Kul Kul Igloo (Chocolate)",
      stationKey: "Mesin-02",
      periodic: "Week",
      batchId: "B38-KKI-03",
      stdTpc: 200,
      resultTpc: 30,
      pic: "Ahmad Fauzi",
      spv: "Bambang Supriyadi",
      dueDate: "2026-10-03",
    },
    {
      no: 25,
      tanggal: "2026-09-24",
      shift: 1,
      product: "Kul Kul Fruity (Mangga)",
      stationKey: "StickInserter",
      periodic: "Week",
      batchId: "B38-KKF-03",
      stdTpc: 200,
      resultTpc: 16,
      pic: "Rini Wulandari",
      spv: "Dewi Kartika",
      dueDate: "2026-10-01",
    },
    {
      no: 26,
      tanggal: "2026-09-26",
      shift: 2,
      product: "Choc Rock Bar (Dalgona Coffee)",
      stationKey: "OutputFreezer",
      periodic: "Week",
      batchId: "B38-CRB-06",
      stdTpc: 200,
      resultTpc: 48,
      pic: "Budi Santoso",
      spv: "Hendra Wijaya",
      dueDate: "2026-10-03",
    },
    {
      no: 27,
      tanggal: "2026-09-23",
      shift: 1,
      product: "Kul Kul Fruity (Jeruk)",
      stationKey: "FinalExtractor",
      periodic: "Batch",
      batchId: "B38-KKF-04",
      stdTpc: 200,
      resultTpc: 15,
      pic: "Ahmad Fauzi",
      spv: "Hendra Wijaya",
      dueDate: null,
    },
    {
      no: 28,
      tanggal: "2026-09-22",
      shift: 3,
      product: "Kul Kul Fruity (Melon)",
      stationKey: "FruitFeeder",
      periodic: "Week",
      batchId: "B38-KKF-05",
      stdTpc: 200,
      resultTpc: 22,
      pic: "Siti Nurhaliza",
      spv: "Dewi Kartika",
      dueDate: "2026-09-29",
    },

    // ══════════════════════════════════════════════════════════
    // WEEK 39 (28 Sep – 04 Okt 2026) — MINGGU AKTIF (Today: 01 Okt 2026)
    // ══════════════════════════════════════════════════════════
    // Aktivitas yang sudah selesai sebelum today (28–30 Sep & 01 Okt):
    {
      no: 29,
      tanggal: "2026-10-01",
      shift: 1,
      product: "Choc Rock Bar (Vanilla Nuts)",
      stationKey: "AT623",
      periodic: "Month",
      batchId: "B39-CRB-01",
      stdTpc: 200,
      resultTpc: 18,
      pic: "Budi Santoso",
      spv: "Hendra Wijaya",
      dueDate: "2026-10-31",
    },
    // AT624 – Month cleaning terlambat: jadwal 28 Sep, aktual belum ada cleaning W39; rekaman W38 jadi acuan
    // (catatan: dueDate "2026-09-30" sudah lewat → akan muncul sebagai Overdue di W39)
    {
      no: 30,
      tanggal: "2026-09-30",
      shift: 2,
      product: "Choc Rock Bar (Chocolatenuts)",
      stationKey: "AT624",
      periodic: "Month",
      batchId: "B39-CRB-02",
      stdTpc: 200,
      resultTpc: 240,
      pic: "Rini Wulandari",
      spv: "Dewi Kartika",
      dueDate: "2026-09-30",
    }, // Out Spec – dueDate sudah lewat
    // Batch stations – aktivitas tercatat setelah batch selesai
    {
      no: 31,
      tanggal: "2026-10-01",
      shift: 1,
      product: "Kul Kul Fruity (Grape)",
      stationKey: "Line531",
      periodic: "Batch",
      batchId: "B39-KKF-01",
      stdTpc: 200,
      resultTpc: 15,
      pic: "Ahmad Fauzi",
      spv: "Hendra Wijaya",
      dueDate: null,
    },
    {
      no: 32,
      tanggal: "2026-10-01",
      shift: 1,
      product: "Choc Rock Bar (Red Velvet)",
      stationKey: "Line532",
      periodic: "Batch",
      batchId: "B39-CRB-03",
      stdTpc: 200,
      resultTpc: 22,
      pic: "Siti Nurhaliza",
      spv: "Dewi Kartika",
      dueDate: null,
    },
    {
      no: 33,
      tanggal: "2026-09-30",
      shift: 2,
      product: "Kul Kul Igloo (Vanilla Choco)",
      stationKey: "Line518",
      periodic: "Batch",
      batchId: "B39-KKI-01",
      stdTpc: 200,
      resultTpc: 10,
      pic: "Budi Santoso",
      spv: "Bambang Supriyadi",
      dueDate: null,
    },
    // Week stations – terjadwal dalam Week 39 (pasca batch)
    {
      no: 34,
      tanggal: "2026-09-28",
      shift: 1,
      product: "Choc Rock Bar (Chocomint)",
      stationKey: "BakingChocolate",
      periodic: "Week",
      batchId: "B39-CRB-04",
      stdTpc: 200,
      resultTpc: 25,
      pic: "Ahmad Fauzi",
      spv: "Hendra Wijaya",
      dueDate: "2026-10-05",
    },
    {
      no: 35,
      tanggal: "2026-09-29",
      shift: 2,
      product: "Choc Rock Bar (Goguma Mochi)",
      stationKey: "TangkiChocolate",
      periodic: "Week",
      batchId: "B39-CRB-05",
      stdTpc: 200,
      resultTpc: 45,
      pic: "Rini Wulandari",
      spv: "Dewi Kartika",
      dueDate: "2026-10-04",
    },
    // DepositorProduct Batch – batch selesai 01 Okt, shift 1
    {
      no: 36,
      tanggal: "2026-10-01",
      shift: 1,
      product: "Kul Kul Fruity (Stroberi)",
      stationKey: "DepositorProduct",
      periodic: "Batch",
      batchId: "B39-KKF-02",
      stdTpc: 200,
      resultTpc: 120,
      pic: "Siti Nurhaliza",
      spv: "Hendra Wijaya",
      dueDate: null,
    },
    // Filler Batch – batch selesai 01 Okt
    {
      no: 37,
      tanggal: "2026-10-01",
      shift: 1,
      product: "Kul Kul Igloo (Choco Sprinklez)",
      stationKey: "Mesin-01",
      periodic: "Batch",
      batchId: "B39-KKI-02",
      stdTpc: 200,
      resultTpc: 0,
      pic: "Budi Santoso",
      spv: "Hendra Wijaya",
      dueDate: null,
    },
    // Mould Week – jadwal 28 Sep, sisa waktu s.d. 05 Okt (H-1 jatuh besok)
    {
      no: 38,
      tanggal: "2026-09-28",
      shift: 3,
      product: "Kul Kul Igloo (Chocolate)",
      stationKey: "Mesin-02",
      periodic: "Week",
      batchId: "B39-KKI-03",
      stdTpc: 200,
      resultTpc: 35,
      pic: "Ahmad Fauzi",
      spv: "Bambang Supriyadi",
      dueDate: "2026-10-05",
    },
    {
      no: 39,
      tanggal: "2026-09-29",
      shift: 2,
      product: "Kul Kul Fruity (Mangga)",
      stationKey: "StickInserter",
      periodic: "Week",
      batchId: "B39-KKF-03",
      stdTpc: 200,
      resultTpc: 12,
      pic: "Rini Wulandari",
      spv: "Dewi Kartika",
      dueDate: "2026-10-06",
    },
    // OutputFreezer Week – Out Spec, jatuh tempo 04 Okt
    {
      no: 40,
      tanggal: "2026-10-01",
      shift: 1,
      product: "Choc Rock Bar (Dalgona Coffee)",
      stationKey: "OutputFreezer",
      periodic: "Week",
      batchId: "B39-CRB-06",
      stdTpc: 200,
      resultTpc: 215,
      pic: "Budi Santoso",
      spv: "Hendra Wijaya",
      dueDate: "2026-10-04",
    }, // Out Spec
    // FinalExtractor Batch – selesai 29 Sep
    {
      no: 41,
      tanggal: "2026-09-29",
      shift: 2,
      product: "Kul Kul Fruity (Jeruk)",
      stationKey: "FinalExtractor",
      periodic: "Batch",
      batchId: "B39-KKF-04",
      stdTpc: 200,
      resultTpc: 20,
      pic: "Ahmad Fauzi",
      spv: "Hendra Wijaya",
      dueDate: null,
    },
    // FruitFeeder Week – terjadwal 29 Sep, jadwal berikutnya 06 Okt
    {
      no: 42,
      tanggal: "2026-09-29",
      shift: 1,
      product: "Kul Kul Fruity (Melon)",
      stationKey: "FruitFeeder",
      periodic: "Week",
      batchId: "B39-KKF-05",
      stdTpc: 200,
      resultTpc: 15,
      pic: "Siti Nurhaliza",
      spv: "Dewi Kartika",
      dueDate: "2026-10-06",
    },
  ];

  // ── Dummy waktu pelaksanaan per record (deterministik berdasarkan no) ──
  const startByShift: Record<number, [number, number]> = {
    1: [6, 20],
    2: [14, 25],
    3: [22, 10],
  };
  const durationByNo = [
    0, 28, 35, 22, 31, 27, 40, 33, 29, 26, 38, 32, 24, 42, 30, 27, 33, 25, 38,
    32, 29, 36, 28, 34, 26, 40, 32, 37, 29, 33, 28, 31, 35, 22, 38, 30, 27, 36,
    24, 42, 29, 33, 31, 27,
  ];

  // Tambahkan metadata dari STATION_MASTER & hitung status TPC
  return list.map((item: any): SanitasiRecord => {
    const meta = STATION_MASTER[item.stationKey];
    const statusTpc = item.resultTpc <= item.stdTpc ? "In Spec" : "Out Spec";

    // jadwalCleaning: tanggal jatuh tempo cleaning (= dueDate utk Week/Month; null utk Batch)
    const jadwalCleaning = item.dueDate || null;

    // Semua seed record sudah dilaksanakan → tanggalPelaksanaan = item.tanggal
    const tanggalPelaksanaan = item.tanggal;

    // Waktu pelaksanaan dummy berbasis shift & no
    const sh = item.shift || 1;
    const [baseH, baseM] = startByShift[sh] || [8, 0];
    const durMnt = durationByNo[item.no] || 30;
    const totalStartMin = baseH * 60 + baseM;
    const totalEndMin = (totalStartMin + durMnt) % (24 * 60);
    const fmt2 = (n: number) => String(n).padStart(2, "0");
    const waktuMulai = `${fmt2(Math.floor(totalStartMin / 60))}:${fmt2(totalStartMin % 60)}`;
    const waktuSelesai = `${fmt2(Math.floor(totalEndMin / 60))}:${fmt2(totalEndMin % 60)}`;
    const durasiAktual = durMnt;

    return {
      ...item,
      status: statusTpc,
      statusTpc,
      category: meta.cat,
      line: meta.line,
      isContact: meta.isContact,
      stationName: meta.name,
      weekPabrik: getFactoryWeek(item.tanggal),
      jadwalCleaning,
      tanggalPelaksanaan,
      waktuMulai,
      waktuSelesai,
      durasiAktual,
      // daysLeft dihitung ulang secara dinamis oleh getFilteredDataset()
      daysLeft: item.dueDate ? 0 : null,
    };
  });
}
