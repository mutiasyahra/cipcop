/**
 * scripts/seed-dummy.ts
 * Manual seeding 42 data dummy historis Line Alpha untuk environment LOKAL saja.
 * Dilarang dijalankan di database cloud/Aiven.
 */

import { generateInitialDataset } from "../app/data";
import { initDatabase, bulkImportSanitasi, type BulkImportRow } from "../lib/db";

async function runSeed() {
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (dbUrl && (dbUrl.includes("aivencloud.com") || process.env.NODE_ENV === "production")) {
    console.error("❌ Peringatan: Seeding dummy TIDAK diizinkan di database cloud / production!");
    process.exit(1);
  }

  console.log("🌱 Menyiapkan database dan seeding data dummy Line Alpha...");
  await initDatabase();

  const initial = generateInitialDataset();
  const rows: BulkImportRow[] = initial.map((item, idx) => ({
    rowNum: idx + 1,
    tanggal: item.tanggal,
    shift: item.shift,
    product: item.product,
    stationId: item.stationKey,
    batchId: item.batchId,
    resultTpc: item.resultTpc,
    nilaiAsli: item.resultTpc !== null ? String(item.resultTpc) : null,
    pic: item.pic,
    spv: item.spv,
  }));

  const res = await bulkImportSanitasi(rows, "seed");
  console.log(`✅ Sukses seeding: ${res.inserted} record tersimpan, ${res.skipped} dilewati.`);
}

runSeed().catch((err) => {
  console.error("Gagal seeding dummy:", err);
  process.exit(1);
});
