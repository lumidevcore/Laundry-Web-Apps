import { Router } from "express";
import { pool } from "../db.js";
import { authRequired, allowRoles } from "../middleware/auth.js";

const router = Router();
router.use(authRequired, allowRoles("pegawai", "admin"));

const ALUR = ["Diterima", "Dicuci", "Dikeringkan", "Disetrika", "Selesai", "Diambil"];

// Daftar antrean: semua yang belum diambil, yang paling lama di atas (tanpa data uang)
router.get("/", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT t.id, t.kode_transaksi, p.nama AS pelanggan, l.nama_layanan AS layanan,
              t.berat_kg::float AS berat_kg, t.status_pengerjaan AS status,
              t.tgl_transaksi
       FROM transaksi t
       JOIN pelanggan p ON p.id = t.pelanggan_id
       JOIN layanan l ON l.id = t.layanan_id
       WHERE t.status_pengerjaan <> 'Diambil'
       ORDER BY t.tgl_transaksi ASC, t.id ASC
       LIMIT 200`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal memuat antrean." });
  }
});

// Ubah status pengerjaan (maju / mundur satu tahap)
router.patch("/:id/status", async (req, res) => {
  const id = Number(req.params.id);
  const tujuan = String(req.body.status || "");
  const idxTujuan = ALUR.indexOf(tujuan);

  if (!Number.isInteger(id)) return res.status(400).json({ message: "ID tidak valid." });
  if (idxTujuan < 0) return res.status(400).json({ message: "Status tidak valid." });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      "SELECT status_pengerjaan, status_pembayaran FROM transaksi WHERE id = $1 FOR UPDATE",
      [id]
    );
    const t = rows[0];
    if (!t) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Transaksi tidak ditemukan." });
    }

    const idxSekarang = ALUR.indexOf(t.status_pengerjaan);
    if (idxTujuan === idxSekarang) {
      await client.query("ROLLBACK");
      return res.status(409).json({ message: "Status sudah diperbarui. Muat ulang antrean." });
    }
    if (Math.abs(idxTujuan - idxSekarang) !== 1) {
      await client.query("ROLLBACK");
      return res.status(409).json({ message: "Status hanya bisa maju atau mundur satu tahap." });
    }
    if (tujuan === "Diambil" && t.status_pembayaran !== "Lunas") {
      await client.query("ROLLBACK");
      return res.status(409).json({
        message: "Transaksi ini belum lunas. Arahkan pelanggan membayar di kasir terlebih dahulu.",
      });
    }

    await client.query(
      `UPDATE transaksi
       SET status_pengerjaan = $2::varchar,
           tgl_selesai = CASE
             WHEN $2::varchar = 'Selesai' THEN NOW()
             WHEN $2::varchar IN ('Diterima', 'Dicuci', 'Dikeringkan', 'Disetrika') THEN NULL
             ELSE tgl_selesai
           END
       WHERE id = $1`,
      [id, tujuan]
    );
    await client.query("COMMIT");
    res.json({ ok: true, status: tujuan });
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(err);
    res.status(500).json({ message: "Gagal memperbarui status." });
  } finally {
    client.release();
  }
});

export default router;