/**
 * scripts/migrate.ts
 * Runner migrasi SQL berurutan untuk MySQL/MariaDB Laragon.
 * Dijalankan via `npm run migrate`.
 */
import fs from "fs";
import path from "path";
import mysql from "mysql2/promise";

async function runMigrations() {
  const url = process.env.DATABASE_URL?.trim() || "mysql://root:@127.0.0.1:3306/cip_cop_db";
  console.log(`Menjalankan migrasi ke: ${url}`);

  const isLocal = url.includes("127.0.0.1") || url.includes("localhost");
  const pool = mysql.createPool({
    uri: url,
    timezone: "+07:00",
    dateStrings: true,
    multipleStatements: true,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
  });

  try {
    // 1. Cek versi server
    const [verRows]: any = await pool.query("SELECT VERSION() as v");
    console.log(`Server Version: ${verRows[0].v}`);

    // 2. Buat tabel schema_migrations jika belum ada
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version VARCHAR(64) PRIMARY KEY,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    // 3. Baca daftar migration files
    const migrationsDir = path.join(process.cwd(), "migrations");
    if (!fs.existsSync(migrationsDir)) {
      console.log("Folder migrations tidak ditemukan.");
      return;
    }

    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    const [appliedRows]: any = await pool.query("SELECT version FROM schema_migrations");
    const appliedSet = new Set(appliedRows.map((r: any) => r.version));

    for (const file of files) {
      if (appliedSet.has(file)) {
        console.log(`⏭️  Sudah diterapkan: ${file}`);
        continue;
      }

      console.log(`⏳ Menerapkan migrasi: ${file}...`);
      const filePath = path.join(migrationsDir, file);
      const sqlContent = fs.readFileSync(filePath, "utf-8");

      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        try {
          await conn.query(sqlContent);
        } catch (sqlErr: any) {
          // Kolom/tabel sudah ada = aman diabaikan (idempoten)
          const ignorableCodes = ["ER_DUP_FIELDNAME", "ER_TABLE_EXISTS_ERROR"];
          if (ignorableCodes.includes(sqlErr.code)) {
            console.warn(`⚠️  Warning (diabaikan): ${sqlErr.message}`);
          } else {
            throw sqlErr;
          }
        }
        await conn.query("INSERT INTO schema_migrations (version) VALUES (?)", [file]);
        await conn.commit();
        console.log(`✅ Berhasil: ${file}`);
      } catch (err) {
        await conn.rollback();
        console.error(`❌ Gagal migrasi ${file}:`, err);
        throw err;
      } finally {
        conn.release();
      }
    }

    console.log("🎉 Seluruh migrasi selesai.");
  } finally {
    await pool.end();
  }
}

runMigrations().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
