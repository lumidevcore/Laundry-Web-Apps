import { performance } from "node:perf_hooks";
import { pool } from "./db.js";

const JUMLAH = Number(process.argv[2]) || 5000; // jumlah transaksi sementara
const BATAS_MS = 2000;                          // target NFR-02: kurang dari 2 detik
const ULANG = 5;                                // tiap operasi diukur 5 kali

const iso = (d) => d.toISOString().slice(0, 10);
const bersihkan = () => pool.query("DELETE FROM transaksi WHERE kode_transaksi LIKE 'UJI-%'");

async function ukur(nama, jalankan) {
  const waktu = [];
  for (let i = 0; i < ULANG; i++) {
    const mulai = performance.now();
    await jalankan();
    waktu.push(performance.now() - mulai);
  }
  const rata = waktu.reduce((a, b) => a + b, 0) / waktu.length;
  const maks = Math.max(...waktu);
  return {
    Operasi: nama,
    "Rata-rata (ms)": Math.round(rata),
    "Terlama (ms)": Math.round(maks),
    Hasil: maks < BATAS_MS ? "Lolos" : "LAMBAT",
  };
}

try {
  await bersihkan();

  const p = (await pool.query("SELECT id, nama FROM pelanggan ORDER BY id LIMIT 1")).rows[0];
  const l = (await pool.query("SELECT id FROM layanan ORDER BY id LIMIT 1")).rows[0];
  const u = (await pool.query("SELECT id FROM users ORDER BY id LIMIT 1")).rows[0];
  if (!p || !l || !u) throw new Error("Isi dulu minimal 1 pelanggan dan 1 layanan.");

  await pool.query(
    `INSERT INTO transaksi
       (kode_transaksi, pelanggan_id, user_id, layanan_id, berat_kg, harga_satuan,
        total_biaya, status_pembayaran, status_pengerjaan, tgl_transaksi)
     SELECT 'UJI-' || lpad(g::text, 6, '0'), $1, $2, $3, 3, 8000, 24000,
            CASE WHEN g % 4 = 0 THEN 'Belum Lunas' ELSE 'Lunas' END,
            (ARRAY['Diterima','Dicuci','Dikeringkan','Disetrika','Selesai','Diambil'])[1 + g % 6],
            NOW() - (g % 365) * interval '1 day'
     FROM generate_series(1, $4::int) g`,
    [p.id, u.id, l.id, JUMLAH]
  );

  const { rows: [{ total }] } = await pool.query("SELECT COUNT(*)::int AS total FROM transaksi");
  console.log(`\nIsi tabel transaksi saat pengujian: ${total} baris (termasuk ${JUMLAH} data sementara)\n`);

  const sekarang = new Date();
  const bulanLalu = new Date(sekarang.getTime() - 30 * 86400000);
  const tahunLalu = new Date(sekarang.getTime() - 365 * 86400000);
  const cari = `%${p.nama.slice(0, 3)}%`;

  const hasil = [];

  hasil.push(await ukur("Cari transaksi: nama pelanggan", () =>
    pool.query(
      `SELECT t.id, t.kode_transaksi, pl.nama, ly.nama_layanan, t.total_biaya
       FROM transaksi t JOIN pelanggan pl ON pl.id = t.pelanggan_id JOIN layanan ly ON ly.id = t.layanan_id
       WHERE t.kode_transaksi ILIKE $1 OR pl.nama ILIKE $1
       ORDER BY t.tgl_transaksi DESC, t.id DESC LIMIT 100`, [cari])));

  hasil.push(await ukur("Cari transaksi: kode", () =>
    pool.query(
      `SELECT t.id, t.kode_transaksi, pl.nama FROM transaksi t JOIN pelanggan pl ON pl.id = t.pelanggan_id
       WHERE t.kode_transaksi ILIKE $1 OR pl.nama ILIKE $1 LIMIT 100`, ["%UJI-000042%"])));

  hasil.push(await ukur("Simpan transaksi baru (dibatalkan setelah diukur)", async () => {
    const c = await pool.connect();
    try {
      await c.query("BEGIN");
      await c.query("SELECT pg_advisory_xact_lock(7001)");
      await c.query(
        `SELECT COALESCE(MAX(SUBSTRING(kode_transaksi FROM 14)::int), 0) + 1
         FROM transaksi WHERE kode_transaksi LIKE $1`, ["TRX-20990101-%"]);
      await c.query(
        `INSERT INTO transaksi (kode_transaksi, pelanggan_id, user_id, layanan_id, berat_kg,
                                harga_satuan, total_biaya, status_pembayaran)
         VALUES ('UJI-SIMPAN', $1, $2, $3, 3, 8000, 24000, 'Lunas')`, [p.id, u.id, l.id]);
    } finally {
      await c.query("ROLLBACK");
      c.release();
    }
  }));

  hasil.push(await ukur("Dashboard (hitung status + transaksi terbaru)", async () => {
    await pool.query("SELECT status_pengerjaan, COUNT(*) FROM transaksi GROUP BY status_pengerjaan");
    await pool.query("SELECT COUNT(*) FROM transaksi WHERE tgl_transaksi::date = CURRENT_DATE");
    await pool.query("SELECT COUNT(*) FROM transaksi WHERE status_pembayaran = 'Belum Lunas'");
    await pool.query(
      `SELECT t.id, t.kode_transaksi, pl.nama FROM transaksi t
       JOIN pelanggan pl ON pl.id = t.pelanggan_id ORDER BY t.tgl_transaksi DESC LIMIT 6`);
  }));

  hasil.push(await ukur("Laporan: rekap per hari (30 hari)", () =>
    pool.query(
      `SELECT to_char(d, 'YYYY-MM-DD') AS tgl, COUNT(t.id)::int AS jumlah,
              COALESCE(SUM(t.total_biaya) FILTER (WHERE t.status_pembayaran = 'Lunas'), 0)::float AS pendapatan
       FROM generate_series($1::timestamp, $2::timestamp, interval '1 day') d
       LEFT JOIN transaksi t ON t.tgl_transaksi::date = d::date
       GROUP BY d ORDER BY d`, [iso(bulanLalu), iso(sekarang)])));

  hasil.push(await ukur("Laporan: ringkasan setahun", () =>
    pool.query(
      `SELECT COUNT(*)::int AS jumlah,
              COALESCE(SUM(total_biaya) FILTER (WHERE status_pembayaran = 'Lunas'), 0)::float AS pendapatan,
              COALESCE(SUM(berat_kg), 0)::float AS berat
       FROM transaksi WHERE tgl_transaksi >= $1::date AND tgl_transaksi < ($2::date + 1)`,
      [iso(tahunLalu), iso(sekarang)])));

  console.table(hasil);
  console.log(`Batas yang diuji: kurang dari ${BATAS_MS / 1000} detik per operasi (NFR-02).`);
} catch (err) {
  console.error("Pengujian gagal:", err.message);
  process.exitCode = 1;
} finally {
  await bersihkan();
  console.log("Data sementara (UJI-...) sudah dihapus.");
  await pool.end();
}