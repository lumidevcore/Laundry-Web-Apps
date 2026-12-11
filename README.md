# SIM Laundry (Sistem Informasi Manajemen Laundry)

Aplikasi Sistem Informasi Manajemen Laundry berbasis web yang dirancang untuk mengelola operasional laundry mulai dari pencatatan transaksi, pengelolaan data pelanggan dan layanan, pemantauan antrean pengerjaan cucian, hingga pelaporan pendapatan. Proyek ini dikembangkan untuk memenuhi tugas mata kuliah Analisis dan Desain Perangkat Lunak (IFE303), Program Studi Teknik Informatika, Universitas Muria Kudus.

## Ringkasan

| Komponen | Keterangan |
| :--- | :--- |
| **Teknologi Utama** | Node.js, Express.js, React 19, Vite, PostgreSQL |
| **Pustaka Tambahan** | `bcrypt`, `jsonwebtoken`, `pg`, `cors`, `dotenv`, `axios`, `lucide-react`, `oxlint` |
| **Peran Pengguna** | Admin (Kasir), Pegawai (Pencucian), Pemilik (Owner) |
| **Basis Data** | PostgreSQL |
| **Hosting & Penyebaran** | Vercel (Frontend & Backend) |

## Fitur per Peran

* **Admin / Kasir**
 * Dashboard ringkasan transaksi harian dan status pembayaran.
 * Pengelolaan data master pelanggan (tambah, ubah, hapus, cari).
 * Pengelolaan data master layanan dan tarif per kg (tambah, ubah, hapus).
 * Pencatatan transaksi baru dengan dukungan parser input teks cepat (*Transaksi Cepat*).
 * Pencarian transaksi dan pelunasan pembayaran.
 * Cetak nota transaksi.
* **Pegawai**
 * Dashboard alur pengerjaan cucian (*pipeline*).
 * Pemantauan antrean cucian aktif (tanpa informasi nominal uang).
 * Pembaruan status pengerjaan cucian secara bertahap (maju/mundur).
* **Pemilik**
 * Dashboard eksekutif (grafik pendapatan 7 hari terakhir, ringkasan harian dan bulanan).
 * Penelusuran riwayat transaksi lengkap dengan filter rentang tanggal, kata kunci, dan status bayar.
 * Laporan pendapatan rekapitulasi harian dan per layanan (dapat dicetak atau diunduh sebagai file CSV).

## Aturan Bisnis yang Terlihat di Kode

1. **Format Kode Transaksi**: Berformat `TRX-YYYYMMDD-XXX` (contoh: `TRX-20260330-001`). Penomoran dikunci menggunakan PostgreSQL advisory lock (`pg_advisory_xact_lock(7001)`) untuk mencegah penomoran ganda saat diakses bersamaan.
2. **Alur Pengerjaan Cucian**: Harus berurutan melalui tahap: `Diterima` → `Dicuci` → `Dikeringkan` → `Disetrika` → `Selesai` → `Diambil`. Perubahan status hanya diizinkan maju atau mundur 1 tahap dalam satu waktu.
3. **Pengambilan Cucian**: Status pengerjaan hanya bisa diubah menjadi `Diambil` jika `status_pembayaran` transaksi sudah `Lunas`.
4. **Integritas Data Master**: Pelanggan atau Layanan yang sudah terikat dengan riwayat transaksi tidak dapat dihapus (`foreign key constraint`).
5. **Validasi Berat**: Berat cucian pada transaksi dibatasi antara 0,1 kg hingga 500 kg.
6. **Rentang Laporan**: Laporan pendapatan dibatasi maksimal untuk rentang 1 tahun (366 hari).
7. **Privasi Antrean Pegawai**: Endpoint antrean untuk pegawai tidak menyertakan data pendapatan atau nominal uang.

## Arsitektur dan Alur Kerja

`Frontend (React + Vite) <---> REST API (Express.js) <---> Basis Data (PostgreSQL)`

