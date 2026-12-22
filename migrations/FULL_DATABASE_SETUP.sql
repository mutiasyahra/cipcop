-- =====================================================================
-- FULL DATABASE SETUP UNTUK AIVEN / CLOUD MYSQL (DATABASE: defaultdb)
-- Dashboard Sanitasi CIP/COP Line RIA
-- =====================================================================

-- 1. Tabel Riwayat Migrasi
CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(64) PRIMARY KEY,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Tabel Master Station (18 Station)
CREATE TABLE IF NOT EXISTS master_station (
  id VARCHAR(64) PRIMARY KEY,
  nama VARCHAR(128) NOT NULL,
  kategori VARCHAR(16) NOT NULL,
  periodic VARCHAR(32) NOT NULL DEFAULT 'Batch',
  kontak_produk TINYINT(1) DEFAULT 1,
  satuan VARCHAR(32) DEFAULT 'CFU/mL',
  aktif TINYINT(1) DEFAULT 1,
  mulai_dipantau DATE NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Tabel Alias Station Mesin
CREATE TABLE IF NOT EXISTS alias_station (
  alias VARCHAR(128) PRIMARY KEY,
  station_id VARCHAR(64) NOT NULL,
  CONSTRAINT fk_alias_station FOREIGN KEY (station_id) REFERENCES master_station(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Tabel Personil (Operator & Supervisor)
CREATE TABLE IF NOT EXISTS personil (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(128) NOT NULL UNIQUE,
  peran VARCHAR(32) DEFAULT 'pic',
  aktif TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Tabel Catatan Sanitasi (dengan constraint unik per station + tanggal + shift + product)
CREATE TABLE IF NOT EXISTS sanitasi_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tanggal DATE NOT NULL,
  shift TINYINT NOT NULL,
  product VARCHAR(255) NOT NULL,
  station_id VARCHAR(64) NOT NULL,
  batch_id VARCHAR(64) NULL,
  standar DECIMAL(10,2) NOT NULL DEFAULT 200.00,
  result_tpc DECIMAL(10,2) NULL,
  nilai_asli VARCHAR(64) NULL,
  status VARCHAR(32) NOT NULL,
  pic VARCHAR(128) NOT NULL,
  spv VARCHAR(128) NOT NULL,
  periodic VARCHAR(32) NOT NULL DEFAULT 'Batch',
  before_manual DECIMAL(10,2) NULL,
  before_manual_teks VARCHAR(64) NULL,
  week_pabrik INT NULL,
  sumber VARCHAR(32) NOT NULL DEFAULT 'form',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL,
  aktif_key TINYINT GENERATED ALWAYS AS (IF(deleted_at IS NULL, 1, NULL)) STORED,
  INDEX idx_tanggal (tanggal),
  INDEX idx_station_tanggal (station_id, tanggal),
  INDEX idx_week_pabrik (week_pabrik),
  INDEX idx_status (status),
  UNIQUE KEY uix_station_tgl_shift_aktif (station_id, tanggal, shift, product, aktif_key),
  CONSTRAINT fk_sanitasi_station FOREIGN KEY (station_id) REFERENCES master_station(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Tabel Audit Log
CREATE TABLE IF NOT EXISTS audit_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  waktu TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  aksi VARCHAR(32) NOT NULL,
  record_id VARCHAR(64) NULL,
  nilai_lama JSON NULL,
  nilai_baru JSON NULL,
  dilakukan_oleh VARCHAR(128) DEFAULT 'system'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Tabel Users (Admin Authentication)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(64) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  nama_tampil VARCHAR(128) NOT NULL,
  aktif TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. Tabel Login Attempts (Rate Limiting)
CREATE TABLE IF NOT EXISTS login_attempts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ip VARCHAR(64) NOT NULL,
  username VARCHAR(64) NOT NULL,
  success TINYINT(1) NOT NULL DEFAULT 0,
  attempted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ip_user_time (ip, username, attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 9. Seed Master Data: 17 Station Line RIA (Default Batch)
INSERT INTO master_station (id, nama, kategori, periodic, kontak_produk, satuan, aktif, mulai_dipantau) VALUES
('Aging Tank 623', 'Aging Tank 623 (AT623)', 'CIP', 'Batch', 1, 'CFU/mL', 1, '2026-07-01'),
('Aging Tank 624', 'Aging Tank 624 (AT624)', 'CIP', 'Batch', 1, 'CFU/mL', 1, '2026-07-01'),
('Aging Tank 625', 'Aging Tank 625 (AT625)', 'CIP', 'Batch', 1, 'CFU/mL', 1, '2026-07-01'),
('Aging Tank 626', 'Aging Tank 626 (AT626)', 'CIP', 'Batch', 1, 'CFU/mL', 1, '2026-07-01'),
('Aging Tank 504', 'Aging Tank 504 (AT504)', 'CIP', 'Batch', 1, 'CFU/mL', 1, '2026-07-01'),
('Continuous Freezer 1', 'Continuous Freezer 1 (CF1)', 'CIP', 'Batch', 1, 'CFU/mL', 1, '2026-07-01'),
('Continuous Freezer 2', 'Continuous Freezer 2 (CF2)', 'CIP', 'Batch', 1, 'CFU/mL', 1, '2026-07-01'),
('Feeder', 'Fruit Feeder / Feeder', 'CIP', 'Batch', 1, 'CFU/mL', 1, '2026-07-01'),
('Filler', 'Filler', 'COP', 'Batch', 1, 'CFU/swab', 1, '2026-07-01'),
('Mould', 'Mould RIA', 'COP', 'Batch', 1, 'CFU/swab', 1, '2026-07-01'),
('Depositor Product', 'Depositor Product', 'COP', 'Batch', 1, 'CFU/swab', 1, '2026-07-01'),
('Stick Inserter', 'Stick Inserter', 'COP', 'Batch', 1, 'CFU/swab', 1, '2026-07-01'),
('Final Extractor', 'Final Extractor', 'COP', 'Batch', 1, 'CFU/swab', 1, '2026-07-01'),
('Tangki Chocolate', 'Tangki Chocolate', 'COP', 'Batch', 1, 'CFU/swab', 1, '2026-07-01'),
('Baking Chocolate', 'Baking Chocolate', 'COP', 'Batch', 1, 'CFU/swab', 1, '2026-07-01'),
('Chute', 'Chute Conveyor', 'COP', 'Batch', 1, 'CFU/swab', 1, '2026-07-01'),
('Multilane Wrapper', 'Multilane Wrapper', 'COP', 'Batch', 1, 'CFU/swab', 1, '2026-07-01')
ON DUPLICATE KEY UPDATE nama=VALUES(nama), kategori=VALUES(kategori), periodic=VALUES(periodic), kontak_produk=VALUES(kontak_produk), aktif=VALUES(aktif);

-- 10. Seed Alias Station Mesin
INSERT INTO alias_station (alias, station_id) VALUES
('AT623', 'Aging Tank 623'),
('Aging Tank 623', 'Aging Tank 623'),
('AT624', 'Aging Tank 624'),
('Aging Tank 624', 'Aging Tank 624'),
('AT625', 'Aging Tank 625'),
('Aging Tank 625', 'Aging Tank 625'),
('AT626', 'Aging Tank 626'),
('Aging Tank 626', 'Aging Tank 626'),
('AT504', 'Aging Tank 504'),
('Aging Tank 504', 'Aging Tank 504'),
('CF1', 'Continuous Freezer 1'),
('Continuous Freezer 1', 'Continuous Freezer 1'),
('CF2', 'Continuous Freezer 2'),
('Continuous Freezer 2', 'Continuous Freezer 2'),
('Feeder', 'Feeder'),
('Fruit Feeder', 'Feeder'),
('Fruit feeder', 'Feeder'),
('Filler', 'Filler'),
('Mould', 'Mould'),
('Mould RIA', 'Mould'),
('Depositor Product', 'Depositor Product'),
('Stick Inserter', 'Stick Inserter'),
('Final Extractor', 'Final Extractor'),
('Tangki Chocolate', 'Tangki Chocolate'),
('Baking Chocolate', 'Baking Chocolate'),
('Chute', 'Chute'),
('Multilane Wrapper', 'Multilane Wrapper')
ON DUPLICATE KEY UPDATE station_id=VALUES(station_id);

-- 11. Seed Personil
INSERT INTO personil (nama, peran, aktif) VALUES
('Budi Santoso', 'pic', 1),
('Rini Wulandari', 'pic', 1),
('Ahmad Fauzi', 'pic', 1),
('Siti Nurhaliza', 'pic', 1),
('Wahyu', 'pic', 1),
('Irfan F', 'pic', 1),
('Deri', 'pic', 1),
('Iin', 'pic', 1),
('Iyus', 'pic', 1),
('Hendra Wijaya', 'spv', 1),
('Dewi Kartika', 'spv', 1),
('Bambang Supriyadi', 'spv', 1),
('Partono', 'spv', 1),
('Haeruman', 'spv', 1),
('Bayu', 'spv', 1)
ON DUPLICATE KEY UPDATE peran=VALUES(peran);

-- 12. Seed Akun Default Admin
INSERT INTO users (username, password_hash, nama_tampil, aktif, created_at) VALUES
('admin', '$2b$10$sqFpn3WiZeKoMZdLqBD71.gj1FByebxXYKVI6DCsNJgtzPqc8kITe', 'Admin Line RIA', 1, NOW())
ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash), nama_tampil=VALUES(nama_tampil), aktif=1;

-- 13. Catat di schema_migrations
INSERT INTO schema_migrations (version) VALUES
('001_initial_schema.sql'),
('002_alter_column_types.sql'),
('003_add_personil_aktif.sql'),
('004_drop_time_add_periodic_users.sql'),
('005_update_18_stations_batch.sql'),
('006_update_unique_index_product.sql'),
('007_seed_default_admin.sql')
ON DUPLICATE KEY UPDATE applied_at=NOW();
