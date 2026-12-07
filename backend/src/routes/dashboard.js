import { Router } from "express";
import { pool } from "../db.js";
import { authRequired } from "../middleware/auth.js";

const router = Router();
const STATUS = ["Diterima", "Dicuci", "Dikeringkan", "Disetrika", "Selesai", "Diambil"];

router.get("/", authRequired, async (req, res) => {
  try {
    const { role } = req.user;

    const st = await pool.query(
      `SELECT status_pengerjaan AS status, COUNT(*)::int AS jumlah
       FROM transaksi GROUP BY status_pengerjaan`
    );
    const per_status = Object.fromEntries(STATUS.map((s) => [s, 0]));
    st.rows.forEach((r) => (per_status[r.status] = r.jumlah));

    const hari = await pool.query(
      `SELECT COUNT(*)::int AS jumlah FROM transaksi
       WHERE tgl_transaksi::date = CURRENT_DATE`
    );

    const data = { per_status, transaksi_hari_ini: hari.rows[0].jumlah };

    if (role === "pegawai") {
      
      // Pegawai hanya butuh antrean, tanpa data uang
      const antrean = await pool.query(
        `SELECT t.id, t.kode_transaksi, p.nama AS pelanggan, l.nama_layanan AS layanan,
          t.berat_kg::float AS berat_kg, t.status_pengerjaan AS status,
          t.tgl_transaksi
        FROM transaksi t
        JOIN pelanggan p ON p.id = t.pelanggan_id
        JOIN layanan l ON l.id = t.layanan_id
        WHERE t.status_pengerjaan <> 'Diambil'
        ORDER BY t.tgl_transaksi ASC LIMIT 8`
);
      data.daftar = antrean.rows;
    } else {
      const belum = await pool.query(
        `SELECT COUNT(*)::int AS jumlah FROM transaksi
         WHERE status_pembayaran = 'Belum Lunas'`
      );
      data.belum_lunas = belum.rows[0].jumlah;

      const terbaru = await pool.query(
        `SELECT t.id, t.kode_transaksi, p.nama AS pelanggan, l.nama_layanan AS layanan,
          t.total_biaya::float AS total_biaya, t.status_pengerjaan AS status,
          t.status_pembayaran, t.tgl_transaksi
          FROM transaksi t
          JOIN pelanggan p ON p.id = t.pelanggan_id
          JOIN layanan l ON l.id = t.layanan_id
          ORDER BY t.tgl_transaksi DESC LIMIT 6`
);
      data.daftar = terbaru.rows;
    }

    if (role === "pemilik") {
      // Pendapatan dihitung dari transaksi berstatus Lunas
      const uang = await pool.query(
        `SELECT
           COALESCE(SUM(total_biaya) FILTER (WHERE tgl_transaksi::date = CURRENT_DATE), 0)::float AS hari_ini,
           COALESCE(SUM(total_biaya) FILTER (
             WHERE date_trunc('month', tgl_transaksi) = date_trunc('month', CURRENT_DATE)), 0)::float AS bulan_ini
         FROM transaksi WHERE status_pembayaran = 'Lunas'`
      );
      data.pendapatan_hari_ini = uang.rows[0].hari_ini;
      data.pendapatan_bulan_ini = uang.rows[0].bulan_ini;

      const minggu = await pool.query(
        `SELECT to_char(d, 'YYYY-MM-DD') AS tgl,
                COALESCE(SUM(t.total_biaya), 0)::float AS total
         FROM generate_series(CURRENT_DATE - 6, CURRENT_DATE, interval '1 day') d
         LEFT JOIN transaksi t
           ON t.tgl_transaksi::date = d::date AND t.status_pembayaran = 'Lunas'
         GROUP BY d ORDER BY d`
      );
      data.tujuh_hari = minggu.rows;
    }

    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal memuat dashboard" });
  }
});

export default router;