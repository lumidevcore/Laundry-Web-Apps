import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import "dotenv/config";

const SIMPAN = 14; // jumlah file cadangan terbaru yang disimpan

const folder = join(dirname(fileURLToPath(import.meta.url)), "..", "backups");
mkdirSync(folder, { recursive: true });

const url = new URL(process.env.DATABASE_URL);
const db = url.pathname.slice(1);
const pad = (n) => String(n).padStart(2, "0");
const d = new Date();
const stempel = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
const berkas = join(folder, `${db}_${stempel}.sql`);

const exe = process.platform === "win32" ? "pg_dump.exe" : "pg_dump";
const perintah = process.env.PG_BIN ? join(process.env.PG_BIN, exe) : exe;

execFile(
  perintah,
  ["-h", url.hostname, "-p", url.port || "5432", "-U", decodeURIComponent(url.username),
   "-d", db, "--no-owner", "-f", berkas],
  { env: { ...process.env, PGPASSWORD: decodeURIComponent(url.password) } },
  (err, _out, stderr) => {
    if (err) {
      if (existsSync(berkas)) unlinkSync(berkas); // buang file setengah jadi
      if (err.code === "ENOENT")
        console.error("pg_dump tidak ditemukan. Isi PG_BIN di file .env dengan folder bin PostgreSQL.");
      else console.error("Backup gagal:", stderr || err.message);
      process.exit(1);
    }

    const kb = Math.round(statSync(berkas).size / 1024);
    console.log(`Backup berhasil: ${berkas} (${kb} KB)`);

    // Rotasi: hapus cadangan lama, sisakan yang terbaru
    const daftar = readdirSync(folder)
      .filter((f) => f.startsWith(`${db}_`) && f.endsWith(".sql"))
      .sort()
      .reverse();
    daftar.slice(SIMPAN).forEach((f) => {
      unlinkSync(join(folder, f));
      console.log(`Cadangan lama dihapus: ${f}`);
    });
  }
);