* **Alur Login / JWT / RBAC**:
 1. Pengguna mengirim `username` dan `password` melalui `POST /api/auth/login`.
 2. Server memverifikasi kata sandi dengan `bcrypt.compare`.
 3. Jika valid, server menerbitkan JSON Web Token (JWT) yang berlaku selama 8 jam berisi payload `id`, `nama`, dan `role`.
 4. Frontend menyimpan token di `localStorage` dan melampirkannya pada header `Authorization: Bearer <token>` pada setiap permintaan HTTP.
 5. Middleware `authRequired` memverifikasi token, dan `allowRoles` membatasi hak akses endpoint berdasarkan peran.
* **Alur Buat Transaksi**:
 1. Admin mengisi form atau mengetik pada bidang Transaksi Cepat.
 2. Permintaan dikirim ke `POST /api/transaksi`.
 3. Server mengunci transaksi sementara dengan advisory lock, menghitung nomor urut harian, merujuk harga per kg dari tabel `layanan`, menghitung total biaya (`ROUND(berat * harga_per_kg)`), lalu menyimpan data.
 4. Transaksi berhasil dibuat dan halaman mengarahkan ke tampilan Nota.
* **Alur Ubah Status Pengerjaan**:
 1. Pegawai/Admin menekan tombol alur status pada halaman Antrean.
 2. Permintaan dikirim ke `PATCH /api/antrean/:id/status`.
 3. Server mengunci baris transaksi (`FOR UPDATE`), memeriksa perbedaan tahap (harus tepat 1 langkah), memeriksa pelunasan jika menuju status `Diambil`, lalu memperbarui status pengerjaan serta `tgl_selesai` (diisi `NOW()` jika `Selesai`).

## Struktur Folder

```text
.
├── backend/
│ ├── package.json # Dependensi & skrip backend
│ └── src/
│ ├── server.js # Entry point server Express & konfigurasi CORS
│ ├── db.js # Konfigurasi koneksi PostgreSQL Pool
│ ├── backup.js # Skrip perkakas backup basis data (pg_dump)
│ ├── seed.js # Skrip pengisian data awal (seeding user)
│ ├── uji-kinerja.js # Skrip pengujian kinerja database (NFR-02)
│ ├── middleware/
│ │ └── auth.js # Middleware autentikasi JWT & otorisasi RBAC
│ └── routes/
│ ├── antrean.js # Endpoint pengelolaan antrean cucian
│ ├── auth.js # Endpoint autentikasi (login, profile)
│ ├── dashboard.js # Endpoint data statistik dashboard
│ ├── laporan.js # Endpoint laporan pendapatan & riwayat
│ ├── layanan.js # Endpoint CRUD data layanan
│ ├── pelanggan.js # Endpoint CRUD data pelanggan
│ └── transaksi.js # Endpoint transaksi & pelunasan
└── frontend/
 ├── package.json # Dependensi & skrip frontend
 ├── vite.config.js # Konfigurasi Vite & proxy API lokal
 ├── vercel.json # Konfigurasi rewrite SPA Vercel
 └── src/
 ├── main.jsx # Entry point React
 ├── App.jsx # Router aplikasi & pembungkus provider
 ├── api.js # Klien Axios dengan interceptor token JWT
 ├── kamus.js # Mesin parser & pemeta kata untuk Transaksi Cepat
 ├── menu.js # Konfigurasi navigasi & peran pengguna
 ├── ui.jsx # Komponen UI umum (Table, Badge, Stat, dll)
 ├── AuthContext.jsx # Context autentikasi & sesi pengguna
 ├── ThemeContext.jsx # Context tema (Gelap/Terang)
 └── pages/ # Halaman tampilan (Dashboard, Antrean, Transaksi, dll)
```

## Basis Data

Skema basis data PostgreSQL terdiri dari tabel-tabel berikut:

