/**
 * scripts/setup-mysql.ts
 * Inisialisasi database MySQL di Laragon (cip_cop_db), membuat tabel,
 * dan mengisi 42 data awal Line Alpha agar langsung muncul di phpMyAdmin.
 */

import mysql from "mysql2/promise";
import { MYSQL_TABLES_DDL } from "../lib/db-schema";
import { MASTER_STATION_DATA, STATION_ALIAS_DATA, PERSONIL_SEED } from "../lib/master-station-data";
import { generateInitialDataset } from "../app/data";
import { hitungWeekPabrik, hitungStatus } from "../lib/db";

async function setup() {
  console.log("🔌 Menghubungkan ke MySQL Laragon (127.0.0.1:3306)...");

  const rootConn = await mysql.createConnection({
    host: "127.0.0.1",
    user: "root",
    password: "",
    port: 3306,
  });

  await rootConn.query("CREATE DATABASE IF NOT EXISTS cip_cop_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;");
  console.log("✅ Database 'cip_cop_db' siap di phpMyAdmin.");
  await rootConn.end();

  const pool = mysql.createPool({
    host: "127.0.0.1",
    user: "root",
    password: "",
    port: 3306,
    database: "cip_cop_db",
  });

  // Buat tabel
  for (const ddl of MYSQL_TABLES_DDL) {
    await pool.query(ddl);
  }
  console.log("✅ Tabel master_station, alias_station, personil, sanitasi_records, audit_log siap.");

  // Seed master_station
  for (const s of MASTER_STATION_DATA) {
    await pool.query(
      `INSERT INTO master_station (id, nama, kategori, periodic, kontak_produk, satuan, aktif)
       VALUES (?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE nama=VALUES(nama), kategori=VALUES(kategori), periodic=VALUES(periodic)`,
      [s.id, s.nama, s.kategori, s.periodic, s.kontakProduk ? 1 : 0, s.satuan, s.aktif ? 1 : 0]
    );
  }

  // Seed alias_station
  for (const a of STATION_ALIAS_DATA) {
    await pool.query(
      `INSERT INTO alias_station (alias, station_id) VALUES (?,?) ON DUPLICATE KEY UPDATE station_id=VALUES(station_id)`,
      [a.alias, a.stationId]
    );
  }

  // Seed personil
  for (const p of PERSONIL_SEED) {
    await pool.query(
      `INSERT INTO personil (nama, peran) VALUES (?,?) ON DUPLICATE KEY UPDATE peran=VALUES(peran)`,
      [p.nama, p.peran]
    );
  }
  console.log("✅ Master data station, alias, dan personil berhasil di-seed.");

  // Pindahkan 42 data awal Line Alpha
  const initial = generateInitialDataset();
  let inserted = 0;
  for (const r of initial) {
    const weekPabrik = hitungWeekPabrik(r.tanggal);
    const status = hitungStatus(r.nilaiAsli ?? null, r.resultTpc, r.stdTpc || 200);

    const [rows] = await pool.query(
      "SELECT id FROM sanitasi_records WHERE station_id=? AND tanggal=? AND shift=? AND deleted_at IS NULL",
      [r.stationKey, r.tanggal, r.shift]
    );
    if ((rows as any[]).length > 0) continue;

    await pool.query(
      `INSERT INTO sanitasi_records
         (id, tanggal, shift, product, station_id, batch_id, standar, result_tpc, nilai_asli, status, pic, spv, waktu_mulai, waktu_selesai, durasi_aktual, week_pabrik, sumber, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW(),NOW())`,
      [
        r.no,
        r.tanggal,
        r.shift,
        r.product,
        r.stationKey,
        r.batchId || null,
        r.stdTpc || 200,
        r.resultTpc,
        r.resultTpc !== null ? String(r.resultTpc) : null,
        status,
        r.pic,
        r.spv,
        r.waktuMulai || null,
        r.waktuSelesai || null,
        r.durasiAktual || null,
        weekPabrik,
        "seed",
      ]
    );
    inserted++;
  }

  const [countRes] = await pool.query("SELECT COUNT(*) as total FROM sanitasi_records WHERE deleted_at IS NULL");
  const total = (countRes as any[])[0].total;

  console.log(`🎉 Sukses! Database MySQL Laragon 'cip_cop_db' kini memiliki ${total} data aktif.`);
  console.log("👉 Buka phpMyAdmin di browser Anda, database 'cip_cop_db' sudah muncul di sebelah kiri!");

  await pool.end();
}

setup().catch((err) => {
  console.error("Gagal setup MySQL:", err);
  process.exit(1);
});
