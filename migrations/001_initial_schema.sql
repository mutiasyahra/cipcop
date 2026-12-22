-- Migrasi 001: Skema Database CIP/COP Line RIA (MySQL 8.4+ / MariaDB Kompatibel)
-- Engine: InnoDB, Charset: utf8mb4

CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(64) PRIMARY KEY,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS master_station (
  id VARCHAR(64) PRIMARY KEY,
  nama VARCHAR(128) NOT NULL,
  kategori VARCHAR(16) NOT NULL,
  periodic VARCHAR(32) NOT NULL,
  kontak_produk TINYINT(1) DEFAULT 1,
  satuan VARCHAR(32) DEFAULT 'CFU/mL',
  aktif TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS alias_station (
  alias VARCHAR(128) PRIMARY KEY,
  station_id VARCHAR(64) NOT NULL,
  CONSTRAINT fk_alias_station FOREIGN KEY (station_id) REFERENCES master_station(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS personil (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(128) NOT NULL UNIQUE,
  peran VARCHAR(32) DEFAULT 'pic',
  aktif TINYINT(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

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
  waktu_mulai TIME NULL,
  waktu_selesai TIME NULL,
  durasi_aktual DECIMAL(10,2) NULL,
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
  UNIQUE KEY uix_station_tgl_shift_aktif (station_id, tanggal, shift, aktif_key),
  CONSTRAINT fk_sanitasi_station FOREIGN KEY (station_id) REFERENCES master_station(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS audit_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  waktu TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  aksi VARCHAR(32) NOT NULL,
  record_id INT NULL,
  nilai_lama JSON NULL,
  nilai_baru JSON NULL,
  dilakukan_oleh VARCHAR(128) DEFAULT 'system'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
