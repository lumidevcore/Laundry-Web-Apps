import bcrypt from "bcrypt";
import { pool } from "./db.js";

const users = [
  ["Pak Pemilik", "pemilik", "pemilik123", "pemilik"],
  ["Kasir Admin", "admin", "admin123", "admin"],
  ["Pegawai Cuci", "pegawai", "pegawai123", "pegawai"],
];

for (const [nama, username, pass, role] of users) {
  const hash = await bcrypt.hash(pass, 10);
  await pool.query(
    `INSERT INTO users (nama, username, password, role)
     VALUES ($1,$2,$3,$4)
     ON CONFLICT (username) DO NOTHING`,
    [nama, username, hash, role]
  );
}

console.log("Seed selesai");
process.exit();