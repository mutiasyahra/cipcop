-- Migrasi 002: Sesuaikan tipe data sanitasi_records ke DATE, TIME, DECIMAL, dan tambah generated column aktif_key

ALTER TABLE sanitasi_records
  ADD COLUMN aktif_key TINYINT GENERATED ALWAYS AS (IF(deleted_at IS NULL, 1, NULL)) STORED;

ALTER TABLE sanitasi_records
  MODIFY COLUMN tanggal DATE NOT NULL;

ALTER TABLE sanitasi_records
  MODIFY COLUMN waktu_mulai TIME NULL,
  MODIFY COLUMN waktu_selesai TIME NULL;

ALTER TABLE sanitasi_records
  MODIFY COLUMN standar DECIMAL(10,2) NOT NULL DEFAULT 200.00,
  MODIFY COLUMN result_tpc DECIMAL(10,2) NULL,
  MODIFY COLUMN durasi_aktual DECIMAL(10,2) NULL;

ALTER TABLE sanitasi_records
  ADD INDEX idx_station_tanggal (station_id, tanggal),
  ADD INDEX idx_week_pabrik (week_pabrik);

ALTER TABLE sanitasi_records
  ADD UNIQUE KEY uix_station_tgl_shift_aktif (station_id, tanggal, shift, aktif_key);
