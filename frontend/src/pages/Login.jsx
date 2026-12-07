import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "../AuthContext";
import { HOME } from "../menu";
import { APP_NAME, Logo } from "../ui";
import ThemeToggle from "../ThemeToggle";
import WashingMachine from "../WashingMachine";

const DEMO = [
  { label: "Admin", u: "admin", p: "admin123" },
  { label: "Pegawai", u: "pegawai", p: "pegawai123" },
  { label: "Pemilik", u: "pemilik", p: "pemilik123" },
];

const LOGIN_BUBBLES = [
  { s: "64px", x: "7%",  y: "14%", d: "15s", delay: "-3s",  drift: "16px" },
  { s: "28px", x: "14%", y: "68%", d: "11s", delay: "-7s",  drift: "-12px" },
  { s: "46px", x: "22%", y: "36%", d: "14s", delay: "-1s",  drift: "14px" },
  { s: "22px", x: "30%", y: "82%", d: "10s", delay: "-5s",  drift: "-10px" },
  { s: "76px", x: "74%", y: "18%", d: "17s", delay: "-9s",  drift: "-18px" },
  { s: "34px", x: "83%", y: "58%", d: "12s", delay: "-2s",  drift: "12px" },
  { s: "54px", x: "90%", y: "30%", d: "16s", delay: "-11s", drift: "-14px" },
  { s: "26px", x: "66%", y: "86%", d: "11s", delay: "-4s",  drift: "10px" },
  { s: "40px", x: "42%", y: "10%", d: "13s", delay: "-8s",  drift: "15px" },
  { s: "30px", x: "56%", y: "76%", d: "12s", delay: "-6s",  drift: "-12px" },
  { s: "48px", x: "12%", y: "48%", d: "15s", delay: "-12s", drift: "18px" },
  { s: "20px", x: "88%", y: "78%", d: "10s", delay: "-3s",  drift: "-8px" },
];

export default function Login() {
  const { user, login } = useAuth();
  const [form, setForm] = useState({ username: "", password: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = `Masuk · ${APP_NAME}`;
  }, []);

  if (user) return <Navigate to={HOME[user.role]} replace />;

  const submit = async (e) => {
    if (busy) { e.preventDefault(); return; }
    e.preventDefault();
    if (!form.username.trim() || !form.password) {
      setError("Isi nama pengguna dan kata sandi terlebih dahulu.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await login(form.username.trim(), form.password);
    } catch (err) {
      setError(err.response?.data?.message || "Tidak dapat terhubung ke server. Coba lagi.");
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <aside className="auth-aside">
        <span className="bubble bubble-1" aria-hidden="true" />
        <span className="bubble bubble-2" aria-hidden="true" />
        <span className="bubble bubble-3" aria-hidden="true" />
        <span className="bubble bubble-4" aria-hidden="true" />

        <Logo />

        <div className="auth-hero">
              <h2>Dari diterima sampai diambil, semua tercatat rapi.</h2>
              <p>Satu tempat untuk pelanggan, transaksi, dan status cucian.</p>
              <WashingMachine />
              </div>

            <p className="auth-foot">© 2026 PT Jaya Merdeka Solution</p>
      </aside>
      <main className="auth-main page theme-login">
        <div className="auth-bubbles" aria-hidden="true">
          {LOGIN_BUBBLES.map((b, i) => (
            <span
              key={i}
              className="auth-bub"
              style={{
                "--s": b.s,
                "--x": b.x,
                "--y": b.y,
                "--d": b.d,
                "--delay": b.delay,
                "--drift": b.drift,
              }}
            />
          ))}
        </div>
        <ThemeToggle className="theme-toggle-login" />
        <div className="auth-card">
          <div className="auth-brand-mobile"><Logo /></div>
          <div>
            <h1>Masuk</h1>
            <p className="muted">Gunakan akun yang diberikan untuk {APP_NAME}.</p>
          </div>

          <form className="auth-form" onSubmit={submit} noValidate>
            <div className="field">
              <label htmlFor="username">Nama pengguna</label>
              <input
                id="username" className="input" autoFocus autoComplete="username"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="password">Kata sandi</label>
              <div className="input-wrap">
                <input
                  id="password" className="input" autoComplete="current-password"
                  type={show ? "text" : "password"} value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button" className="toggle-pw"
                  aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                </button>
              </div>
            </div>

            {error && <div className="alert" role="alert">{error}</div>}

            <button className="btn btn-primary btn-block" disabled={busy}>
              {busy ? (
                <><Loader2 size={18} className="spin" aria-hidden="true" /> Memproses…</>
              ) : (
                "Masuk"
              )}
            </button>
          </form>

          <p className="auth-help">Lupa kata sandi? Hubungi pemilik usaha untuk mengatur ulang.</p>

          {import.meta.env.DEV && (
            <details className="demo" open>
              <summary>Akun uji (hanya tampil saat pengembangan)</summary>
              <div className="demo-list">
                {DEMO.map((d) => (
                  <button
                    key={d.u} type="button" className="chip"
                    onClick={() => setForm({ username: d.u, password: d.p })}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </details>
          )}
        </div>
      </main>
    </div>
  );
}
