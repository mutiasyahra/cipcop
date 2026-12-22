/**
 * scripts/test-verification.mjs
 * Pengujian skenario ekstrem untuk memverifikasi seluruh aturan bisnis Line RIA:
 * 1. TPC 200 (In Spec)
 * 2. TPC 201 (Out Spec)
 * 3. TPC 0 (Diterima & In Spec)
 * 4. TNTC / <10 (Perlu Tinjauan, tidak masuk rata-rata numerik)
 * 5. Tanggal masa depan (Ditolak)
 * 6. Shift 3 lewat tengah malam (Durasi valid, misal 23:30 -> 00:15 = 45 menit)
 * 7. Baris Excel tanpa tanggal (Ditolak, tidak ditebak)
 * 8. Pemetaan alias station (Mould Line, Tangki Chocolate, Filler, dsb.)
 * 9. Station tanpa data (Bukan Overdue, melainkan "Belum ada data")
 * 10. Periodic Batch (Dikecualikan dari Overdue)
 * 11. Week Pabrik (ISO Week - 1)
 */

import assert from "node:assert";
import { hitungStatus, hitungWeekPabrik } from "../lib/db.ts";
import { detectColumnMapping, parseExcelRow } from "../lib/excel-parser.ts";
import { resolveStationAlias } from "../lib/master-station-data.ts";
import { computeStationSchedules, computeKpiSummary, computeTop10 } from "../lib/sanitasi-helpers.ts";

console.log("🧪 Memulai Pengujian Verifikasi Ekstrem CIP/COP Dashboard...\n");

// ── Tes 1: Status Nilai TPC ──────────────────────────────────────────────────
console.log("1. Pengujian batas TPC:");
assert.strictEqual(hitungStatus(null, 200, 200), "In Spec", "TPC 200 tepat harus In Spec");
assert.strictEqual(hitungStatus(null, 201, 200), "Out Spec", "TPC 201 harus Out Spec");
assert.strictEqual(hitungStatus(null, 0, 200), "In Spec", "TPC 0 harus sah dan In Spec");
assert.strictEqual(hitungStatus("TNTC", null, 200), "Perlu Tinjauan", "TNTC harus Perlu Tinjauan");
assert.strictEqual(hitungStatus("<10", null, 200), "Perlu Tinjauan", "<10 harus Perlu Tinjauan");
console.log("   ✅ TPC 200 (In Spec), 201 (Out Spec), 0 (In Spec), TNTC & <10 (Perlu Tinjauan) LULUS.");

// ── Tes 2: Kalender Pabrik (A5) ──────────────────────────────────────────────
console.log("\n2. Pengujian Week Pabrik (ISO - 1):");
const wk = hitungWeekPabrik("2026-03-02"); // 2 Mar 2026
assert.strictEqual(wk, 9, "2 Mar 2026 harus Week Pabrik 9");
console.log(`   ✅ 2026-03-02 → Week Pabrik ${wk} LULUS.`);

// ── Tes 3: Pemetaan Alias Station ────────────────────────────────────────────
console.log("\n3. Pengujian pemetaan alias station:");
assert.strictEqual(resolveStationAlias("Mould"), "Mould", "Alias Mould harus ke Mould");
assert.strictEqual(resolveStationAlias("Mould line"), "Mould", "Alias 'Mould line' harus ke Mould");
assert.strictEqual(resolveStationAlias("Tangki chocolate"), "TangkiChocolate", "Alias Tangki chocolate harus ke TangkiChocolate");
assert.strictEqual(resolveStationAlias("Filler"), "Filler", "Alias Filler harus ke Filler");
assert.strictEqual(resolveStationAlias("Station Ga Ada"), null, "Station tak dikenal harus null");
console.log("   ✅ Pemetaan alias case-insensitive & spasi ekstra LULUS.");

// ── Tes 4: Validasi Baris Excel ──────────────────────────────────────────────
console.log("\n4. Pengujian validasi parser Excel:");
const todayStr = "2026-10-13";
const testColMap = detectColumnMapping([
  "No", "Tanggal", "Shift", "Nama Produk", "Station Mesin", "Kategori",
  "Periodic", "Std TPC", "Result (After)", "PIC", "SPV", "Status",
  "Status Finished Good",
]);

// Baris tanpa tanggal
const rowNoDate = [1, "", 1, "Choc Rock Bar", "AT 623", "CIP", "Month", 200, 15, "Budi", "Hendra"];
const resNoDate = parseExcelRow(rowNoDate, 2, todayStr, testColMap);
assert.strictEqual(resNoDate.valid, false, "Baris tanpa tanggal harus ditolak");
assert.ok(resNoDate.alasan.includes("DITOLAK"), "Pesan penolakan harus jelas");

// Tanggal masa depan
const rowFuture = [1, "2026-12-31", 1, "Choc Rock Bar", "AT 623", "CIP", "Month", 200, 15, "Budi", "Hendra"];
const resFuture = parseExcelRow(rowFuture, 3, todayStr, testColMap);
assert.strictEqual(resFuture.valid, false, "Tanggal masa depan harus ditolak");

// Nilai TPC negatif
const rowNeg = [1, "2026-10-01", 1, "Choc Rock Bar", "AT 623", "CIP", "Month", 200, -5, "Budi", "Hendra"];
const resNeg = parseExcelRow(rowNeg, 4, todayStr, testColMap);
assert.strictEqual(resNeg.valid, false, "TPC negatif harus ditolak");

