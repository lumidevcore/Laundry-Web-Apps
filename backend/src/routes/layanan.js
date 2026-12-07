import { Router } from "express";
import { pool } from "../db.js";
import { authRequired, allowRoles } from "../middleware/auth.js";

const router = Router();
router.use(authRequired, allowRoles("admin"));

const KOLOM = "id, nama_layanan, harga_per_kg::float AS harga_per_kg";

function bersih(b = {}) {
  return {
    nama: String(b.nama_layanan || "").trim(),
    harga: Number(b.harga_per_kg),
  };
}

function validasi(d) {
  if (!d.nama) return "Nama layanan wajib diisi.";
  if (d.nama.length > 100) return "Nama layanan maksimal 100 karakter.";
  if (!Number.isFinite(d.harga) || d.harga <= 0) return "Harga per kg harus lebih dari 0.";
  if (d.harga > 10000000) return "Harga terlalu besar.";
  return null;
}

router.get("/", async (req, res) => {
  try {
    const { rows } = await pool.query(`SELECT ${KOLOM} FROM layanan ORDER BY nama_layanan`);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal memuat data layanan." });
  }
});

router.post("/", async (req, res) => {
  const d = bersih(req.body);
  const salah = validasi(d);
  if (salah) return res.status(400).json({ message: salah });
  try {
    const { rows } = await pool.query(
      `INSERT INTO layanan (nama_layanan, harga_per_kg) VALUES ($1, $2) RETURNING ${KOLOM}`,
      [d.nama, d.harga]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal menyimpan layanan." });
  }
});

router.put("/:id", async (req, res) => {
  const d = bersih(req.body);
  const salah = validasi(d);
  if (salah) return res.status(400).json({ message: salah });
  try {
    const { rows } = await pool.query(
      `UPDATE layanan SET nama_layanan = $1, harga_per_kg = $2
       WHERE id = $3 RETURNING ${KOLOM}`,
      [d.nama, d.harga, req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ message: "Layanan tidak ditemukan." });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal memperbarui layanan." });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { rowCount } = await pool.query("DELETE FROM layanan WHERE id = $1", [req.params.id]);
    if (!rowCount) return res.status(404).json({ message: "Layanan tidak ditemukan." });
    res.json({ ok: true });
  } catch (err) {
    if (err.code === "23503")
      return res.status(409).json({
        message: "Layanan ini sudah dipakai transaksi sehingga tidak bisa dihapus.",
      });
    console.error(err);
    res.status(500).json({ message: "Gagal menghapus layanan." });
  }
});

export default router;