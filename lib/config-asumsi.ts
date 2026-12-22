/**
 * lib/config-asumsi.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * SATU FILE PUSAT untuk semua asumsi sementara yang menunggu konfirmasi QA/Produksi.
 * Setiap asumsi diberi kode (A1, A2, …) sesuai spesifikasi proyek CIP/COP Line Alpha.
 * Ubah nilai di sini — tidak perlu menyentuh file lain.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/**
 * A1. Satuan TPC per kategori station.
 * - CIP  : diukur dari sampel cairan sirkulasi  → satuan CFU/mL
 * - COP  : diukur dari swab permukaan kontak     → satuan CFU/swab
 */
export const SATUAN_KATEGORI: Record<"CIP" | "COP", string> = {
  CIP: "CFU/mL",
  COP: "CFU/swab",
};

/**
 * A2. Standar batas maksimum TPC default jika tidak ada override per station.
 */
export const DEFAULT_STD_TPC = 200;

export const DEFAULT_PIC_LIST = [
  "Dodik",
  "Ispa",
  "Iyus",
  "Iin",
  "Andriana",
  "Irfan F",
  "Deri",
  "Firmansyah",
  "Budi",
  "Wahyu",
  "Yanda",
  "Suryono",
  "Urip",
  "Margono",
  "Wardoyo",
  // ── Line Beta & Line Gamma ──
  "Firman",
  "Yanto",
  "Anwar",
  "Zaenal",
  "Hilman",
];

export const DEFAULT_SPV_LIST = [
  "Satim",
  "Haeruman",
  "Bayu",
  "Partono",
  "Moga",
  "Parman",
];

/**
 * A3. Periodic menentukan frekuensi pembersihan (Batch / Week / Month).
 */
export const PERIODIC_LABELS: Record<string, string> = {
  Batch: "Batch (Selesai Batch)",
  Week: "Week Pabrik (Mingguan)",
  Month: "Month (Bulanan)",
};

/**
 * A4. Logika Top 10 pada panel Overview (dihitung HANYA dari nilai AFTER/Result).
 *
 * Top 10 IN SPEC (station paling bersih/konsisten):
 *   - Hanya station yang TIDAK memiliki catatan Out Spec di periode filter.
 *   - Urutan: rata-rata hasil TPC terendah → jika sama, jumlah catatan terbanyak.
 *   - Station tanpa catatan sama sekali tidak ditampilkan.
 *
 * Top 10 OUT SPEC (station bermasalah):
 *   - Hanya station yang memiliki minimal 1 catatan Out Spec di periode filter.
 *   - Urutan: jumlah catatan Out Spec terbanyak → jika sama, rata-rata hasil tertinggi.
 *   - Jika tidak ada Out Spec sama sekali: tampilkan teks "Tidak ada Out Spec".
 */
export const TOP10_CONFIG = {
  maxRows: 10,
  inSpec: {
    primarySort: "avg_tpc_asc" as const,
    tieBreak: "count_desc" as const,
  },
  outSpec: {
    primarySort: "out_count_desc" as const,
    tieBreak: "avg_tpc_desc" as const,
  },
};

/**
 * A5. Kalender Operasional Line Alpha 2026:
 * Week 1 = 1-11 Januari; mulai 12 Januari minggu berjalan Senin-Minggu.
 * Week 26 = 29-30 Juni; Week 27 = 1-12 Juli.
 * Contoh: 1 Maret 2026 = Week Pabrik 8 dan 2 Maret = Week 9.
 * Tahun selain 2026 menggunakan ISO Week - 1.
 */
export const WEEK_PABRIK_OFFSET = -1;

/**
 * A6. Overdue/Early Warning hanya untuk catatan berperiodic Week/Month.
 * - Jatuh tempo = tanggal acuan + 7 hari (Week) atau + 30 hari (Month).
 * - Tanggal acuan = tanggal catatan Week/Month terakhir station tersebut.
 * - Bila belum ada catatan: tanggal acuan = mulai_dipantau (master_station).
 *   * Jika mulai_dipantau + interval sudah lewat = Overdue ("Belum pernah dicatat sejak <tanggal>").
 *   * Jika belum lewat = "Belum ada data" (netral, "Jadwal pertama: <tanggal>").
 * - Batch TIDAK PERNAH Overdue.
 * - Early Warning: H-1 s/d H-3 (sisa hari jatuh tempo antara 1-3 hari), Due Today = H-0.
 */
export const OVERDUE_CONFIG = {
  weekDays: 7, // hari interval untuk periodic "Week"
  monthDays: 30, // hari interval untuk periodic "Month"
  warningHorizonDays: 3, // H-1 s/d H-3 = Early Warning
  warningDaysWindow: 3, // alias
  excludePeriodicFromOverdue: ["Batch"] as string[],
};

/**
 * A7. Rincian harian menampilkan nilai tertinggi per station per hari; hanya satu Week terbuka sekaligus.
 */
export const RINCIAN_HARIAN_CONFIG = {
  maxRecordsPerDayInitial: 20,
  maxWeeksOverview: 12,
};

/**
 * A8. Result = nilai AFTER.
 * BEFORE = After catatan Batch sebelumnya di station yang sama (salinan otomatis),
 * bisa di-override manual admin (before_manual).
 * Status In/Out Spec, rata-rata, Top 10, dan Insight dihitung dari AFTER saja.
 */
export const BEFORE_AFTER_CONFIG = {
  calculatedFromAfterOnly: true,
};

/**
 * A9. Hak akses input baru (INPUT_BUTUH_LOGIN).
 * - true : input catatan baru memerlukan login admin.
 * - false: input catatan baru terbuka umum, tapi edit/hapus/import/Kelola Station/Before manual tetap butuh login.
 */
export const INPUT_BUTUH_LOGIN = false;

/**
 * A10. Keamanan Sesi & Rate Limiting Login.
 * - Sesi login: 8 jam (28800 detik).
 * - Rate limit: Maksimal 5 percobaan login gagal per 15 menit per IP+username.
 */
export const AUTH_CONFIG = {
  sessionDurationHours: 8,
  sessionDurationSeconds: 8 * 60 * 60,
  maxFailedAttempts: 5,
  windowMinutes: 15,
  cookieName: "cip_cop_session",
  minSecretLength: 32,
};

/**
 * Nilai tekstual yang dianggap "Perlu Tinjauan" (bukan angka numerik).
 * Disimpan di kolom nilai_asli, result_tpc = NULL, status = "Perlu Tinjauan".
 */
export const NILAI_PERLU_TINJAUAN: string[] = [
  "TNTC",
  "<10",
  "< 10",
  "TNTC/mL",
  "TNTC/swab",
];

export const BULK_IMPORT_BATCH_SIZE = 500;
export const MAX_REQUEST_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
