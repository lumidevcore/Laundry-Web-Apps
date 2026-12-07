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
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

app.get("/api/health", async (req, res) => {
  const { rows } = await pool.query("SELECT NOW() AS waktu");
  res.json({ status: "ok", db_time: rows[0].waktu });
});

app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);  
app.use("/api/pelanggan", pelangganRoutes);
app.use("/api/layanan", layananRoutes);
app.use("/api/transaksi", transaksiRoutes);
app.use("/api/antrean", antreanRoutes);
app.use("/api/laporan", laporanRoutes); 

app.listen(process.env.PORT, () =>
  console.log(`Server jalan di http://localhost:${process.env.PORT}`)
);