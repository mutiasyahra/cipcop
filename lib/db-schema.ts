/**
 * lib/db-schema.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Definisi schema SQL untuk SQLite (lokal) dan PostgreSQL (Aiven cloud).
 * Semua CREATE TABLE / CREATE INDEX / CREATE TRIGGER ada di sini.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** DDL untuk SQLite (lokal) */
export const SQLITE_DDL = `
-- ─── Master Station ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS master_station (
  id          TEXT PRIMARY KEY,           -- station_key, contoh: 'AT623'
  nama        TEXT NOT NULL,              -- nama canonical: 'AT 623'
  kategori    TEXT NOT NULL               -- 'CIP' atau 'COP'
                CHECK (kategori IN ('CIP','COP')),
  periodic    TEXT NOT NULL               -- 'Batch', 'Week', atau 'Month'
                CHECK (periodic IN ('Batch','Week','Month')),
  kontak_produk INTEGER NOT NULL DEFAULT 1, -- 1 = kontak produk, 0 = non-kontak
  satuan      TEXT NOT NULL,              -- 'CFU/mL' (CIP) atau 'CFU/swab' (COP)
  aktif       INTEGER NOT NULL DEFAULT 1  -- 1 = aktif, 0 = dinonaktifkan
);

-- ─── Alias Station (pemetaan nama alternatif Excel → station_id) ──────────────
CREATE TABLE IF NOT EXISTS alias_station (
  alias       TEXT PRIMARY KEY,           -- alias lowercase-trimmed
  station_id  TEXT NOT NULL REFERENCES master_station(id)
);

-- ─── Personil (PIC & SPV) ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS personil (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  nama    TEXT NOT NULL UNIQUE,
  peran   TEXT NOT NULL DEFAULT 'pic'   -- 'pic', 'spv', atau 'both'
);

-- ─── Catatan Sanitasi (tabel utama) ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sanitasi_records (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  tanggal             TEXT NOT NULL,            -- YYYY-MM-DD (tanggal pelaksanaan)
  shift               INTEGER NOT NULL CHECK (shift IN (1,2,3)),
  product             TEXT NOT NULL,
  station_id          TEXT NOT NULL REFERENCES master_station(id),
  batch_id            TEXT,                     -- opsional, kode batch produksi
  standar             REAL NOT NULL DEFAULT 200,-- batas maksimum TPC (dari master)
  result_tpc          REAL,                     -- NULL jika TNTC / tidak terukur
  nilai_asli          TEXT,                     -- teks asli input (misal: 'TNTC')
  status              TEXT NOT NULL             -- 'In Spec','Out Spec','Perlu Tinjauan'
                        CHECK (status IN ('In Spec','Out Spec','Perlu Tinjauan')),
  pic                 TEXT NOT NULL,            -- nama PIC (foreign ref longgar)
  spv                 TEXT NOT NULL,            -- nama SPV
  waktu_mulai         TEXT,                     -- HH:MM
  waktu_selesai       TEXT,                     -- HH:MM
  durasi_aktual       REAL,                     -- menit
  week_pabrik         INTEGER,                  -- Week Pabrik sesuai kalender operasional
  sumber              TEXT NOT NULL DEFAULT 'form'  -- 'form','excel','seed'
                        CHECK (sumber IN ('form','excel','seed')),
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at          TEXT                      -- soft delete; NULL = aktif
);

-- ─── UNIQUE constraint: (station_id, tanggal, shift) untuk data aktif ─────────
CREATE UNIQUE INDEX IF NOT EXISTS uix_sanitasi_station_tgl_shift
  ON sanitasi_records (station_id, tanggal, shift)
  WHERE deleted_at IS NULL;

-- ─── Audit Log ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  aksi        TEXT NOT NULL,            -- 'INSERT','UPDATE','SOFT_DELETE'
  record_id   INTEGER,                  -- id baris di sanitasi_records
  nilai_lama  TEXT,                     -- JSON nilai sebelum
  nilai_baru  TEXT,                     -- JSON nilai sesudah
  dilakukan_oleh TEXT,                  -- diisi dari header X-Admin-Key atau 'system'
  waktu       TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

/** DDL untuk PostgreSQL (Aiven) */
export const PG_DDL = `
-- ─── Master Station ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS master_station (
  id          TEXT PRIMARY KEY,
  nama        TEXT NOT NULL,
  kategori    TEXT NOT NULL CHECK (kategori IN ('CIP','COP')),
  periodic    TEXT NOT NULL CHECK (periodic IN ('Batch','Week','Month')),
  kontak_produk BOOLEAN NOT NULL DEFAULT TRUE,
  satuan      TEXT NOT NULL,
  aktif       BOOLEAN NOT NULL DEFAULT TRUE
);

