import { createContext, useContext, useState } from "react";
import api from "./api";
import TransisiMasuk from "./TransisiMasuk";

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

// Lama transisi setelah login (milidetik)
const JEDA_MASUK = 1200;  // layar transisi tampil penuh sebelum pindah ke dashboard
const JEDA_BUKA = 1000;    // setelah pindah, "pintu" mulai terbuka
const DURASI_BUKA = 900;  // lama animasi pintu terbuka

export function AuthProvider({ children }) {
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user") || "null"));
  const [transisi, setTransisi] = useState(null);

  const login = async (username, password) => {
    const { data } = await api.post("/auth/login", { username, password });
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));

    // Pengguna yang meminta "kurangi animasi": langsung masuk tanpa transisi
    const kurangiGerak = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (kurangiGerak) {
      setUser(data.user);
      return data.user;
    }

    setTransisi({ fase: "masuk", nama: data.user.nama, role: data.user.role });
    setTimeout(() => setUser(data.user), JEDA_MASUK);
    setTimeout(() => setTransisi((t) => t && { ...t, fase: "keluar" }), JEDA_MASUK + JEDA_BUKA);
    setTimeout(() => setTransisi(null), JEDA_MASUK + JEDA_BUKA + DURASI_BUKA);
    return data.user;
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
      <TransisiMasuk info={transisi} />
    </AuthContext.Provider>
  );
}