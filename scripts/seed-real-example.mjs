/**
 * scripts/seed-real-example.mjs
 * Data contoh realistis Line RIA — menggambarkan semua fitur dashboard:
 * - Batch (multiple per hari saat ganti produk/varian)
 * - Week (deep clean mingguan sabtu malam)
 * - Month (CIP besar tangki bulanan AT 623/624)
 * - Mix In Spec, Out Spec, dan situasi hampir OVERDUE
 *
 * Jalankan: node scripts/seed-real-example.mjs
 */

import mysql from "mysql2/promise";

function weekPabrik(tgl) {
  const d = new Date(tgl + "T00:00:00");
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const iso = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return Math.max(1, iso - 1);
}

function hitungDurasi(mulai, selesai) {
  if (!mulai || !selesai) return null;
  const [sh, sm] = mulai.split(":").map(Number);
  const [eh, em] = selesai.split(":").map(Number);
  let d = (eh * 60 + em) - (sh * 60 + sm);
  if (d < 0) d += 1440; // melewati tengah malam
  return d;
}

const records = [
  // ======================================================
  // BATCH: Line 531 (CIP) — CIP tiap ganti produk/batch
  // Senin s/d Selasa: 3 batch Choc Rock Bar, lalu ganti Kul Kul
  // ======================================================
  {
    tgl: "2026-10-05", shift: 1,
    product: "Choc Rock Bar (Batch-01)",
    station: "Line531", tpc: 12, pic: "Andi Saputra", spv: "Budi Hartono",
    mulai: "06:10", selesai: "06:45",
    note: "Batch pertama Senin pagi, CIP sebelum mulai produksi"
  },
  {
    tgl: "2026-10-05", shift: 2,
    product: "Choc Rock Bar (Batch-02)",
    station: "Line531", tpc: 18, pic: "Andi Saputra", spv: "Budi Hartono",
    mulai: "14:05", selesai: "14:40",
    note: "Ganti batch produk yang sama, tetap harus CIP dulu"
  },
  {
    tgl: "2026-10-06", shift: 1,
    product: "Kul Kul Fruity (Batch-01)",
    station: "Line531", tpc: 9, pic: "Sari Dewi", spv: "Budi Hartono",
    mulai: "06:00", selesai: "06:35",
    note: "GANTI VARIAN: dari Choc ke Fruity, wajib CIP total"
  },
  {
    tgl: "2026-10-07", shift: 1,
    product: "Kul Kul Fruity (Batch-02)",
    station: "Line531", tpc: 25, pic: "Sari Dewi", spv: "Budi Hartono",
    mulai: "06:15", selesai: "06:50",
    note: "Lanjut Kul Kul batch ke-2"
  },

  // ======================================================
  // BATCH: Line 532 (CIP) — salah satu Out Spec!
  // ======================================================
  {
    tgl: "2026-10-06", shift: 2,
    product: "Choc Rock Bar (Batch-01)",
    station: "Line532", tpc: 15, pic: "Rudi Santoso", spv: "Budi Hartono",
    mulai: "14:10", selesai: "14:50",
    note: "In Spec, normal"
  },
  {
    tgl: "2026-10-08", shift: 1,
    product: "Vanilla Soft (Batch-01)",
    station: "Line532", tpc: 220, pic: "Rudi Santoso", spv: "Budi Hartono",
    mulai: "06:05", selesai: "06:45",
    note: "OUT SPEC! TPC 220 > 200. SPV harus re-CIP sebelum produksi."
  },

  // ======================================================
  // BATCH: Line 518 (CIP)
  // ======================================================
  {
    tgl: "2026-10-07", shift: 3,
    product: "Choc Rock Bar (Batch-01)",
    station: "Line518", tpc: 8, pic: "Hendra Wijaya", spv: "Wati Susanti",
    mulai: "22:00", selesai: "22:40",
    note: "Shift malam, CIP sebelum produksi shift 3"
  },
  {
    tgl: "2026-10-09", shift: 1,
    product: "Kul Kul Fruity (Batch-01)",
    station: "Line518", tpc: 11, pic: "Hendra Wijaya", spv: "Wati Susanti",
    mulai: "06:20", selesai: "07:00",
    note: "Ganti ke Fruity, CIP pagi"
  },

  // ======================================================
  // BATCH: AT 623 (CIP) — Tangki Ageing Mix
  // Monthly tapi dicatat per batch produksi
  // ======================================================
  {
    tgl: "2026-10-05", shift: 2,
    product: "Mix Ice Cream Base",
    station: "AT623", tpc: 14, pic: "Dewi Rahayu", spv: "Budi Hartono",
    mulai: "14:00", selesai: "16:30",
    note: "CIP rutin tangki ageing, proses 2.5 jam karena volume besar"
  },

  // ======================================================
  // BATCH: AT 624 (CIP) — Tangki Ageing ke-2
  // ======================================================
  {
    tgl: "2026-10-05", shift: 2,
    product: "Mix Ice Cream Base",
    station: "AT624", tpc: 19, pic: "Dewi Rahayu", spv: "Budi Hartono",
    mulai: "14:00", selesai: "16:30",
    note: "Dikerjakan bersamaan dengan AT623, 2 orang"
  },

  // ======================================================
  // BATCH: Filler Unit (COP) — Bongkar, rendam, swab
  // ======================================================
  {
    tgl: "2026-10-06", shift: 1,
    product: "Kul Kul Fruity",
    station: "Filler", tpc: 5, pic: "Tono Prabowo", spv: "Wati Susanti",
    mulai: "06:30", selesai: "07:00",
    note: "Bongkar nozzle filler, rendam NaOH, bilas, swab. Hasil sangat bersih!"
  },
  {
    tgl: "2026-10-09", shift: 2,
    product: "Choc Rock Bar",
    station: "Filler", tpc: 45, pic: "Tono Prabowo", spv: "Wati Susanti",
    mulai: "14:20", selesai: "14:55",
    note: "In Spec, normal setelah ganti produk"
  },

  // ======================================================
  // BATCH: Depositor Product (COP) — OUT SPEC → re-CIP → clean
  // ======================================================
  {
    tgl: "2026-10-07", shift: 1,
    product: "Kul Kul Fruity",
    station: "DepositorProduct", tpc: 230, pic: "Tono Prabowo", spv: "Wati Susanti",
    mulai: "06:40", selesai: "07:15",
    note: "OUT SPEC 230 CFU/swab! SPV perintahkan re-COP segera. Produksi ditahan."
  },
  {
    tgl: "2026-10-10", shift: 1,
    product: "Choc Rock Bar",
    station: "DepositorProduct", tpc: 38, pic: "Sari Dewi", spv: "Wati Susanti",
    mulai: "07:00", selesai: "07:35",
    note: "Setelah re-COP, hasil 38 CFU/swab. In Spec, produksi lanjut."
  },

  // ======================================================
  // BATCH: Final Extractor (COP)
  // ======================================================
  {
    tgl: "2026-10-08", shift: 2,
    product: "Kul Kul Fruity",
    station: "FinalExtractor", tpc: 20, pic: "Hendra Wijaya", spv: "Budi Hartono",
    mulai: "14:30", selesai: "15:00",
    note: "In Spec, bongkar extractor, rendam, swab"
  },

  // ======================================================
  // WEEK: Mould Line (COP) — Setiap Sabtu malam/Minggu dini hari
  // 3 minggu data: Week 38, 39, 40
  // Terakhir 06 Okt → due 13 Okt (hari ini! H-0)
  // ======================================================
  {
    tgl: "2026-09-22", shift: 3,
    product: "-",
    station: "MouldLine", tpc: 28, pic: "Sari Dewi", spv: "Budi Hartono",
    mulai: "22:00", selesai: "01:00",
    note: "Deep clean mingguan Mould Line - Week 38"
  },
  {
    tgl: "2026-09-29", shift: 3,
    product: "-",
    station: "MouldLine", tpc: 35, pic: "Sari Dewi", spv: "Budi Hartono",
    mulai: "22:00", selesai: "01:00",
    note: "Deep clean mingguan Mould Line - Week 39"
  },
  {
    tgl: "2026-10-06", shift: 3,
    product: "-",
    station: "MouldLine", tpc: 22, pic: "Sari Dewi", spv: "Budi Hartono",
    mulai: "22:00", selesai: "01:00",
    note: "Deep clean mingguan - Week 40. Due berikutnya: 13 Okt (hari ini!)"
  },

  // ======================================================
  // WEEK: Tangki Chocolate (COP) — OUT SPEC terakhir!
  // Terakhir 06 Okt → due 13 Okt
  // ======================================================
  {
    tgl: "2026-09-22", shift: 3,
    product: "-",
    station: "TangkiChocolate", tpc: 41, pic: "Andi Saputra", spv: "Wati Susanti",
    mulai: "21:30", selesai: "00:30",
    note: "Clean mingguan - Week 38"
  },
  {
    tgl: "2026-09-29", shift: 3,
    product: "-",
    station: "TangkiChocolate", tpc: 55, pic: "Andi Saputra", spv: "Wati Susanti",
    mulai: "21:30", selesai: "00:30",
    note: "Clean mingguan - Week 39"
  },
  {
    tgl: "2026-10-06", shift: 3,
    product: "-",
    station: "TangkiChocolate", tpc: 310, pic: "Andi Saputra", spv: "Wati Susanti",
    mulai: "21:30", selesai: "00:30",
    note: "OUT SPEC! 310 CFU/swab - coklat sisa mengeras, perlu re-clean. Due 13 Okt."
  },

  // ======================================================
  // WEEK: Baking Chocolate (COP)
  // ======================================================
  {
    tgl: "2026-09-29", shift: 3,
    product: "-",
    station: "BakingChocolate", tpc: 62, pic: "Rudi Santoso", spv: "Budi Hartono",
    mulai: "22:00", selesai: "01:00",
    note: "Clean mingguan - Week 39"
  },
  {
    tgl: "2026-10-06", shift: 3,
    product: "-",
    station: "BakingChocolate", tpc: 48, pic: "Rudi Santoso", spv: "Budi Hartono",
    mulai: "22:00", selesai: "01:00",
    note: "Clean mingguan - Week 40. Due 13 Okt."
  },

  // ======================================================
  // WEEK: Stick Inserter (COP)
  // ======================================================
  {
    tgl: "2026-09-29", shift: 3,
    product: "-",
    station: "StickInserter", tpc: 33, pic: "Dewi Rahayu", spv: "Wati Susanti",
    mulai: "22:30", selesai: "01:30",
    note: "Clean mingguan - Week 39"
  },
  {
    tgl: "2026-10-06", shift: 3,
    product: "-",
    station: "StickInserter", tpc: 29, pic: "Dewi Rahayu", spv: "Wati Susanti",
    mulai: "22:30", selesai: "01:30",
    note: "Clean mingguan - Week 40. Due 13 Okt."
  },

  // ======================================================
  // WEEK: Output Freezer (COP) — mepet batas!
  // ======================================================
  {
    tgl: "2026-09-29", shift: 3,
    product: "-",
    station: "OutputFreezer", tpc: 95, pic: "Tono Prabowo", spv: "Budi Hartono",
    mulai: "23:00", selesai: "02:00",
    note: "Clean mingguan - Week 39"
  },
  {
    tgl: "2026-10-06", shift: 3,
    product: "-",
    station: "OutputFreezer", tpc: 180, pic: "Tono Prabowo", spv: "Budi Hartono",
    mulai: "23:00", selesai: "02:00",
    note: "In Spec tapi tinggi 180! Mepet batas 200. Due 13 Okt. Pantau!"
  },

  // ======================================================
  // WEEK: Fruit Feeder (COP)
  // ======================================================
  {
    tgl: "2026-10-06", shift: 3,
    product: "-",
    station: "FruitFeeder", tpc: 15, pic: "Hendra Wijaya", spv: "Wati Susanti",
    mulai: "22:00", selesai: "01:00",
    note: "Clean mingguan - Week 40. Due 13 Okt."
  },
];