-- ─── Alias Station ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS alias_station (
  alias       TEXT PRIMARY KEY,
  station_id  TEXT NOT NULL REFERENCES master_station(id)
);

-- ─── Personil ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS personil (
  id      SERIAL PRIMARY KEY,
  nama    TEXT NOT NULL UNIQUE,
  peran   TEXT NOT NULL DEFAULT 'pic'
);

-- ─── Catatan Sanitasi ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sanitasi_records (
  id                  SERIAL PRIMARY KEY,
  tanggal             TEXT NOT NULL,
  shift               SMALLINT NOT NULL CHECK (shift IN (1,2,3)),
  product             TEXT NOT NULL,
  station_id          TEXT NOT NULL REFERENCES master_station(id),
  batch_id            TEXT,
  standar             NUMERIC NOT NULL DEFAULT 200,
  result_tpc          NUMERIC,
  nilai_asli          TEXT,
  status              TEXT NOT NULL CHECK (status IN ('In Spec','Out Spec','Perlu Tinjauan')),
  pic                 TEXT NOT NULL,
  spv                 TEXT NOT NULL,
  waktu_mulai         TEXT,
  waktu_selesai       TEXT,
  durasi_aktual       NUMERIC,
  week_pabrik         SMALLINT,
  sumber              TEXT NOT NULL DEFAULT 'form' CHECK (sumber IN ('form','excel','seed')),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at          TIMESTAMPTZ
);

-- ─── UNIQUE constraint aktif ──────────────────────────────────────────────────
CREATE UNIQUE INDEX IF NOT EXISTS uix_sanitasi_station_tgl_shift
  ON sanitasi_records (station_id, tanggal, shift)
  WHERE deleted_at IS NULL;

-- ─── Audit Log ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
  id          SERIAL PRIMARY KEY,
  aksi        TEXT NOT NULL,
  record_id   INTEGER,
  nilai_lama  JSONB,
  nilai_baru  JSONB,
  dilakukan_oleh TEXT,
  waktu       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

/** DDL array untuk MySQL (Laragon / Aiven MySQL) */
export const MYSQL_TABLES_DDL = [
  `CREATE TABLE IF NOT EXISTS master_station (
    id VARCHAR(64) PRIMARY KEY,
    nama VARCHAR(128) NOT NULL,
    kategori VARCHAR(16) NOT NULL,
    periodic VARCHAR(32) NOT NULL,
    kontak_produk TINYINT(1) DEFAULT 1,
    satuan VARCHAR(32) DEFAULT 'CFU/mL',
    aktif TINYINT(1) DEFAULT 1
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

  `CREATE TABLE IF NOT EXISTS alias_station (
    alias VARCHAR(128) PRIMARY KEY,
    station_id VARCHAR(64) NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

  `CREATE TABLE IF NOT EXISTS personil (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(128) NOT NULL UNIQUE,
    peran VARCHAR(32) DEFAULT 'pic',
    aktif TINYINT(1) DEFAULT 1
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

  `CREATE TABLE IF NOT EXISTS sanitasi_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tanggal VARCHAR(16) NOT NULL,
    shift INT NOT NULL,
    product VARCHAR(255) NOT NULL,
    station_id VARCHAR(64) NOT NULL,
    batch_id VARCHAR(64) NULL,
    standar DOUBLE DEFAULT 200,
    result_tpc DOUBLE NULL,
    nilai_asli VARCHAR(64) NULL,
    status VARCHAR(32) NOT NULL,
    pic VARCHAR(128) NOT NULL,
    spv VARCHAR(128) NOT NULL,
    waktu_mulai VARCHAR(16) NULL,
    waktu_selesai VARCHAR(16) NULL,
    durasi_aktual DOUBLE NULL,
    week_pabrik INT NULL,
    sumber VARCHAR(32) DEFAULT 'form',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    INDEX idx_tanggal (tanggal),
    INDEX idx_station_id (station_id),
    INDEX idx_status (status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

  `CREATE TABLE IF NOT EXISTS audit_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    waktu TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    aksi VARCHAR(32) NOT NULL,
    record_id INT NULL,
    nilai_lama JSON NULL,
    nilai_baru JSON NULL,
    dilakukan_oleh VARCHAR(128) DEFAULT 'system'
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,
];
