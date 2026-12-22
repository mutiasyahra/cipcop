-- Migration 003: Tambah kolom aktif pada tabel personil
-- Catatan: Kolom ini mungkin sudah ada jika ditambahkan secara manual.
-- Jika error "Duplicate column name 'aktif'" diabaikan oleh migrate runner, tidak apa-apa.
ALTER TABLE personil ADD COLUMN aktif TINYINT(1) NOT NULL DEFAULT 1;