async function main() {
  const conn = await mysql.createConnection({
    host: "127.0.0.1", port: 3306, user: "root", password: "", database: "cip_cop_db"
  });

  let inserted = 0, skipped = 0;

  for (const r of records) {
    const [dup] = await conn.execute(
      "SELECT id FROM sanitasi_records WHERE station_id=? AND tanggal=? AND shift=? AND deleted_at IS NULL",
      [r.station, r.tgl, r.shift]
    );
    if (dup.length > 0) {
      console.log(`  SKIP duplikat: ${r.station} ${r.tgl} Shift ${r.shift}`);
      skipped++;
      continue;
    }

    const status = r.tpc <= 200 ? "In Spec" : "Out Spec";
    const wp = weekPabrik(r.tgl);
    const durasi = hitungDurasi(r.mulai, r.selesai);

    await conn.execute(
      `INSERT INTO sanitasi_records
         (tanggal, shift, product, station_id, standar, result_tpc, nilai_asli, status,
          pic, spv, waktu_mulai, waktu_selesai, durasi_aktual, week_pabrik, sumber, created_at, updated_at)
       VALUES (?,?,?,?,200,?,?,?,?,?,?,?,?,?,'form',NOW(),NOW())`,
      [r.tgl, r.shift, r.product, r.station, r.tpc, String(r.tpc), status,
       r.pic, r.spv, r.mulai || null, r.selesai || null, durasi, wp]
    );

    const label = r.tpc > 200 ? "⚠️ OUT SPEC" : "✅ In Spec";
    console.log(`  ${label}  ${r.station.padEnd(20)} ${r.tgl} Shift${r.shift}  TPC=${r.tpc}  [${r.note.slice(0, 50)}]`);
    inserted++;
  }

  const [total] = await conn.execute("SELECT COUNT(*) as cnt FROM sanitasi_records WHERE deleted_at IS NULL");
  console.log(`\nSelesai! Inserted: ${inserted} | Skipped: ${skipped} | Total aktif di DB: ${total[0].cnt}`);

  await conn.end();
}

main().catch(console.error);