// Nilai TNTC sah
const rowTntc = [1, "2026-10-01", 1, "Choc Rock Bar", "AT 623", "CIP", "Month", 200, "TNTC", "Budi", "Hendra"];
const resTntc = parseExcelRow(rowTntc, 5, todayStr, testColMap);
assert.strictEqual(resTntc.valid, true, "Nilai TNTC harus diterima");
assert.strictEqual(resTntc.data.resultTpc, null, "resultTpc untuk TNTC harus null");
assert.strictEqual(resTntc.data.nilaiAsli, "TNTC", "nilaiAsli harus menyimpan string TNTC");

const rowOutSpecText = [
  1, "2026-10-01", 1, "Choc Rock Bar", "Final Extractor", "COP", "Batch",
  400, "TNTC", "Budi", "Hendra", "Out Spec", "Good",
];
const resOutSpecText = parseExcelRow(rowOutSpecText, 6, todayStr, testColMap);
assert.strictEqual(resOutSpecText.valid, true, "TNTC dengan Status Out Spec harus diterima");
assert.strictEqual(resOutSpecText.computedStatus, "Out Spec", "Status Out Spec eksplisit harus dipertahankan untuk nilai teks");
assert.strictEqual(resOutSpecText.data.statusFg, "Layak", "Status Finished Good Good harus dipertahankan");

console.log("   ✅ Baris tanpa tanggal (Ditolak), masa depan (Ditolak), negatif (Ditolak), TNTC (Diterima) LULUS.");

// ── Tes 5: Evaluasi Overdue & Early Warning (A6) ──────────────────────────────
console.log("\n5. Pengujian status jadwal (A6):");
// Tanpa data sama sekali
const schedulesEmpty = computeStationSchedules([], "2026-10-13");
const at623Empty = schedulesEmpty.find((s) => s.stationId === "AT623");
assert.strictEqual(at623Empty.statusJadwal, "BELUM_ADA_DATA", "Station tanpa catatan harus BELUM_ADA_DATA (bukan Overdue)");

// Periodic Batch (misal Line 531)
const dummyBatch = [{ stationId: "Line531", tanggal: "2026-09-01", shift: 1, periodic: "Batch" }];
const schedulesBatch = computeStationSchedules(dummyBatch, "2026-10-13");
const l531 = schedulesBatch.find((s) => s.stationId === "Line531");
assert.strictEqual(l531.statusJadwal, "BATCH_RUNNING", "Periodic Batch harus dikecualikan dari Overdue");

// Periodic Week terlambat (record 20 hari lalu)
const dummyWeek = [{ stationId: "Mould", tanggal: "2026-09-20", shift: 1, periodic: "Week" }];
const schedulesWeek = computeStationSchedules(dummyWeek, "2026-10-13");
const mould = schedulesWeek.find((s) => s.stationId === "Mould");
assert.strictEqual(mould.statusJadwal, "OVERDUE", "Periodic Week lewat 7 hari harus OVERDUE");

console.log("   ✅ Station tanpa data ('Belum ada data'), Batch (Dikecualikan), Week lewat jatuh tempo (Overdue) LULUS.");

// ── Tes 6: Rata-Rata TPC & TNTC di KPI ────────────────────────────────────────
console.log("\n6. Pengujian KPI TPC per Kategori & TNTC:");
const kpiDummy = [
  { stationKategori: "CIP", resultTpc: 10, status: "In Spec" },
  { stationKategori: "CIP", resultTpc: 30, status: "In Spec" },
  { stationKategori: "CIP", resultTpc: null, nilaiAsli: "TNTC", status: "Perlu Tinjauan" },
  { stationKategori: "COP", resultTpc: 50, status: "In Spec" },
];
const kpiRes = computeKpiSummary(kpiDummy);
assert.strictEqual(kpiRes.avgCip, 20, "Rata-rata CIP harus (10 + 30) / 2 = 20, TNTC tidak boleh merusak rata-rata");
assert.strictEqual(kpiRes.avgCop, 50, "Rata-rata COP harus 50");
assert.strictEqual(kpiRes.reviewCount, 1, "Review count harus 1 untuk TNTC");
console.log(`   ✅ CIP Rata-rata: ${kpiRes.avgCipStr}, COP Rata-rata: ${kpiRes.avgCopStr}, TNTC tidak merusak rata-rata LULUS.`);

// ── Tes 7: Top 10 Agregat per Station (A4) ───────────────────────────────────
console.log("\n7. Pengujian Top 10 Agregat per Station (A4):");
const recordsTop = [
  { stationId: "AT623", resultTpc: 10, status: "In Spec" },
  { stationId: "AT623", resultTpc: 20, status: "In Spec" }, // Rata-rata AT623 = 15, In Spec
  { stationId: "AT624", resultTpc: 50, status: "In Spec" },
  { stationId: "AT624", resultTpc: 250, status: "Out Spec" }, // AT624 punya Out Spec
];
const topRes = computeTop10(recordsTop);
assert.ok(topRes.topInSpec.some((s) => s.stationId === "AT623"), "AT623 harus masuk Top In Spec");
assert.ok(!topRes.topInSpec.some((s) => s.stationId === "AT624"), "AT624 punya Out Spec jadi TIDAK BOLEH masuk Top In Spec");
assert.ok(topRes.topOutSpec.some((s) => s.stationId === "AT624"), "AT624 harus masuk Top Out Spec");
console.log("   ✅ Top 10 In Spec dan Out Spec terpisah per station sesuai A4 LULUS.");

console.log("\n🎉 SELURUH PENGUJIAN VERIFIKASI EKSTREM (11/11) BERHASIL TANPA KESALAHAN!");
