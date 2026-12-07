import {
  LayoutDashboard, Plus, Search, Users, Shirt,
  ClipboardList, History, BarChart3,
} from "lucide-react";

export const ROLE_LABEL = {
  pemilik: "Pemilik", admin: "Admin / Kasir", pegawai: "Pegawai",
};

export const HOME = { admin: "/admin", pegawai: "/pegawai", pemilik: "/pemilik" };

export const MENUS = {
  admin: [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard, theme: "theme-sky" },
    { to: "/admin/transaksi/baru", label: "Transaksi Baru", icon: Plus, theme: "theme-lilac",
      desc: "Catat cucian masuk, biaya terhitung otomatis, lalu cetak notanya." },
    { to: "/admin/transaksi", label: "Cari Transaksi", icon: Search, theme: "theme-butter",
      desc: "Cari berdasarkan kode atau nama pelanggan, lalu catat pelunasan." },
    { to: "/admin/pelanggan", label: "Pelanggan", icon: Users, theme: "theme-sand",
      desc: "Kelola data pelanggan yang dipakai saat membuat transaksi." },
    { to: "/admin/layanan", label: "Layanan & Tarif", icon: Shirt, theme: "theme-sage",
      desc: "Atur jenis layanan beserta harga per kilogram." },
  ],
  pegawai: [
    { to: "/pegawai", label: "Dashboard", icon: LayoutDashboard, theme: "theme-amber" },
    { to: "/pegawai/antrean", label: "Antrean Cucian", icon: ClipboardList, theme: "theme-rose",
      desc: "Perbarui tahap pengerjaan dengan satu tombol. Halaman ini diperbarui otomatis tiap 30 detik." },
  ],
  pemilik: [
    { to: "/pemilik", label: "Dashboard", icon: LayoutDashboard, theme: "theme-mint" },
    { to: "/pemilik/riwayat", label: "Riwayat Transaksi", icon: History, theme: "theme-butter",
      desc: "Telusuri semua transaksi berdasarkan tanggal, kode, atau nama pelanggan." },
    { to: "/pemilik/laporan", label: "Laporan Pendapatan", icon: BarChart3, theme: "theme-slate",
      desc: "Rekap transaksi dan pendapatan untuk rentang tanggal tertentu." },
  ],
};