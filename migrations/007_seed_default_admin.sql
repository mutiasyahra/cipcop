INSERT INTO users (username, password_hash, nama_tampil, aktif, created_at)
VALUES ('admin', '$2b$10$sqFpn3WiZeKoMZdLqBD71.gj1FByebxXYKVI6DCsNJgtzPqc8kITe', 'Admin Line RIA', 1, NOW())
ON DUPLICATE KEY UPDATE 
  password_hash = VALUES(password_hash),
  nama_tampil = VALUES(nama_tampil),
  aktif = 1;
