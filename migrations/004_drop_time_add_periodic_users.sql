-- Migrasi 004: Hapus waktu & durasi, tambah periodic & before manual, mulai_dipantau, tabel users & login_attempts

-- 1. Hapus waktu_mulai, waktu_selesai, durasi_aktual dari sanitasi_records
ALTER TABLE sanitasi_records
  DROP COLUMN waktu_mulai,
  DROP COLUMN waktu_selesai,
  DROP COLUMN durasi_aktual;

-- 2. Tambah kolom periodic per catatan sanitasi dan isi catatan lama dari master_station
ALTER TABLE sanitasi_records
  ADD COLUMN periodic VARCHAR(32) NOT NULL DEFAULT 'Batch';

UPDATE sanitasi_records r
  JOIN master_station ms ON ms.id = r.station_id
  SET r.periodic = ms.periodic;

-- 3. Tambah kolom before_manual dan before_manual_teks
ALTER TABLE sanitasi_records
  ADD COLUMN before_manual DECIMAL(10,2) NULL,
  ADD COLUMN before_manual_teks VARCHAR(64) NULL;

-- 4. Tambah kolom mulai_dipantau pada master_station dan isi nilai awal
ALTER TABLE master_station
  ADD COLUMN mulai_dipantau DATE NULL;

UPDATE master_station ms
  SET ms.mulai_dipantau = COALESCE(
    (SELECT MIN(tanggal) FROM sanitasi_records WHERE station_id = ms.id AND deleted_at IS NULL),
    CURDATE()
  );

-- 5. Buat tabel users untuk login admin
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(64) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  nama_tampil VARCHAR(128) NOT NULL,
  aktif TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Buat tabel login_attempts untuk rate limiting in-database
CREATE TABLE IF NOT EXISTS login_attempts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ip VARCHAR(64) NOT NULL,
  username VARCHAR(64) NOT NULL,
  success TINYINT(1) NOT NULL DEFAULT 0,
  attempted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ip_user_time (ip, username, attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Perlebar record_id pada audit_log agar dapat menyimpan station_id / user string
ALTER TABLE audit_log
  MODIFY COLUMN record_id VARCHAR(64) NULL;