* **`users`**: Mengelola data pengguna sistem.
 * `id` (PK, Serial/Integer), `nama` (Varchar), `username` (Varchar, Unique), `password` (Varchar/Hash), `role` (Varchar: 'pemilik' | 'admin' | 'pegawai').
* **`pelanggan`**: Mengelola data pelanggan.
 * `id` (PK, Serial/Integer), `nama` (Varchar), `no_hp` (Varchar), `alamat` (Text), `created_at` (Timestamp).
* **`layanan`**: Mengelola jenis layanan laundry.
 * `id` (PK, Serial/Integer), `nama_layanan` (Varchar), `harga_per_kg` (Numeric/Float).
* **`transaksi`**: Mengelola data transaksi cucian.
 * `id` (PK, Serial/Integer), `kode_transaksi` (Varchar, Unique), `pelanggan_id` (FK -> pelanggan.id), `user_id` (FK -> users.id), `layanan_id` (FK -> layanan.id), `berat_kg` (Numeric/Float), `harga_satuan` (Numeric/Float), `total_biaya` (Numeric/Float), `status_pembayaran` (Varchar: 'Belum Lunas' | 'Lunas'), `status_pengerjaan` (Varchar: 'Diterima' | 'Dicuci' | 'Dikeringkan' | 'Disetrika' | 'Selesai' | 'Diambil'), `tgl_transaksi` (Timestamp), `tgl_selesai` (Timestamp).

## Endpoint API

| Method | Path | Peran Diberikan Akses | Fungsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Publik | Cek status server dan koneksi basis data |
| `POST` | `/api/auth/login` | Publik | Otentikasi pengguna dan penerbitan JWT |
| `GET` | `/api/auth/me` | Terautentikasi | Mengambil profil pengguna yang sedang login |
| `GET` | `/api/dashboard` | Terautentikasi | Mengambil data statistik dashboard sesuai peran |
| `GET` | `/api/pelanggan` | `admin` | Daftar dan pencarian pelanggan |
| `POST` | `/api/pelanggan` | `admin` | Menambah data pelanggan baru |
| `PUT` | `/api/pelanggan/:id` | `admin` | Memperbarui data pelanggan |
| `DELETE` | `/api/pelanggan/:id` | `admin` | Menghapus data pelanggan |
| `GET` | `/api/layanan` | `admin` | Daftar layanan laundry |
| `POST` | `/api/layanan` | `admin` | Menambah jenis layanan baru |
| `PUT` | `/api/layanan/:id` | `admin` | Memperbarui layanan |
| `DELETE` | `/api/layanan/:id` | `admin` | Menghapus layanan |
| `GET` | `/api/transaksi` | `admin` | Daftar dan pencarian transaksi |
| `POST` | `/api/transaksi` | `admin` | Membuat transaksi baru |
| `GET` | `/api/transaksi/:id` | `admin` | Detail transaksi (untuk nota) |
| `PATCH` | `/api/transaksi/:id/bayar` | `admin` | Mengubah status pembayaran menjadi Lunas |
| `GET` | `/api/antrean` | `pegawai`, `admin` | Daftar antrean pengerjaan cucian aktif |
| `PATCH` | `/api/antrean/:id/status` | `pegawai`, `admin` | Memperbarui status pengerjaan cucian |
| `GET` | `/api/laporan/pendapatan` | `pemilik` | Rekapitulasi laporan pendapatan berdasarkan rentang tanggal |
| `GET` | `/api/laporan/riwayat` | `pemilik` | Riwayat transaksi lengkap dengan filter |

## Menjalankan secara Lokal

### Prasyarat
* Node.js (versi LTS direkomendasikan)
* PostgreSQL server yang sedang berjalan

### Variabel Lingkungan
Buat berkas `.env` pada folder `backend/`:
* `DATABASE_URL`: URL koneksi PostgreSQL (contoh: `postgres://user:pass@localhost:5432/dbname`)
* `JWT_SECRET`: Kunci rahasia penandatanganan JWT
* `PORT`: Port server backend (opsional, bawaan: `5000`)
* `FRONTEND_URL`: URL frontend untuk CORS (opsional)
* `PG_BIN`: Path direktori biner PostgreSQL untuk skrip backup (opsional)

