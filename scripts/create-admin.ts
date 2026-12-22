/**
 * scripts/create-admin.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Script CLI interaktif untuk membuat atau mereset akun Admin.
 * Dijalankan via: `npm run create-admin`
 * 
 * Aturan:
 * - Password minimal 10 karakter
 * - Dapat digunakan untuk reset password user admin yang sudah ada
 * - Tidak mencetak password atau hash di log
 * ─────────────────────────────────────────────────────────────────────────────
 */

import readline from "readline";
import bcrypt from "bcryptjs";
import mysql from "mysql2/promise";

function askQuestion(rl: readline.Interface, query: string, hideInput = false): Promise<string> {
  return new Promise((resolve) => {
    if (!hideInput) {
      rl.question(query, (ans) => resolve(ans.trim()));
    } else {
      process.stdout.write(query);
      const stdin = process.stdin;
      const isRaw = stdin.isRaw;
      stdin.setRawMode(true);
      stdin.resume();

      let input = "";
      const onData = (char: Buffer) => {
        const c = char.toString("utf8");
        if (c === "\n" || c === "\r" || c === "\u0004") {
          stdin.setRawMode(isRaw);
          stdin.removeListener("data", onData);
          process.stdout.write("\n");
          resolve(input.trim());
        } else if (c === "\u0003") {
          // Ctrl+C
          process.exit(1);
        } else if (c === "\u0008" || c === "\x7f") {
          // Backspace
          if (input.length > 0) {
            input = input.slice(0, -1);
            process.stdout.write("\b \b");
          }
        } else {
          input += c;
          process.stdout.write("*");
        }
      };
      stdin.on("data", onData);
    }
  });
}

async function main() {
  const url = process.env.DATABASE_URL?.trim() || "mysql://root:@127.0.0.1:3306/cip_cop_db";
  const isLocal = url.includes("127.0.0.1") || url.includes("localhost");
  const pool = mysql.createPool({
    uri: url,
    timezone: "+07:00",
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
  });

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log("\n==========================================");
  console.log("   MANAJEMEN ADMIN DASHBOARD CIP/COP RIA  ");
  console.log("==========================================\n");

  try {
    const username = await askQuestion(rl, "Masukkan Username Admin: ");
    if (!username || username.length < 3) {
      console.error("❌ Username minimal 3 karakter.");
      process.exit(1);
    }

    const [existing]: any = await pool.query(
      "SELECT id, username, nama_tampil FROM users WHERE username = ?",
      [username]
    );

    let isReset = false;
    let namaTampil = "";

    if (existing.length > 0) {
      console.log(`ℹ️  User '${username}' sudah terdaftar (${existing[0].nama_tampil}).`);
      const confirm = await askQuestion(rl, "Apakah Anda ingin mereset password akun ini? (y/n): ");
      if (confirm.toLowerCase() !== "y" && confirm.toLowerCase() !== "yes") {
        console.log("Operasi dibatalkan.");
        process.exit(0);
      }
      isReset = true;
      namaTampil = existing[0].nama_tampil;
      const updateNama = await askQuestion(
        rl,
        `Ubah Nama Tampil? [Tekan Enter untuk tetap '${namaTampil}']: `
      );
      if (updateNama) namaTampil = updateNama;
    } else {
      namaTampil = await askQuestion(rl, "Masukkan Nama Tampil (contoh: Administrator QA): ");
      if (!namaTampil) namaTampil = username;
    }

    let password = "";
    while (true) {
      password = await askQuestion(rl, "Masukkan Password (minimal 10 karakter): ", true);
      if (password.length < 10) {
        console.log("❌ Password terlalu pendek! Wajib minimal 10 karakter.");
        continue;
      }
      const confirmPass = await askQuestion(rl, "Konfirmasi Password: ", true);
      if (password !== confirmPass) {
        console.log("❌ Password konfirmasi tidak cocok, silakan coba lagi.\n");
        continue;
      }
      break;
    }

    const hash = await bcrypt.hash(password, 10);

    if (isReset) {
      await pool.query(
        "UPDATE users SET password_hash = ?, nama_tampil = ?, aktif = 1, updated_at = NOW() WHERE username = ?",
        [hash, namaTampil, username]
      );
      await pool.query(
        "INSERT INTO audit_log (waktu, aksi, record_id, nilai_baru, dilakukan_oleh) VALUES (NOW(), 'RESET_ADMIN_PASSWORD', ?, ?, 'cli_admin')",
        [existing[0].id, JSON.stringify({ username, namaTampil })]
      );
      console.log(`\n✅ Password untuk admin '${username}' berhasil diperbarui!`);
    } else {
      const [res]: any = await pool.query(
        "INSERT INTO users (username, password_hash, nama_tampil, aktif, created_at) VALUES (?, ?, ?, 1, NOW())",
        [username, hash, namaTampil]
      );
      await pool.query(
        "INSERT INTO audit_log (waktu, aksi, record_id, nilai_baru, dilakukan_oleh) VALUES (NOW(), 'CREATE_ADMIN', ?, ?, 'cli_admin')",
        [res.insertId, JSON.stringify({ username, namaTampil })]
      );
      console.log(`\n🎉 Admin baru '${username}' (${namaTampil}) berhasil dibuat!`);
    }

    console.log("Selesai. Anda sekarang dapat login melalui Dashboard.\n");
  } catch (err: any) {
    console.error("❌ Terjadi kesalahan:", err.message || err);
  } finally {
    rl.close();
    await pool.end();
  }
}

main();
