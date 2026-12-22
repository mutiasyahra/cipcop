/**
 * lib/db.ts — Pure Dummy / Mock Data Service Layer (Tanpa Database)
 * Cocok untuk deploy gratis di Vercel / portofolio tanpa perlu setup MySQL.
 * Menyimpan data di memori (globalThis) dengan seed dummy realistis sehingga
 * seluruh fitur CRUD (tambah, edit, hapus, import/export Excel) berjalan interaktif.
 */

import {
  MASTER_STATION_DATA,
  PERSONIL_SEED,
} from "./master-station-data";
import { NILAI_PERLU_TINJAUAN } from "./config-asumsi";
import { getOperationalWeek } from "./operational-calendar";

// ─── Tipe data utama ──────────────────────────────────────────────────────────

export type StatusSanitasi = "In Spec" | "Out Spec" | "Perlu Tinjauan";
export type Sumber = "form" | "excel" | "seed";

export interface SanitasiRow {
  id: number;
  tanggal: string;          // YYYY-MM-DD
  shift: 1 | 2 | 3;
  product: string;
  stationId: string;
  stationNama?: string;     // join dari master_station
  stationKategori?: string; // join
  stationPeriodic?: string; // join master
  stationSatuan?: string;   // join
  batchId: string | null;
  standar: number;
  resultTpc: number | null;
  nilaiAsli: string | null;
  status: StatusSanitasi;
  pic: string;
  spv: string;
  weekPabrik: number | null;
  sumber: Sumber;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  periodic: "Batch" | "Week" | "Month";
  beforeManual: number | null;
  beforeManualTeks: string | null;
  beforeEffective: string | null;
  isBeforeOverridden?: boolean;
  statusFg?: string | null;
}

export interface MasterStationRecord {
  id: string;
  nama: string;
  kategori: "CIP" | "COP";
  periodic: "Batch" | "Week" | "Month";
  kontakProduk: boolean;
  satuan: string;
  aktif: boolean;
  mulaiDipantau: string | null;
}

export interface PersonilRecord {
  id: number;
  nama: string;
  peran: "pic" | "spv" | "both";
  aktif?: boolean;
}

