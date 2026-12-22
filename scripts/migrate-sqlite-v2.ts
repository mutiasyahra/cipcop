/**
 * scripts/migrate-sqlite-v2.ts
 * Migrasi data dari sanitasi_records_old ke skema v2 baru.
 */

import { initDatabase, getSanitasiList } from "../lib/db";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require("node:sqlite");

async function migrate() {
  console.log("🚀 Menjalankan migrasi database SQLite lokal ke skema v2...");
  const db = new DatabaseSync("data/sanitasi.db");
  db.exec("PRAGMA foreign_keys = OFF;");

  // Inisialisasi tabel baru lewat initDatabase
  await initDatabase();

  // Cek apakah ada tabel sanitasi_records_old
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='sanitasi_records_old'").all();
  if (tables.length > 0) {
    const oldRows = db.prepare("SELECT * FROM sanitasi_records_old").all() as any[];
    console.log(`Ditemukan ${oldRows.length} record lama untuk dipindahkan.`);

    const insert = db.prepare(`
      INSERT OR IGNORE INTO sanitasi_records
        (id, tanggal, shift, product, station_id, batch_id, standar, result_tpc, nilai_asli, status, pic, spv, waktu_mulai, waktu_selesai, durasi_aktual, week_pabrik, sumber, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `);

    let count = 0;
    for (const r of oldRows) {
      // Hitung week pabrik
      const d = new Date(r.tanggal + "T00:00:00");
      const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
      const day = date.getUTCDay() || 7;
      date.setUTCDate(date.getUTCDate() + 4 - day);
      const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
      const iso = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
      const weekPabrik = iso - 1;

      insert.run(
        r.no,
        r.tanggal,
        r.shift,
        r.product,
        r.station_key,
        r.batch_id || null,
        r.std_tpc || 200,
        r.result_tpc,
        r.result_tpc !== null ? String(r.result_tpc) : null,
        r.status || "In Spec",
        r.pic,
        r.spv,
        r.waktu_mulai || null,
        r.waktu_selesai || null,
        r.durasi_aktual || null,
        weekPabrik,
        "seed",
        r.created_at || new Date().toISOString(),
        new Date().toISOString()
      );
      count++;
    }

    // Hapus tabel lama
    db.exec("DROP TABLE sanitasi_records_old;");
    console.log(`✅ Berhasil memigrasi ${count} record ke tabel sanitasi_records v2!`);
  }

  // Verifikasi query
  const test = await getSanitasiList({ limit: 5 });
  console.log(`✅ Verifikasi getSanitasiList(): Total ${test.total} data berhasil dibaca.`);
  console.log("Contoh data:", test.data[0]);
}

migrate().catch((err) => {
  console.error("Gagal migrasi:", err);
  process.exit(1);
});
