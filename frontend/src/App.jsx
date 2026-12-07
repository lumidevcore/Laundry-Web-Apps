import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import { ThemeProvider } from "./ThemeContext";
import { ToastProvider } from "./Toast";
import ProtectedRoute from "./ProtectedRoute";
import Layout from "./Layout";
import { HOME } from "./menu";
import Login from "./pages/Login";
import ComingSoon from "./pages/ComingSoon";
import DashboardAdmin from "./pages/DashboardAdmin";
import DashboardPegawai from "./pages/DashboardPegawai";
import DashboardPemilik from "./pages/DashboardPemilik";
import Pelanggan from "./pages/Pelanggan";
import Layanan from "./pages/Layanan";
import Antrean from "./pages/Antrean";
import Riwayat from "./pages/Riwayat";
import Laporan from "./pages/Laporan";
import TransaksiBaru from "./pages/TransaksiBaru";
import Nota from "./pages/Nota";
import CariTransaksi from "./pages/CariTransaksi";  

function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? HOME[user.role] : "/login"} replace />;
}

const guard = (role) => (
  <ProtectedRoute roles={[role]}><Layout /></ProtectedRoute>
);

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />

              <Route element={guard("admin")}>
                <Route path="/admin" element={<DashboardAdmin />} />
                <Route path="/admin/transaksi/baru" element={<TransaksiBaru />} />
                <Route path="/admin/transaksi/:id/nota" element={<Nota />} />
                <Route path="/admin/pelanggan" element={<Pelanggan />} />
                <Route path="/admin/layanan" element={<Layanan />} />
                <Route path="/admin/transaksi" element={<CariTransaksi />} />
              </Route>

              <Route element={guard("pegawai")}>
                <Route path="/pegawai" element={<DashboardPegawai />} />
                <Route path="/pegawai/antrean" element={<Antrean />} />
              </Route>

              <Route element={guard("pemilik")}>
                <Route path="/pemilik" element={<DashboardPemilik />} />
                <Route path="/pemilik/laporan" element={<Laporan />} />
                <Route path="/pemilik/riwayat" element={<Riwayat />} />
              </Route>

              <Route path="*" element={<HomeRedirect />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}