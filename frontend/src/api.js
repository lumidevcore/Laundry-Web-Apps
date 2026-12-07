import axios from "axios";

// Lokal: VITE_API_URL kosong -> "/api" (lewat proxy Vite)
// Production: VITE_API_URL=https://backend-kamu.onrender.com -> "https://backend-kamu.onrender.com/api"
const BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

const api = axios.create({ baseURL: `${BASE_URL}/api` });

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem("token");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

export default api;