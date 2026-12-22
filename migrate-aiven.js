/**
 * migrate-aiven.js
 * Script pemindah data dari Aiven MySQL ke TiDB Cloud.
 * Jalankan: node migrate-aiven.js
 * Setelah selesai: del migrate-aiven.js
 */

const mysql = require("mysql2/promise");

// ============================================================================
// 1. MASUKKAN URL KONEKSI DI SINI (jangan lupa hapus file ini setelah selesai!)
// ============================================================================
const AIVEN_URL = `mysql://root:@127.0.0.1:3306/cip_cop_db`;
const TIDB_URL = `mysql://5spGimV6saXsqCj.root:OELstmPETkh9KAo0@gateway01.ap-southeast-1.prod.aws.tidbcloud.com:4000/cip_cop_db`;

// ============================================================================
async function migrate() {
  console.log("🚀 Memulai proses migrasi dari Aiven ke TiDB...\n");

  const cleanAivenUrl = AIVEN_URL.split("?")[0].trim();
  const cleanTidbUrl = TIDB_URL.split("?")[0].trim();

  // Koneksi Aiven
  console.log("🔌 Menghubungkan ke Aiven...");
  const aivenConn = await mysql.createConnection({
    uri: cleanAivenUrl,
    ssl: { rejectUnauthorized: false },
  });
  console.log("✅ Terhubung ke Aiven!");

  // Koneksi TiDB
  console.log("🔌 Menghubungkan ke TiDB Cloud...");
  const tidbConn = await mysql.createConnection({
    uri: cleanTidbUrl,
    ssl: { rejectUnauthorized: false },
  });
  console.log("✅ Terhubung ke TiDB Cloud!\n");

  // 1. Ambil data sanitasi_records dari Aiven
  console.log("📥 Mengambil data 'sanitasi_records' dari Aiven...");
  const [rows] = await aivenConn.query(
    "SELECT * FROM sanitasi_records WHERE deleted_at IS NULL ORDER BY id ASC",
  );
  console.log(`📦 Ditemukan ${rows.length} data di Aiven.`);

  if (rows.length === 0) {
    console.log("⚠️ Tidak ada data untuk dipindahkan.");
    await aivenConn.end();
    await tidbConn.end();
    return;
  }

  // 2. Transfer data ke TiDB dalam batch
  console.log("📤 Memasukkan data ke TiDB Cloud...");
  let inserted = 0;
  let skipped = 0;

  for (const r of rows) {
    try {
      const tglStr =
        r.tanggal instanceof Date
          ? r.tanggal.toISOString().slice(0, 10)
          : String(r.tanggal).slice(0, 10);

      await tidbConn.query(
        `INSERT INTO sanitasi_records 
          (id, tanggal, shift, product, station_id, batch_id, standar, result_tpc, nilai_asli, status, pic, spv, periodic, before_manual, before_manual_teks, week_pabrik, sumber, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          result_tpc = VALUES(result_tpc),
          nilai_asli = VALUES(nilai_asli),
          status = VALUES(status),
          pic = VALUES(pic),
          spv = VALUES(spv),
          updated_at = VALUES(updated_at)`,
        [
          r.id,
          tglStr,
          r.shift,
          r.product,
          r.station_id,
          r.batch_id ?? null,
          r.standar ?? 200,
          r.result_tpc ?? null,
          r.nilai_asli ?? null,
          r.status,
          r.pic,
          r.spv,
          r.periodic ?? "Batch",
          r.before_manual ?? null,
          r.before_manual_teks ?? null,
          r.week_pabrik ?? 1,
          r.sumber ?? "form",
          r.created_at || new Date(),
          r.updated_at || new Date(),
        ],
      );
      inserted++;
    } catch (err) {
      skipped++;
      console.warn(`  ⚠️ Skip id ${r.id}:`, err.message);
    }
  }

  console.log(`\n🎉 SELESAI!`);
  console.log(`✅ Berhasil masuk ke TiDB: ${inserted} data`);
  if (skipped > 0) console.log(`⚠️ Dilewati: ${skipped} data`);

  await aivenConn.end();
  await tidbConn.end();
}

migrate().catch((err) => {
  console.error("\n❌ Gagal migrasi:", err.message);
});
