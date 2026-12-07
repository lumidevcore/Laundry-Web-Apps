import { Router } from "express";
import { pool } from "../db.js";
import { authRequired, allowRoles } from "../middleware/auth.js";

const router = Router();
router.use(authRequired, allowRoles("pemilik"));

const TGL = /^\d{4}-\d{2}-\d{2}$/;
const DALAM = "t.tgl_transaksi >= $1::date AND t.tgl_transaksi < ($2::date + 1)";

function bacaRentang(q) {
  const dari = String(q.dari || "");
  const sampai = String(q.sampai || "");
  if (!TGL.test(dari) || !TGL.test(sampai)) return { error: "Rentang tanggal tidak valid." };
  const a = new Date(`${dari}T00:00:00Z`);
  const b = new Date(`${sampai}T00:00:00Z`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return { error: "Tanggal tidak valid." };
  if (a > b) return { error: "Tanggal awal tidak boleh setelah tanggal akhir." };
  if ((b - a) / 86400000 > 366) return { error: "Rentang maksimal 1 tahun." };
  return { dari, sampai };
}

// Rekap pendapatan untuk satu rentang tanggal
router.get("/pendapatan", async (req, res) => {
  const r = bacaRentang(req.query);
  if (r.error) return res.status(400).json({ message: r.error });
  const p = [r.dari, r.sampai];

  try {
    const ringkasan = await pool.query(
      `SELECT COUNT(*)::int AS jumlah,
              COALESCE(SUM(t.total_biaya) FILTER (WHERE t.status_pembayaran = 'Lunas'), 0)::float AS pendapatan,
              COUNT(*) FILTER (WHERE t.status_pembayaran = 'Belum Lunas')::int AS belum_jumlah,
              COALESCE(SUM(t.total_biaya) FILTER (WHERE t.status_pembayaran = 'Belum Lunas'), 0)::float AS belum_nominal,
              COALESCE(SUM(t.berat_kg), 0)::float AS total_berat
       FROM transaksi t WHERE ${DALAM}`,
      p
    );

    const perHari = await pool.query(
      `SELECT to_char(d, 'YYYY-MM-DD') AS tgl,
              COUNT(t.id)::int AS jumlah,
              COALESCE(SUM(t.total_biaya) FILTER (WHERE t.status_pembayaran = 'Lunas'), 0)::float AS pendapatan,
              COALESCE(SUM(t.total_biaya) FILTER (WHERE t.status_pembayaran = 'Belum Lunas'), 0)::float AS belum_lunas
       FROM generate_series($1::timestamp, $2::timestamp, interval '1 day') d
       LEFT JOIN transaksi t ON t.tgl_transaksi::date = d::date
       GROUP BY d ORDER BY d`,
      p
    );

    const perLayanan = await pool.query(
      `SELECT l.nama_layanan AS layanan,
              COUNT(*)::int AS jumlah,
              SUM(t.berat_kg)::float AS berat,
              COALESCE(SUM(t.total_biaya) FILTER (WHERE t.status_pembayaran = 'Lunas'), 0)::float AS pendapatan
       FROM transaksi t JOIN layanan l ON l.id = t.layanan_id
       WHERE ${DALAM}
       GROUP BY l.nama_layanan
       ORDER BY pendapatan DESC, jumlah DESC`,
      p
    );

    res.json({
      rentang: r,
      ringkasan: ringkasan.rows[0],
      per_hari: perHari.rows,
      per_layanan: perLayanan.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal memuat laporan." });
  }
});

// Riwayat transaksi (filter tanggal, kata kunci, status bayar)
router.get("/riwayat", async (req, res) => {
  const r = bacaRentang(req.query);
  if (r.error) return res.status(400).json({ message: r.error });

  const kata = String(req.query.q || "").trim();
  const bayar = String(req.query.bayar || "semua");
  const p = [r.dari, r.sampai];
  const kondisi = [DALAM];

  if (kata) {
    p.push(`%${kata}%`);
    kondisi.push(`(t.kode_transaksi ILIKE $${p.length} OR pl.nama ILIKE $${p.length})`);
  }
  if (bayar === "lunas") kondisi.push("t.status_pembayaran = 'Lunas'");
  if (bayar === "belum") kondisi.push("t.status_pembayaran = 'Belum Lunas'");

  try {
    const { rows } = await pool.query(
      `SELECT t.id, t.kode_transaksi, t.tgl_transaksi,
              pl.nama AS pelanggan, l.nama_layanan AS layanan,
              t.berat_kg::float AS berat_kg, t.total_biaya::float AS total_biaya,
              t.status_pengerjaan, t.status_pembayaran
       FROM transaksi t
       JOIN pelanggan pl ON pl.id = t.pelanggan_id
       JOIN layanan l ON l.id = t.layanan_id
       WHERE ${kondisi.join(" AND ")}
       ORDER BY t.tgl_transaksi DESC, t.id DESC
       LIMIT 500`,
      p
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal memuat riwayat." });
  }
});

export default router;