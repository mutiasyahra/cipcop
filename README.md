# 🏭 CIP/COP Control Tower Dashboard - Line RIA

Sistem Monitoring dan Manajemen Kepatuhan Sanitasi CIP (Cleaning-In-Place) & COP (Cleaning-Out-of-Place) untuk Lini Produksi RIA.

Dibangun dengan **Next.js 16**, **React 19**, **Tailwind CSS 4**, **Chart.js**, dan arsitektur database **Dual-Engine (Lokal SQLite & Cloud Aiven PostgreSQL Ready)**.

---

## 🚀 Cara Menjalankan Proyek

1. **Jalankan Development Server**:
   ```bash
   npm run dev
   ```
2. Buka browser Anda di [http://localhost:3000](http://localhost:3000).

---

## 🗄️ Konfigurasi Database

Sistem menggunakan **MySQL / MariaDB (Laragon Local)** via `mysql2/promise` connection pool.

### Pengaturan Lokal (Laragon):
1. Pastikan service MySQL di Laragon aktif (port 3306).
2. Di `.env.local`:
   ```env
   DATABASE_URL=mysql://root:@127.0.0.1:3306/cip_cop_db
   ADMIN_KEY=ganti-dengan-key-rahasia
   TZ=Asia/Jakarta
   ```
3. Jalankan migrasi tabel:
   ```bash
   npm run migrate
   ```
4. Seeding dummy lokal (opsional khusus pengujian lokal):
   ```bash
   npm run seed:dummy
   ```

### ☁️ Catatan Deploy ke Hosting / Cloud (misal Vercel / Railway / Cloud VM):
Database Laragon hanya berjalan di komputer lokal (`localhost:3306`).
Jika aplikasi dideploy ke hosting publik (seperti Vercel atau VPS), sediakan MySQL/MariaDB yang dapat diakses internet (misal PlanetScale, Aiven MySQL, AWS RDS, atau VPS MySQL publik).
Karena kode aplikasi sepenuhnya membaca koneksi dari environment variable `DATABASE_URL`, pemindahan ke database cloud cukup dilakukan dengan **mengganti nilai `DATABASE_URL`** di dashboard provider hosting Anda, tanpa perlu mengubah kode sumber.

---

## 📖 Dokumentasi Lengkap

Untuk melihat dokumentasi arsitektur, daftar lengkap fitur, endpoint API, dan panduan langkah selanjutnya, silakan baca:
👉 **[DOKUMENTASI_SISTEM.md](./DOKUMENTASI_SISTEM.md)**
