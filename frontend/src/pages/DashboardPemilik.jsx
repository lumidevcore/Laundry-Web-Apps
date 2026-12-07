import { Link } from "react-router-dom";

import { BarChart3, Receipt, Wallet, TrendingUp } from "lucide-react";
import { useAuth } from "../AuthContext";
import useDashboard from "../useDashboard";

import { EmptyState, ErrorNote, Hero, Panel, StatCard, TransaksiTable, rupiah } from "../ui";

function BarChart({ data }) {
  const max = Math.max(...data.map((d) => d.total), 0);
  if (max === 0)
    return <EmptyState icon={BarChart3} title="Belum ada pendapatan" text="Grafik muncul setelah ada transaksi yang lunas." />;

  const total = data.reduce((a, d) => a + d.total, 0);
  return (
    <div className="bars" role="img" aria-label={`Grafik pendapatan 7 hari terakhir, total ${rupiah(total)}`}>
      {data.map((d) => (
        <div className="bar-col" key={d.tgl} title={`${d.tgl}: ${rupiah(d.total)}`}>
          <div className="bar-track">
            <div className="bar" style={{ height: `${(d.total / max) * 100}%` }} />
          </div>
          <span className="bar-lbl">
            {new Date(`${d.tgl}T00:00:00`).toLocaleDateString("id-ID", { weekday: "short" })}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function DashboardPemilik() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useDashboard();

  return (
    <>
      <Hero
        name={user.nama.split(" ").slice(-1)[0]}
        sub="Gambaran performa usaha laundry Anda."
        action={
          <Link className="btn btn-primary" to="/pemilik/laporan">
            <BarChart3 size={18} aria-hidden="true" /> Laporan lengkap
          </Link>
        }
      />

      {error && <ErrorNote message={error} onRetry={reload} />}

      <div className="stat-grid">
        <StatCard loading={loading} tone="ok" icon={Wallet} label="Pendapatan hari ini" value={rupiah(data?.pendapatan_hari_ini)} hint="Dari transaksi lunas" />
        <StatCard loading={loading} tone="info" icon={TrendingUp} label="Pendapatan bulan ini" value={rupiah(data?.pendapatan_bulan_ini)} hint="Dari transaksi lunas" />
        <StatCard loading={loading} tone="info" icon={Receipt} label="Transaksi hari ini" value={data?.transaksi_hari_ini ?? 0} />
        <StatCard loading={loading} tone="bad" icon={Wallet} label="Belum lunas" value={data?.belum_lunas ?? 0} hint="Menunggu pembayaran" hintOk="Semua transaksi sudah lunas" />
      </div>

      <div className="grid-2">
        <Panel title="Pendapatan 7 hari terakhir">
          {loading
            ? <div className="panel-body"><div className="skeleton" style={{ height: 180 }} aria-hidden="true" /></div>
            : data?.tujuh_hari && <BarChart data={data.tujuh_hari} />}
        </Panel>

        <Panel title="Status cucian">
          <ul className="quick">
            {data && Object.entries(data.per_status).map(([k, v]) => (
              <li key={k}><span style={{ display: "flex", justifyContent: "space-between", padding: "10px 12px" }}><span>{k}</span><b>{v}</b></span></li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Transaksi terbaru" action={<Link className="btn btn-ghost" to="/pemilik/riwayat">Lihat riwayat</Link>}>
        {!loading && data?.daftar?.length === 0
          ? <EmptyState icon={Receipt} title="Belum ada transaksi" text="Transaksi dari kasir akan tampil di sini." />
          : data?.daftar && <TransaksiTable rows={data.daftar} />}
      </Panel>
    </>
  );
}