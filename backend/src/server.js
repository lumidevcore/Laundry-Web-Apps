import express from "express";
import cors from "cors";
import "dotenv/config";
import { pool } from "./db.js";
import authRoutes from "./routes/auth.js";
import dashboardRoutes from "./routes/dashboard.js";
import pelangganRoutes from "./routes/pelanggan.js";
import layananRoutes from "./routes/layanan.js";
import transaksiRoutes from "./routes/transaksi.js";
import antreanRoutes from "./routes/antrean.js";
import laporanRoutes from "./routes/laporan.js";

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "https://laundry-web-apps.vercel.app",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      // izinkan Postman/curl (tanpa origin) dan origin yang terdaftar
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(null, false);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());

app.get("/api/health", async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT NOW() AS waktu");
    res.json({ status: "ok", db_time: rows[0].waktu });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: "error", message: err.message });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/pelanggan", pelangganRoutes);
app.use("/api/layanan", layananRoutes);
app.use("/api/transaksi", transaksiRoutes);
app.use("/api/antrean", antreanRoutes);
app.use("/api/laporan", laporanRoutes);

// Lokal saja. Di Vercel nggak boleh listen.
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`Server jalan di http://localhost:${PORT}`));
}

export default app;