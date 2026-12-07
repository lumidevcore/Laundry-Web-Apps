import { Router } from "express";
import { pool } from "../db.js";
import { authRequired, allowRoles } from "../middleware/auth.js";

const router = Router();
router.use(authRequired, allowRoles("admin"));

const DETAIL = `
  SELECT t.id, t.kode_transaksi,
         t.berat_kg::float AS berat_kg,
         t.harga_satuan::float AS harga_satuan,
         t.total_biaya::float AS total_biaya,
         t.status_pembayaran, t.status_pengerjaan,
         t.tgl_transaksi, t.tgl_selesai,
         p.nama AS pelanggan, p.no_hp, p.alamat,
         l.nama_layanan AS layanan, u.nama AS kasir
  FROM transaksi t
  JOIN pelanggan p ON p.id = t.pelanggan_id
  JOIN layanan l ON l.id = t.layanan_id
  JOIN users u ON u.id = t.user_id`;

const pad = (n, w = 2) => String(n).padStart(w, "0");

function prefixHariIni() {
  const d = new Date();
  return `TRX-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-`;
}

// Buat transaksi baru
router.post("/", async (req, res) => {
  const pelangganId = Number(req.body.pelanggan_id);
  const layananId = Number(req.body.layanan_id);
  const berat = Math.round(Number(req.body.berat_kg) * 100) / 100;
  const bayar = req.body.status_pembayaran === "Lunas" ? "Lunas" : "Belum Lunas";

  if (!Number.isInteger(pelangganId) || pelangganId <= 0)
    return res.status(400).json({ message: "Pilih pelanggan terlebih dahulu." });
  if (!Number.isInteger(layananId) || layananId <= 0)
    return res.status(400).json({ message: "Pilih jenis layanan terlebih dahulu." });
  if (!Number.isFinite(berat) || berat < 0.1 || berat > 500)
    return res.status(400).json({ message: "Berat harus antara 0,1 dan 500 kg." });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Kunci singkat supaya dua kasir tidak mendapat nomor urut yang sama
    await client.query("SELECT pg_advisory_xact_lock(7001)");

    const ada = await client.query("SELECT 1 FROM pelanggan WHERE id = $1", [pelangganId]);
    if (!ada.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Pelanggan tidak ditemukan." });
    }

    const prefix = prefixHariIni();
    const { rows: [n] } = await client.query(
      `SELECT COALESCE(MAX(SUBSTRING(kode_transaksi FROM 14)::int), 0) + 1 AS urut
       FROM transaksi WHERE kode_transaksi LIKE $1`,
      [prefix + "%"]
    );
    const kode = `${prefix}${pad(n.urut, 3)}`;

    const ins = await client.query(
      `INSERT INTO transaksi
         (kode_transaksi, pelanggan_id, user_id, layanan_id,
          berat_kg, harga_satuan, total_biaya, status_pembayaran)
       SELECT $1, $2, $3, l.id,
              $5::numeric, l.harga_per_kg, ROUND($5::numeric * l.harga_per_kg), $6
       FROM layanan l WHERE l.id = $4
       RETURNING id, kode_transaksi`,
      [kode, pelangganId, req.user.id, layananId, berat, bayar]
    );
    if (!ins.rowCount) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Layanan tidak ditemukan." });
    }

    await client.query("COMMIT");
    res.status(201).json(ins.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error(err);
    res.status(500).json({ message: "Gagal menyimpan transaksi." });
  } finally {
    client.release();
  }
});

// Daftar / pencarian transaksi (dipakai di Phase 5)
router.get("/", async (req, res) => {
  try {
    const kata = `%${String(req.query.q || "").trim()}%`;
    const { rows } = await pool.query(
      `${DETAIL}
       WHERE t.kode_transaksi ILIKE $1 OR p.nama ILIKE $1
       ORDER BY t.tgl_transaksi DESC, t.id DESC LIMIT 100`,
      [kata]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal memuat transaksi." });
  }
});

// Detail satu transaksi (untuk nota)
router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ message: "ID tidak valid." });
  try {
    const { rows } = await pool.query(`${DETAIL} WHERE t.id = $1`, [id]);
    if (!rows[0]) return res.status(404).json({ message: "Transaksi tidak ditemukan." });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal memuat transaksi." });
  }
});

// Tandai lunas
router.patch("/:id/bayar", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ message: "ID tidak valid." });
  try {
    const { rowCount } = await pool.query(
      "UPDATE transaksi SET status_pembayaran = 'Lunas' WHERE id = $1",
      [id]
    );
    if (!rowCount) return res.status(404).json({ message: "Transaksi tidak ditemukan." });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal memperbarui pembayaran." });
  }
});

export default router;