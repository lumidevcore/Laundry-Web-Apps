import { Router } from "express";
import { pool } from "../db.js";
import { authRequired, allowRoles } from "../middleware/auth.js";

const router = Router();
router.use(authRequired, allowRoles("admin"));

const bersih = (b = {}) => ({
  nama: String(b.nama || "").trim(),
  no_hp: String(b.no_hp || "").trim() || null,
  alamat: String(b.alamat || "").trim() || null,
});

function validasi(d) {
  if (!d.nama) return "Nama pelanggan wajib diisi.";
  if (d.nama.length > 100) return "Nama maksimal 100 karakter.";
  if (d.no_hp && !/^[0-9+\-\s]{8,20}$/.test(d.no_hp)) return "Nomor HP tidak valid.";
  return null;
}

router.get("/", async (req, res) => {
  try {
    const kata = `%${String(req.query.q || "").trim()}%`;
    const { rows } = await pool.query(
      `SELECT id, nama, no_hp, alamat, created_at
       FROM pelanggan
       WHERE nama ILIKE $1 OR COALESCE(no_hp, '') ILIKE $1
       ORDER BY created_at DESC, id DESC
       LIMIT 200`,
      [kata]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal memuat data pelanggan." });
  }
});

router.post("/", async (req, res) => {
  const d = bersih(req.body);
  const salah = validasi(d);
  if (salah) return res.status(400).json({ message: salah });
  try {
    const { rows } = await pool.query(
      `INSERT INTO pelanggan (nama, no_hp, alamat)
       VALUES ($1, $2, $3) RETURNING id, nama, no_hp, alamat, created_at`,
      [d.nama, d.no_hp, d.alamat]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal menyimpan pelanggan." });
  }
});

router.put("/:id", async (req, res) => {
  const d = bersih(req.body);
  const salah = validasi(d);
  if (salah) return res.status(400).json({ message: salah });
  try {
    const { rows } = await pool.query(
      `UPDATE pelanggan SET nama = $1, no_hp = $2, alamat = $3
       WHERE id = $4 RETURNING id, nama, no_hp, alamat, created_at`,
      [d.nama, d.no_hp, d.alamat, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ message: "Pelanggan tidak ditemukan." });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal memperbarui pelanggan." });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { rowCount } = await pool.query("DELETE FROM pelanggan WHERE id = $1", [req.params.id]);
    if (!rowCount) return res.status(404).json({ message: "Pelanggan tidak ditemukan." });
    res.json({ ok: true });
  } catch (err) {
    if (err.code === "23503")
      return res.status(409).json({
        message: "Pelanggan ini sudah memiliki transaksi sehingga tidak bisa dihapus.",
      });
    console.error(err);
    res.status(500).json({ message: "Gagal menghapus pelanggan." });
  }
});

export default router;