export interface QueryParams {
  tanggalDari?: string;
  tanggalSampai?: string;
  kategori?: string;
  status?: string;
  stationId?: string;
  periodic?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface SanitasiListResult {
  data: SanitasiRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface InsertPayload {
  tanggal: string;
  shift: number;
  product: string;
  stationId: string;
  batchId?: string | null;
  standar?: number;
  resultTpc?: number | null;
  nilaiAsli?: string | null;
  status?: StatusSanitasi;
  pic: string;
  spv: string;
  sumber?: Sumber;
  periodic?: "Batch" | "Week" | "Month";
  beforeManual?: number | null;
  beforeManualTeks?: string | null;
  statusFg?: string | null;
}

export interface BulkImportRow {
  rowNum: number;
  tanggal: string;
  shift: number;
  product: string;
  stationId: string;
  batchId?: string | null;
  standar?: number;
  resultTpc?: number | null;
  nilaiAsli?: string | null;
  status?: StatusSanitasi;
  pic: string;
  spv: string;
  periodic?: "Batch" | "Week" | "Month";
  beforeManual?: number | null;
  beforeManualTeks?: string | null;
  statusFg?: string | null;
}

export interface BulkImportResult {
  inserted: number;
  updated: number;
  skipped: number;
  failed: { row: number; reason: string }[];
}

// ─── Helper: Hitung Status & Week Pabrik ──────────────────────────────────────

export function hitungStatus(
  nilaiAsli: string | null | undefined,
  resultTpc: number | null | undefined,
  standar: number
): StatusSanitasi {
  if (nilaiAsli) {
    const normalized = nilaiAsli.trim().toUpperCase();
    if (NILAI_PERLU_TINJAUAN.some((v) => v.toUpperCase() === normalized)) {
      return "Perlu Tinjauan";
    }
  }
  if (resultTpc === null || resultTpc === undefined) return "Perlu Tinjauan";
  return resultTpc <= standar ? "In Spec" : "Out Spec";
}

export function hitungWeekPabrik(tanggal: string | Date | null | undefined): number {
  return getOperationalWeek(tanggal) ?? 1;
}

// ─── In-Memory Mock Store ─────────────────────────────────────────────────────

interface MockDbState {
  masterStations: MasterStationRecord[];
  personil: PersonilRecord[];
  sanitasiRows: SanitasiRow[];
  nextSanitasiId: number;
  nextPersonilId: number;
}

const globalForMockDb = globalThis as unknown as { __mockCipCopDbV5?: MockDbState };

function createInitialSanitasiSeed(stations: MasterStationRecord[]): SanitasiRow[] {
  const now = new Date().toISOString();
  const sampleEntries: Array<{
    tanggal: string;
    shift: 1 | 2 | 3;
    product: string;
    stationId: string;
    batchId: string;
    resultTpc: number | null;
    nilaiAsli: string | null;
    pic: string;
    spv: string;
    statusFg: string;
    standar?: number;
  }> = [
    { tanggal: "2026-10-12", shift: 1, product: "Choco Crunch", stationId: "AT623", batchId: "BATCH-001", resultTpc: 15, nilaiAsli: "15", pic: "Budi", spv: "Andi", statusFg: "Good", standar: 100 },
    { tanggal: "2026-10-12", shift: 1, product: "Choco Crunch", stationId: "AT624", batchId: "BATCH-002", resultTpc: 45, nilaiAsli: "45", pic: "Budi", spv: "Andi", statusFg: "Good", standar: 100 },
    { tanggal: "2026-10-15", shift: 2, product: "Vanilla Cup", stationId: "AT625", batchId: "BATCH-003", resultTpc: 140, nilaiAsli: "140", pic: "Siti", spv: "Andi", statusFg: "Not Good", standar: 100 },
    { tanggal: "2026-10-18", shift: 1, product: "Choco Crunch", stationId: "AT626", batchId: "BATCH-004", resultTpc: 10, nilaiAsli: "10", pic: "Budi", spv: "Rina", statusFg: "Good", standar: 100 },
    { tanggal: "2026-10-22", shift: 2, product: "Strawberry Bar", stationId: "AT504", batchId: "BATCH-005", resultTpc: 85, nilaiAsli: "85", pic: "Siti", spv: "Rina", statusFg: "Good", standar: 100 },
    { tanggal: "2026-11-04", shift: 3, product: "Vanilla Cup", stationId: "Line531", batchId: "BATCH-006", resultTpc: 90, nilaiAsli: "90", pic: "Agus", spv: "Andi", statusFg: "Good", standar: 100 },
    { tanggal: "2026-11-09", shift: 1, product: "Choco Crunch", stationId: "Line532", batchId: "BATCH-007", resultTpc: null, nilaiAsli: "TBUD", pic: "Budi", spv: "Andi", statusFg: "Good", standar: 100 },
    { tanggal: "2026-11-14", shift: 2, product: "Strawberry Bar", stationId: "Line518", batchId: "BATCH-008", resultTpc: 30, nilaiAsli: "30", pic: "Siti", spv: "Rina", statusFg: "Good", standar: 100 },
    { tanggal: "2026-11-19", shift: 1, product: "Choco Crunch", stationId: "Filler", batchId: "BATCH-009", resultTpc: 25, nilaiAsli: "25", pic: "Agus", spv: "Andi", statusFg: "Good", standar: 100 },
    { tanggal: "2026-11-24", shift: 1, product: "Vanilla Cup", stationId: "Mould", batchId: "BATCH-010", resultTpc: 75, nilaiAsli: "75", pic: "Budi", spv: "Rina", statusFg: "Good", standar: 100 },
    { tanggal: "2026-11-28", shift: 2, product: "Choco Crunch", stationId: "TangkiChocolate", batchId: "BATCH-011", resultTpc: 160, nilaiAsli: "160", pic: "Siti", spv: "Andi", statusFg: "Not Good", standar: 100 },
    { tanggal: "2026-12-03", shift: 3, product: "Strawberry Bar", stationId: "BakingChocolate", batchId: "BATCH-012", resultTpc: 55, nilaiAsli: "55", pic: "Agus", spv: "Rina", statusFg: "Good", standar: 100 },
    { tanggal: "2026-12-08", shift: 1, product: "Choco Crunch", stationId: "DepositorProduct", batchId: "BATCH-013", resultTpc: 175, nilaiAsli: "175", pic: "Budi", spv: "Andi", statusFg: "Good", standar: 200 },
    { tanggal: "2026-12-12", shift: 2, product: "Vanilla Cup", stationId: "StickInserter", batchId: "BATCH-014", resultTpc: 240, nilaiAsli: "240", pic: "Siti", spv: "Rina", statusFg: "Not Good", standar: 200 },
    { tanggal: "2026-12-17", shift: 1, product: "Choco Crunch", stationId: "AT623", batchId: "BATCH-015", resultTpc: 20, nilaiAsli: "20", pic: "Budi", spv: "Andi", statusFg: "Good", standar: 100 },
    { tanggal: "2026-12-21", shift: 2, product: "Strawberry Bar", stationId: "Filler", batchId: "BATCH-016", resultTpc: 60, nilaiAsli: "60", pic: "Agus", spv: "Rina", statusFg: "Good", standar: 100 },
  ];

  const stationMap = new Map(stations.map((s) => [s.id, s]));

  return sampleEntries.map((item, idx) => {
    const st = stationMap.get(item.stationId);
    const standar = item.standar ?? 200;
    const status = hitungStatus(item.nilaiAsli, item.resultTpc, standar);
    return {
      id: idx + 1,
      tanggal: item.tanggal,
      shift: item.shift,
      product: item.product,
      stationId: item.stationId,
      stationNama: st?.nama ?? item.stationId,
      stationKategori: st?.kategori ?? "CIP",
      stationPeriodic: st?.periodic ?? "Batch",
      stationSatuan: st?.satuan ?? "CFU/ml",
      batchId: item.batchId,
      standar,
      resultTpc: item.resultTpc,
      nilaiAsli: item.nilaiAsli,
      status,
      pic: item.pic,
      spv: item.spv,
      weekPabrik: hitungWeekPabrik(item.tanggal),
      sumber: "seed",
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      periodic: st?.periodic ?? "Batch",
      beforeManual: null,
      beforeManualTeks: null,
      beforeEffective: "-",
      isBeforeOverridden: false,
      statusFg: item.statusFg,
    };
  });
}

function getMockDb(): MockDbState {
  if (!globalForMockDb.__mockCipCopDbV5) {
    const masterStations: MasterStationRecord[] = MASTER_STATION_DATA.map((s) => ({
      id: s.id,
      nama: s.nama,
      kategori: s.kategori,
      periodic: s.periodic,
      kontakProduk: s.kontakProduk,
      satuan: s.satuan,
      aktif: s.aktif,
      mulaiDipantau: s.mulaiDipantau ?? null,
    }));

    const personil: PersonilRecord[] = PERSONIL_SEED.map((p, idx) => ({
      id: idx + 1,
      nama: p.nama,
      peran: p.peran,
      aktif: true,
    }));

    const sanitasiRows = createInitialSanitasiSeed(masterStations);

    globalForMockDb.__mockCipCopDbV5 = {
      masterStations,
      personil,
      sanitasiRows,
      nextSanitasiId: sanitasiRows.length + 1,
      nextPersonilId: personil.length + 1,
    };
  }
  return globalForMockDb.__mockCipCopDbV5;
}

function enrichRowWithStation(row: SanitasiRow, stations: MasterStationRecord[]): SanitasiRow {
  const st = stations.find((s) => s.id === row.stationId);
  return {
    ...row,
    stationNama: st?.nama ?? row.stationNama ?? row.stationId,
    stationKategori: st?.kategori ?? row.stationKategori ?? "CIP",
    stationPeriodic: st?.periodic ?? row.stationPeriodic ?? row.periodic,
    stationSatuan: st?.satuan ?? row.stationSatuan ?? "CFU/ml",
  };
}

// ─── Init Database (No-op in Pure Dummy Mode) ────────────────────────────────

export async function initDatabase(): Promise<void> {
  getMockDb();
}

// ─── QUERY: Get Sanitasi List (dengan filter + pagination) ────────────────────

function filterSanitasiRows(rows: SanitasiRow[], params: QueryParams): SanitasiRow[] {
  return rows
    .filter((r) => !r.deletedAt)
    .filter((r) => {
      if (params.tanggalDari && r.tanggal < params.tanggalDari) return false;
      if (params.tanggalSampai && r.tanggal > params.tanggalSampai) return false;
      if (params.kategori && params.kategori !== "ALL" && r.stationKategori !== params.kategori) return false;
      if (params.status && params.status !== "ALL" && r.status !== params.status) return false;
      if (params.stationId && params.stationId !== "ALL" && r.stationId !== params.stationId) return false;
      if (params.periodic && params.periodic !== "ALL" && r.periodic !== params.periodic) return false;
      if (params.search && params.search.trim()) {
        const q = params.search.trim().toLowerCase();
        const hay = `${r.product} ${r.batchId ?? ""} ${r.pic} ${r.spv} ${r.stationNama ?? ""} ${r.stationId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (b.tanggal !== a.tanggal) return b.tanggal.localeCompare(a.tanggal);
      return b.id - a.id;
    });
}

export async function getSanitasiList(params: QueryParams = {}): Promise<SanitasiListResult> {
  const db = getMockDb();
  const enriched = db.sanitasiRows.map((r) => enrichRowWithStation(r, db.masterStations));
  const filtered = filterSanitasiRows(enriched, params);

  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(2000, Math.max(1, params.limit ?? 500));
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const offset = (page - 1) * limit;
  const data = filtered.slice(offset, offset + limit);

  return { data, total, page, limit, totalPages };
}

export async function getAllSanitasiRecords(params: QueryParams = {}): Promise<SanitasiRow[]> {
  const db = getMockDb();
  const enriched = db.sanitasiRows.map((r) => enrichRowWithStation(r, db.masterStations));
  return filterSanitasiRows(enriched, params);
}

// ─── QUERY: Master Station & Personil ─────────────────────────────────────────

export async function getMasterStations(): Promise<MasterStationRecord[]> {
  const db = getMockDb();
  return [...db.masterStations];
}

export async function updateMasterStation(
  id: string,
  updates: Partial<{
    nama: string;
    kategori: "CIP" | "COP";
    periodic: "Batch" | "Week" | "Month";
    kontakProduk: boolean;
    satuan: string;
    aktif: boolean;
    mulaiDipantau: string | null;
  }>,
  _username?: string
): Promise<MasterStationRecord | null> {
  const db = getMockDb();
  const idx = db.masterStations.findIndex((s) => s.id === id);
  if (idx === -1) return null;

  db.masterStations[idx] = {
    ...db.masterStations[idx],
    ...updates,
  };
  return db.masterStations[idx];
}

export async function createMasterStation(
  payload: {
    id: string;
    nama: string;
    kategori: "CIP" | "COP";
    periodic: "Batch" | "Week" | "Month";
    kontakProduk: boolean;
    satuan: string;
    aktif: boolean;
    mulaiDipantau?: string | null;
  },
  _username?: string
): Promise<MasterStationRecord> {
  const db = getMockDb();
  const existing = db.masterStations.find((s) => s.id === payload.id);
  if (existing) {
    throw new Error(`Station ID '${payload.id}' sudah ada.`);
  }
  const newStation: MasterStationRecord = {
    id: payload.id,
    nama: payload.nama,
    kategori: payload.kategori,
    periodic: payload.periodic,
    kontakProduk: payload.kontakProduk,
    satuan: payload.satuan,
    aktif: payload.aktif,
    mulaiDipantau: payload.mulaiDipantau ?? null,
  };
  db.masterStations.push(newStation);
  return newStation;
}

export async function getPersonilList(): Promise<PersonilRecord[]> {
  const db = getMockDb();
  return db.personil.filter((p) => p.aktif !== false);
}

export async function addPersonil(
  nama: string,
  peran: "pic" | "spv" | "both" = "pic"
): Promise<PersonilRecord> {
  const db = getMockDb();
  const existing = db.personil.find((p) => p.nama.toLowerCase() === nama.trim().toLowerCase());
  if (existing) return existing;

  const created: PersonilRecord = {
    id: db.nextPersonilId++,
    nama: nama.trim(),
    peran,
    aktif: true,
  };
  db.personil.push(created);
  return created;
}

// ─── MUTATION: Insert Sanitasi ────────────────────────────────────────────────

export async function insertSanitasiRecord(
  payload: InsertPayload,
  _username?: string
): Promise<SanitasiRow> {
  const db = getMockDb();
  const now = new Date().toISOString();
  const standar = payload.standar ?? 200;
  const status = payload.status ?? hitungStatus(payload.nilaiAsli, payload.resultTpc, standar);
  const st = db.masterStations.find((s) => s.id === payload.stationId);
  const periodic = payload.periodic ?? st?.periodic ?? "Batch";

  let beforeEffective: string | null = "-";
  if (payload.beforeManualTeks) beforeEffective = payload.beforeManualTeks;
  else if (payload.beforeManual !== undefined && payload.beforeManual !== null) {
    beforeEffective = String(payload.beforeManual);
  }

  const newRow: SanitasiRow = {
    id: db.nextSanitasiId++,
    tanggal: payload.tanggal.slice(0, 10),
    shift: (payload.shift as 1 | 2 | 3) || 1,
    product: payload.product,
    stationId: payload.stationId,
    stationNama: st?.nama ?? payload.stationId,
    stationKategori: st?.kategori ?? "CIP",
    stationPeriodic: st?.periodic ?? periodic,
    stationSatuan: st?.satuan ?? "CFU/ml",
    batchId: payload.batchId ?? null,
    standar,
    resultTpc: payload.resultTpc ?? null,
    nilaiAsli: payload.nilaiAsli ?? (payload.resultTpc != null ? String(payload.resultTpc) : null),
    status,
    pic: payload.pic,
    spv: payload.spv,
    weekPabrik: hitungWeekPabrik(payload.tanggal),
    sumber: payload.sumber ?? "form",
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    periodic,
    beforeManual: payload.beforeManual ?? null,
    beforeManualTeks: payload.beforeManualTeks ?? null,
    beforeEffective,
    isBeforeOverridden: payload.beforeManual != null || payload.beforeManualTeks != null,
    statusFg: payload.statusFg ?? "Good",
  };

  db.sanitasiRows.unshift(newRow);
  return newRow;
}

// ─── MUTATION: Update Sanitasi ────────────────────────────────────────────────

export async function updateSanitasiRecord(
  id: number,
  updates: Partial<InsertPayload>,
  _username?: string
): Promise<SanitasiRow | null> {
  const db = getMockDb();
  const idx = db.sanitasiRows.findIndex((r) => r.id === id && !r.deletedAt);
  if (idx === -1) return null;

  const current = db.sanitasiRows[idx];
  const standar = updates.standar ?? current.standar;
  const resultTpc = updates.resultTpc !== undefined ? updates.resultTpc : current.resultTpc;
  const nilaiAsli = updates.nilaiAsli !== undefined ? updates.nilaiAsli : current.nilaiAsli;
  const status = updates.status ?? hitungStatus(nilaiAsli, resultTpc, standar);
  const tanggal = updates.tanggal ? updates.tanggal.slice(0, 10) : current.tanggal;

  const updated: SanitasiRow = {
    ...current,
    ...updates,
    tanggal,
    shift: ((updates.shift ?? current.shift) as 1 | 2 | 3),
    standar,
    resultTpc,
    nilaiAsli,
    status,
    weekPabrik: hitungWeekPabrik(tanggal),
    updatedAt: new Date().toISOString(),
  };

  db.sanitasiRows[idx] = enrichRowWithStation(updated, db.masterStations);
  return db.sanitasiRows[idx];
}

// ─── MUTATION: Soft Delete ────────────────────────────────────────────────────

export async function softDeleteSanitasiRecord(
  id: number,
  _username?: string
): Promise<boolean> {
  const db = getMockDb();
  const idx = db.sanitasiRows.findIndex((r) => r.id === id && !r.deletedAt);
  if (idx === -1) return false;
  db.sanitasiRows[idx].deletedAt = new Date().toISOString();
  return true;
}

export async function bulkSoftDeleteSanitasiRecords(
  ids: number[],
  _username?: string
): Promise<{ deleted: number }> {
  const db = getMockDb();
  const idSet = new Set(ids);
  let count = 0;
  const now = new Date().toISOString();
  for (const row of db.sanitasiRows) {
    if (!row.deletedAt && idSet.has(row.id)) {
      row.deletedAt = now;
      count++;
    }
  }
  return { deleted: count };
}

export async function deleteAllSanitasiRecords(): Promise<number> {
  const db = getMockDb();
  const count = db.sanitasiRows.filter((r) => !r.deletedAt).length;
  db.sanitasiRows = [];
  db.nextSanitasiId = 1;
  return count;
}

// ─── MUTATION: Bulk Import ────────────────────────────────────────────────────

export async function bulkImportSanitasi(
  rows: BulkImportRow[],
  sumber: Sumber = "excel",
  _username?: string
): Promise<BulkImportResult> {
  let inserted = 0;
  const failed: { row: number; reason: string }[] = [];

  for (const r of rows) {
    try {
      await insertSanitasiRecord({
        tanggal: r.tanggal,
        shift: r.shift,
        product: r.product,
        stationId: r.stationId,
        batchId: r.batchId,
        standar: r.standar,
        resultTpc: r.resultTpc,
        nilaiAsli: r.nilaiAsli,
        status: r.status,
        pic: r.pic,
        spv: r.spv,
        sumber,
        periodic: r.periodic,
        beforeManual: r.beforeManual,
        beforeManualTeks: r.beforeManualTeks,
        statusFg: r.statusFg,
      });
      inserted++;
    } catch (err: any) {
      failed.push({ row: r.rowNum, reason: err?.message ?? "Gagal import baris" });
    }
  }

  return { inserted, updated: 0, skipped: 0, failed };
}
