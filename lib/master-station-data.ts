/**
 * lib/master-station-data.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Data master station Line Alpha — diekstrak dari tabel "Verifikasi Station"
 * di MasterLampiran.tsx. Single source of truth untuk station, alias, personil.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { SATUAN_KATEGORI, DEFAULT_STD_TPC, DEFAULT_PIC_LIST, DEFAULT_SPV_LIST } from "./config-asumsi";

export interface MasterStationRow {
  id: string;
  nama: string;
  kategori: "CIP" | "COP";
  periodic: "Batch" | "Week" | "Month";
  kontakProduk: boolean;
  satuan: string;
  aktif: boolean;
  mulaiDipantau?: string | null;
  line?: string; // "Line Alpha" | "Line Beta" | "Line Gamma"
}

/** Station semua Line (Line Alpha, Line Beta, Line Gamma) */
export const MASTER_STATION_DATA: MasterStationRow[] = [
  // ─── Line Alpha – CIP (8 Station) ────────────────────────────────────────────
  { id: "AT623",    nama: "Tanki-01",  kategori: "CIP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.CIP, aktif: true, line: "Line Alpha" },
  { id: "AT624",    nama: "Tanki-02",  kategori: "CIP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.CIP, aktif: true, line: "Line Alpha" },
  { id: "AT625",    nama: "Tanki-03",  kategori: "CIP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.CIP, aktif: true, line: "Line Alpha" },
  { id: "AT626",    nama: "Tanki-04",  kategori: "CIP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.CIP, aktif: true, line: "Line Alpha" },
  { id: "AT504",    nama: "Tanki-05",  kategori: "CIP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.CIP, aktif: true, line: "Line Alpha" },
  { id: "Line531",  nama: "Pipe-01",   kategori: "CIP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.CIP, aktif: true, line: "Line Alpha" },
  { id: "Line532",  nama: "Pipe-02",   kategori: "CIP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.CIP, aktif: true, line: "Line Alpha" },
  { id: "Line518",  nama: "Pipe-03",   kategori: "CIP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.CIP, aktif: true, line: "Line Alpha" },
  // ─── Line Alpha – COP (9 Station) ────────────────────────────────────────────
  { id: "Filler",          nama: "Mesin-01", kategori: "COP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.COP, aktif: true, line: "Line Alpha" },
  { id: "Mould",           nama: "Mesin-02", kategori: "COP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.COP, aktif: true, line: "Line Alpha" },
  { id: "TangkiChocolate", nama: "Mesin-03", kategori: "COP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.COP, aktif: true, line: "Line Alpha" },
  { id: "BakingChocolate", nama: "Mesin-04", kategori: "COP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.COP, aktif: true, line: "Line Alpha" },
  { id: "DepositorProduct",nama: "Mesin-05", kategori: "COP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.COP, aktif: true, line: "Line Alpha" },
  { id: "StickInserter",   nama: "Mesin-06", kategori: "COP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.COP, aktif: true, line: "Line Alpha" },
  { id: "OutputFreezer",   nama: "Mesin-07", kategori: "COP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.COP, aktif: true, line: "Line Alpha" },
  { id: "FinalExtractor",  nama: "Mesin-08", kategori: "COP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.COP, aktif: true, line: "Line Alpha" },
  { id: "FruitFeeder",     nama: "Mesin-09", kategori: "COP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.COP, aktif: true, line: "Line Alpha" },
  // ─── Line Beta – COP (3 Station) ────────────────────────────────────────────
  { id: "PC_FillerPC",     nama: "Mesin-10", kategori: "COP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.COP, aktif: true, line: "Line Beta" },
  { id: "PC_FruitFeeder",  nama: "Mesin-11", kategori: "COP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.COP, aktif: true, line: "Line Beta" },
  { id: "PC_ByPassValve",  nama: "Mesin-12", kategori: "COP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.COP, aktif: true, line: "Line Beta" },
  // ─── Line Gamma – COP (4 Station) ────────────────────────────────────────────
  { id: "FL_FillerFlex",         nama: "Mesin-13", kategori: "COP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.COP, aktif: true, line: "Line Gamma" },
  { id: "FL_ChocoTank",          nama: "Mesin-14", kategori: "COP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.COP, aktif: true, line: "Line Gamma" },
  { id: "FL_ChocoBowlSpray",     nama: "Mesin-15", kategori: "COP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.COP, aktif: true, line: "Line Gamma" },
  { id: "FL_ChocoToppingDryTop", nama: "Mesin-16", kategori: "COP", periodic: "Batch", kontakProduk: true, satuan: SATUAN_KATEGORI.COP, aktif: true, line: "Line Gamma" },
];

/**
 * Daftar alias untuk pemetaan nama alternatif yang sering muncul di file Excel.
 * Format: { alias_lowercase_trimmed: station_id }
 * Pencocokan dilakukan case-insensitive + trim spasi.
 */
export const STATION_ALIAS_DATA: Array<{ alias: string; stationId: string }> = [
  // AT 623
  { alias: "at623", stationId: "AT623" },
  { alias: "at 623", stationId: "AT623" },
  { alias: "tangki ageing wi", stationId: "AT623" },
  { alias: "tangki ageing wi normal", stationId: "AT623" },
  { alias: "tangki ageing normal (wi)", stationId: "AT623" },
  // AT 624
  { alias: "at624", stationId: "AT624" },
  { alias: "at 624", stationId: "AT624" },
  { alias: "tangki ageing mi", stationId: "AT624" },
  { alias: "tangki ageing mi normal", stationId: "AT624" },
  { alias: "tangki ageing normal (mi)", stationId: "AT624" },
  // AT 625
  { alias: "at625", stationId: "AT625" },
  { alias: "at 625", stationId: "AT625" },
  { alias: "tangki ageing 625", stationId: "AT625" },
  // AT 626
  { alias: "at626", stationId: "AT626" },
  { alias: "at 626", stationId: "AT626" },
  { alias: "tangki ageing 626", stationId: "AT626" },
  // AT 504
  { alias: "at504", stationId: "AT504" },
  { alias: "at 504", stationId: "AT504" },
  { alias: "tangki ageing 504", stationId: "AT504" },
  // Line 531
  { alias: "line531", stationId: "Line531" },
  { alias: "line 531", stationId: "Line531" },
  { alias: "jalur normal wi", stationId: "Line531" },
  // Line 532
  { alias: "line532", stationId: "Line532" },
  { alias: "line 532", stationId: "Line532" },
  { alias: "jalur normal mi", stationId: "Line532" },
  // Line 518
  { alias: "line518", stationId: "Line518" },
  { alias: "line 518", stationId: "Line518" },
  { alias: "jalur tangki kecil", stationId: "Line518" },
  // Filler Unit
  { alias: "filler", stationId: "Filler" },
  { alias: "filler unit", stationId: "Filler" },
  { alias: "filler 09", stationId: "Filler" },
  { alias: "filler buf", stationId: "Filler" },
  { alias: "filler t", stationId: "Filler" },
  { alias: "filler 09 / filler buf", stationId: "Filler" },
  // Mould Line
  { alias: "mould", stationId: "Mould" },
  { alias: "mould line", stationId: "Mould" },
  { alias: "cuci cetakan di mesin", stationId: "Mould" },
  // Tangki Chocolate
  { alias: "tangkichocolate", stationId: "TangkiChocolate" },
  { alias: "tangki chocolate", stationId: "TangkiChocolate" },
  { alias: "tangki choco", stationId: "TangkiChocolate" },
  { alias: "choco tank", stationId: "TangkiChocolate" },
  { alias: "choco tank milk ice", stationId: "TangkiChocolate" },
  // Baking Chocolate
  { alias: "bakingchocolate", stationId: "BakingChocolate" },
  { alias: "baking chocolate", stationId: "BakingChocolate" },
  { alias: "baking choco", stationId: "BakingChocolate" },
  { alias: "baking choc", stationId: "BakingChocolate" },
  { alias: "baking choc system", stationId: "BakingChocolate" },
  // Depositor Product
  { alias: "depositorproduct", stationId: "DepositorProduct" },
  { alias: "depositor product", stationId: "DepositorProduct" },
  { alias: "depositor dan jalur hsw", stationId: "DepositorProduct" },
  { alias: "depositor & jalur hsw", stationId: "DepositorProduct" },
  { alias: "depositor produk", stationId: "DepositorProduct" },
  // Stick Inserter
  { alias: "stickinserter", stationId: "StickInserter" },
  { alias: "stick inserter", stationId: "StickInserter" },
  { alias: "penyelip stik", stationId: "StickInserter" },
  // Output Freezer
  { alias: "outputfreezer", stationId: "OutputFreezer" },
  { alias: "output freezer", stationId: "OutputFreezer" },
  { alias: "tunnel output beku", stationId: "OutputFreezer" },
  // Final Extractor
  { alias: "finalextractor", stationId: "FinalExtractor" },
  { alias: "final extractor", stationId: "FinalExtractor" },
  { alias: "bar extractor", stationId: "FinalExtractor" },
  { alias: "bar extractor produk", stationId: "FinalExtractor" },
  // Fruit Feeder (Line Alpha)
  { alias: "fruitfeeder", stationId: "FruitFeeder" },
  { alias: "fruit feeder", stationId: "FruitFeeder" },
  { alias: "pengumpan buah / flakes", stationId: "FruitFeeder" },
  // ── Line Beta ──
  { alias: "pc_fillerpc", stationId: "PC_FillerPC" },
  { alias: "filler pc", stationId: "PC_FillerPC" },
  { alias: "filler pc Line Beta", stationId: "PC_FillerPC" },
  { alias: "pc_fruitfeeder", stationId: "PC_FruitFeeder" },
  { alias: "fruit feeder pc", stationId: "PC_FruitFeeder" },
  { alias: "fruitfeeder pc", stationId: "PC_FruitFeeder" },
  { alias: "fruit feeder (pc)", stationId: "PC_FruitFeeder" },
  { alias: "feeder pc", stationId: "PC_FruitFeeder" },
  { alias: "fruit feeder Line Beta", stationId: "PC_FruitFeeder" },
  { alias: "pc_bypassvalve", stationId: "PC_ByPassValve" },
  { alias: "by pass valve", stationId: "PC_ByPassValve" },
  { alias: "bypass valve", stationId: "PC_ByPassValve" },
  { alias: "by pass valve pc", stationId: "PC_ByPassValve" },
  { alias: "bypass valve pc", stationId: "PC_ByPassValve" },
  { alias: "by pass valve (pc)", stationId: "PC_ByPassValve" },
  { alias: "bypass valve (pc)", stationId: "PC_ByPassValve" },
  // ── Line Gamma ──
  { alias: "fl_fillerflex", stationId: "FL_FillerFlex" },
  { alias: "filler flex", stationId: "FL_FillerFlex" },
  { alias: "filler Line Gamma", stationId: "FL_FillerFlex" },
  { alias: "fl_chotank", stationId: "FL_ChocoTank" },
  { alias: "fl_chocotank", stationId: "FL_ChocoTank" },
  { alias: "choco tank", stationId: "FL_ChocoTank" },
  { alias: "choco tank flex", stationId: "FL_ChocoTank" },
  { alias: "fl_chocobowlspray", stationId: "FL_ChocoBowlSpray" },
  { alias: "choco bowl spray", stationId: "FL_ChocoBowlSpray" },
  { alias: "choco bowl spray flex", stationId: "FL_ChocoBowlSpray" },
  { alias: "fl_chocotoppingdrytop", stationId: "FL_ChocoToppingDryTop" },
  { alias: "choco topping & dry topping", stationId: "FL_ChocoToppingDryTop" },
  { alias: "choco topping & dry topping flex", stationId: "FL_ChocoToppingDryTop" },
  { alias: "choco topping and dry topping", stationId: "FL_ChocoToppingDryTop" },
  { alias: "dry topping", stationId: "FL_ChocoToppingDryTop" },
  { alias: "dry topping flex", stationId: "FL_ChocoToppingDryTop" },
];

/** Lookup map: alias lowercase → station_id (digunakan saat import Excel) */
export const ALIAS_MAP: Map<string, string> = new Map(
  STATION_ALIAS_DATA.map((a) => [a.alias, a.stationId])
);

/** Lookup map: station_id → MasterStationRow */
export const STATION_MAP: Map<string, MasterStationRow> = new Map(
  MASTER_STATION_DATA.map((s) => [s.id, s])
);

/**
 * Resolve nama station dari teks bebas (Excel / form).
 * Pencocokan: case-insensitive, trim spasi ekstra.
 * @returns station_id jika ditemukan, null jika tidak.
 */
export function resolveStationAlias(input: string): string | null {
  const normalized = input.trim().toLowerCase().replace(/\s+/g, " ");
  // 1. Cek alias map langsung
  if (ALIAS_MAP.has(normalized)) {
    return ALIAS_MAP.get(normalized)!;
  }
  // 2. Cek station_id langsung (case-insensitive)
  for (const [id] of STATION_MAP) {
    if (id.toLowerCase() === normalized) return id;
  }
  // 3. Cek nama canonical (case-insensitive)
  for (const [id, s] of STATION_MAP) {
    if (s.nama.toLowerCase() === normalized) return id;
  }
  return null;
}

/** Seed data personil */
export const PERSONIL_SEED: Array<{ nama: string; peran: "pic" | "spv" | "both" }> = [
  ...DEFAULT_PIC_LIST.map((nama) => ({ nama, peran: "pic" as const })),
  ...DEFAULT_SPV_LIST.map((nama) => ({ nama, peran: "spv" as const })),
];

/** Default standar TPC per station (override dari master jika berbeda dari DEFAULT_STD_TPC) */
export function getStandarTpc(stationId: string): number {
  // Saat ini semua station menggunakan DEFAULT_STD_TPC (A2).
  // Tambahkan override di sini setelah konfirmasi QA.
  void stationId;
  return DEFAULT_STD_TPC;
}
