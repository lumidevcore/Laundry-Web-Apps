import { Link } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { ROLE_LABEL } from "./menu";
import { Inbox, Receipt } from "lucide-react";

export const APP_NAME = "Laundry Jaya"; // ganti sesuai nama usaha

export const rupiah = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", maximumFractionDigits: 0,
  }).format(n || 0);

export const waktu = (d) =>
  new Date(d).toLocaleString("id-ID", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
  });

export const tanggalHariIni = () =>
  new Date().toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

export function sapaan() {
  const h = new Date().getHours();
  return h < 11 ? "pagi" : h < 15 ? "siang" : h < 18 ? "sore" : "malam";
}

function MesinCuciIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="2.5" width="16" height="19" rx="3" />
      <path d="M4 7.5h16" />
      <circle cx="7.5" cy="5" r="0.7" fill="currentColor" />
      <circle cx="10.5" cy="5" r="0.7" fill="currentColor" />
      <circle cx="12" cy="14.5" r="4.5" />
      <path d="M8.6 14.8c1-.9 2-.9 3 0s2 .9 3 0" />
    </svg>
  );
}

export function Logo({ dark }) {
  return (
    <div className={`logo ${dark ? "logo-dark" : ""}`}>
      <span className="logo-mark"><MesinCuciIcon /></span>
      <span>{APP_NAME}</span>
    </div>
  );
}

export function Hero({ sub, name, action }) {
  const { user } = useAuth();
  return (
    <section className="hero">
      <span className="hb hb1" aria-hidden="true" />
      <span className="hb hb2" aria-hidden="true" />
      <span className="hb hb3" aria-hidden="true" />
      <span className="hb hb4" aria-hidden="true" />

      <div className="hero-text">
        <div className="hero-meta">
          <span className="role-chip">{ROLE_LABEL[user.role]}</span>
          <span className="eyebrow">{tanggalHariIni()}</span>
        </div>
        <h2>Selamat {sapaan()}, {name}</h2>
        <p className="muted">{sub}</p>
      </div>
      {action}
    </section>
  );
}

export function StatCard({ icon: Icon, label, value, hint, hintOk, loading, tone = "info" }) {
  // Merah hanya muncul saat ada masalah. Jika nilainya 0, tampil hijau (aman).
  const aman = tone === "bad" && Number(value) === 0;
  const t = aman ? "ok" : tone;
  return (
    <div className={`stat tone-${t}`}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className="stat-icon"><Icon size={18} aria-hidden="true" /></span>
      </div>
      {loading
        ? <div className="skeleton" style={{ height: 34, width: "55%" }} aria-hidden="true" />
        : <div className="stat-value">{value}</div>}
      {(aman && hintOk ? hintOk : hint) && (
        <div className="stat-hint">{aman && hintOk ? hintOk : hint}</div>
      )}
    </div>
  );
}

export function Panel({ title, action, children }) {
  return (
    <section className="panel">
      <header className="panel-head"><h3>{title}</h3>{action}</header>
      {children}
    </section>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, text }) {
  return (
    <div className="empty">
      <span className="empty-icon"><Icon size={22} aria-hidden="true" /></span>
      <b>{title}</b>
      {text && <p>{text}</p>}
    </div>
  );
}

export function ErrorNote({ message, onRetry }) {
  return (
    <div role="alert" className="alert">
      <span>{message}</span>
      {onRetry && <button className="link-btn" onClick={onRetry}>Coba lagi</button>}
    </div>
  );
}

export const StatusBadge = ({ status }) => (
  <span className={`badge s-${status.replace(" ", "-")}`}>
    <i aria-hidden="true" />{status}
  </span>
);

export function TransaksiTable({ rows, variant = "kasir", kelola = false, onBayar }) {
  const kasir = variant === "kasir";
  return (
    <div className="table-wrap">
      <table className="table compact">
        <thead>
          <tr>
            <th>Kode</th><th>Pelanggan</th><th>Layanan</th>
            {kasir ? <th className="num">Total</th> : <th className="num">Berat</th>}
            <th>Pengerjaan</th>
            {kasir ? <th>Pembayaran</th> : <th>Masuk</th>}
            {kelola && <th><span className="sr-only">Aksi</span></th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.kode_transaksi}>
              <td>
                {kelola
                  ? <Link className="kode" to={`/admin/transaksi/${r.id}/nota`}>{r.kode_transaksi}</Link>
                  : <b>{r.kode_transaksi}</b>}
              </td>
              <td>{r.pelanggan}</td>
              <td>{r.layanan}</td>
              {kasir
                ? <td className="num">{rupiah(r.total_biaya)}</td>
                : <td className="num">{r.berat_kg} kg</td>}
              <td><StatusBadge status={r.status} /></td>
              {kasir
                ? <td><StatusBadge status={r.status_pembayaran} /></td>
                : <td>{waktu(r.tgl_transaksi)}</td>}
              {kelola && (
                <td>
                  <div className="row-actions">
                    {r.status_pembayaran === "Belum Lunas" && (
                      <button className="btn btn-ghost btn-sm" onClick={() => onBayar(r)}>
                        Lunasi
                      </button>
                    )}
                    <Link className="icon-btn" to={`/admin/transaksi/${r.id}/nota`}
                      aria-label={`Lihat nota ${r.kode_transaksi}`}>
                      <Receipt size={18} aria-hidden="true" />
                    </Link>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Banner({ title, sub, action }) {
  const { user } = useAuth();
  return (
    <section className="hero compact">
      <span className="hb hb1" aria-hidden="true" />
      <span className="hb hb2" aria-hidden="true" />
      <span className="hb hb3" aria-hidden="true" />
      <span className="hb hb4" aria-hidden="true" />

      <div className="hero-text">
        <div className="hero-meta">
          <span className="role-chip">{ROLE_LABEL[user.role]}</span>
        </div>
        <h2>{title}</h2>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {action}
    </section>
  );
}