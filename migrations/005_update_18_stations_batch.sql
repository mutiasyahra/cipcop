-- Migrasi 005: Daftarkan 18 Station Line RIA (8 CIP & 10 COP) dengan Default Periodic 'Batch'
-- Data lama dipertahankan, hanya memperbarui master station dan menambahkan alias baru.

-- 1. Upsert 18 Master Station
INSERT INTO master_station (id, nama, kategori, periodic, kontak_produk, satuan, aktif, mulai_dipantau)
VALUES
  ('AT623', 'AT 623', 'CIP', 'Batch', 1, 'CFU/mL', 1, CURDATE()),
  ('AT624', 'AT 624', 'CIP', 'Batch', 1, 'CFU/mL', 1, CURDATE()),
  ('AT625', 'AT 625', 'CIP', 'Batch', 1, 'CFU/mL', 1, CURDATE()),
  ('AT626', 'AT 626', 'CIP', 'Batch', 1, 'CFU/mL', 1, CURDATE()),
  ('AT504', 'AT 504', 'CIP', 'Batch', 1, 'CFU/mL', 1, CURDATE()),
  ('Line531', 'Line 531', 'CIP', 'Batch', 1, 'CFU/mL', 1, CURDATE()),
  ('Line532', 'Line 532', 'CIP', 'Batch', 1, 'CFU/mL', 1, CURDATE()),
  ('Line518', 'Line 518', 'CIP', 'Batch', 1, 'CFU/mL', 1, CURDATE()),
  ('Filler', 'Filler', 'COP', 'Batch', 1, 'CFU/swab', 1, CURDATE()),
  ('Mould', 'Mould', 'COP', 'Batch', 1, 'CFU/swab', 1, CURDATE()),
  ('TangkiChocolate', 'Tangki Chocolate', 'COP', 'Batch', 1, 'CFU/swab', 1, CURDATE()),
  ('BakingChocolate', 'Baking Chocolate', 'COP', 'Batch', 1, 'CFU/swab', 1, CURDATE()),
  ('DepositorProduct', 'Depositor Product', 'COP', 'Batch', 1, 'CFU/swab', 1, CURDATE()),
  ('StickInserter', 'Stick Inserter', 'COP', 'Batch', 1, 'CFU/swab', 1, CURDATE()),
  ('OutputFreezer', 'Output Freezer', 'COP', 'Batch', 1, 'CFU/swab', 1, CURDATE()),
  ('FinalExtractor', 'Final Extractor', 'COP', 'Batch', 1, 'CFU/swab', 1, CURDATE()),
  ('FruitFeeder', 'Fruit Feeder', 'COP', 'Batch', 1, 'CFU/swab', 1, CURDATE()),
  ('WrapperMagazine', 'Wrapper Magazine', 'COP', 'Batch', 1, 'CFU/swab', 1, CURDATE())
ON DUPLICATE KEY UPDATE
  nama = VALUES(nama),
  kategori = VALUES(kategori),
  periodic = VALUES(periodic),
  kontak_produk = VALUES(kontak_produk),
  satuan = VALUES(satuan),
  aktif = VALUES(aktif);

-- 2. Upsert Alias Station Baru
INSERT INTO alias_station (alias, station_id)
VALUES
  ('at625', 'AT625'),
  ('at 625', 'AT625'),
  ('tangki ageing 625', 'AT625'),
  ('at626', 'AT626'),
  ('at 626', 'AT626'),
  ('tangki ageing 626', 'AT626'),
  ('at504', 'AT504'),
  ('at 504', 'AT504'),
  ('tangki ageing 504', 'AT504'),
  ('wrappermagazine', 'WrapperMagazine'),
  ('wrapper magazine', 'WrapperMagazine'),
  ('wrapper', 'WrapperMagazine')
ON DUPLICATE KEY UPDATE
  station_id = VALUES(station_id);