Buat berkas `.env` pada folder `frontend/` (opsional jika menggunakan proxy dev):
* `VITE_API_URL`: URL server API backend (kosongkan jika menggunakan proxy Vite lokal)

### Perintah Jalankan (Lokal)

1. **Backend**:
 ```bash
 cd backend
 npm install
 npm run dev
 ```
2. **Frontend**:
 ```bash
 cd frontend
 npm install
 npm run dev
 ```

## Pengujian dan Backup

Perintah berikut tersedia di dalam repositori:

* **Pengujian Kinerja Backend**:
 ```bash
 cd backend
 npm run uji-kinerja
 ```
 *Mengisikan data sementara (prefix `UJI-`) untuk mengukur kecepatan respons query database terhadap target batas waktu (NFR-02).*

* **Backup Basis Data**:
 ```bash
 cd backend
 npm run backup
 ```
 *Menjalankan `pg_dump` untuk membuat salinan file SQL di folder `backend/backups/` dan melakukan rotasi otomatis (menyimpan maks 14 file terbaru).*

* **Pemeriksaan Kode Frontend (Linter)**:
 ```bash
 cd frontend
 npm run lint
 ```
 *Juga terdapat perintah `npm run build` dan `npm run preview` untuk pengujian build frontend.*

## Batasan yang Terlihat dari Kode

* Pool koneksi basis data PostgreSQL di backend dikonfigurasi dengan nilai `max: 1`.
* Hasil query pencarian transaksi dan pelanggan dibatasi oleh klausa `LIMIT` (maksimal 100, 200, atau 500 baris tergantung endpoint).
* Data layanan dan pelanggan tidak dapat dihapus apabila sudah terhubung ke data transaksi (diatur oleh batas integritas referensial FK di basis data PostgreSQL).
* Perhitungan harga transaksi hanya berbasis berat per kilogram, tidak ada penanganan transaksi berbasis unit/satuan terpisah pada struktur tabel transaksi.

## Akun Demo

Aplikasi dapat dicoba menggunakan akun demo berikut:

| Peran | Username | Password |
| :--- | :--- | :--- |
| Pemilik | `pemilik` | `pemilik123` |
| Admin / Kasir | `admin` | `admin123` |
| Pegawai | `pegawai` | `pegawai123` |

* **URL Demo**: [https://laundry-jaya.vercel.app/](https://laundry-jaya.vercel.app/)
* **Repositori**: [https://github.com/lumidevcore/Laundry-Web-Apps](https://github.com/lumidevcore/Laundry-Web-Apps)

## Kode respons galat

Galat API berbentuk `{"message": "..."}` dengan kode HTTP berikut:

| Kode | Arti pada aplikasi ini |
|---|---|
| 400 | Data tidak valid (misalnya berat di luar 0,1 sampai 500 kg, ID atau status tidak dikenal) |
| 401 | Belum login atau token tidak valid |
| 403 | Peran tidak berwenang untuk endpoint tersebut |
| 404 | Data tidak ditemukan |
| 409 | Konflik: pelanggan atau layanan yang sudah dipakai transaksi tidak dapat dihapus; perubahan status ditolak (melompati tahap, status sama, atau `Diambil` sebelum `Lunas`) |
| 500 | Kesalahan server |

## Tim

**Kelompok PT Jaya Merdeka Solution**
* Muhammad Burhanudin Syaifullah Azmi (202451022)
* Muhammad Yusuf Farel Fabregas (202451006)
* Muhammad Rafli Febrianto (202451179)
* Muhammad Haidar Akhsa Dinaka (202451056)
* Nicko Chandra Wijaya (202251170)

*Dosen Pengampu*: Tri Listyorini 
*Program Studi*: Teknik Informatika, Universitas Muria Kudus
