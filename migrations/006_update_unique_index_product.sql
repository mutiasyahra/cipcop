-- Migration 006: Update unique index to include product
-- Memungkinkan beberapa produk berbeda disanitasi pada station dan shift yang sama

ALTER TABLE sanitasi_records DROP INDEX uix_station_tgl_shift_aktif;
ALTER TABLE sanitasi_records ADD UNIQUE INDEX uix_station_tgl_shift_aktif (station_id, tanggal, shift, product, aktif_key);
