import { Link } from "react-router-dom";


import { ClipboardList } from "lucide-react";
import { useAuth } from "../AuthContext";
import useDashboard from "../useDashboard";
import { EmptyState, ErrorNote, Hero, Panel, TransaksiTable } from "../ui";

const ALUR = ["Diterima", "Dicuci", "Dikeringkan", "Disetrika", "Selesai"];
const TONE = {
  Diterima: "#5b7db1", Dicuci: "#2a8fcf", Dikeringkan: "#1fa3a3",
  Disetrika: "#e0a21a", Selesai: "#2f9e5b",
};

export default function DashboardPegawai() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useDashboard();

  return (
    <>
      <Hero
        name={user.nama.split(" ")[0]}
        sub="Pantau cucian yang perlu dikerjakan hari ini."
        action={
          <Link className="btn btn-primary" to="/pegawai/antrean">
            <ClipboardList size={18} aria-hidden="true" /> Buka antrean
          </Link>
        }
      />

      {error && <ErrorNote message={error} onRetry={reload} />}

      <section aria-label="Jumlah cucian per tahap">
        <div className="pipeline">
          {ALUR.map((tahap, i) => (
            <div className="step" key={tahap} style={{ "--tone": TONE[tahap] }}>
              <small>Tahap {i + 1}</small>
              {loading
                ? <div className="skeleton" style={{ height: 30, width: "40%" }} aria-hidden="true" />
                : <b>{data?.per_status?.[tahap] ?? 0}</b>}
              <span className="muted">{tahap}</span>
            </div>
          ))}
        </div>
      </section>

      <Panel title="Antrean terlama" action={<Link className="btn btn-ghost" to="/pegawai/antrean">Lihat semua</Link>}>
        {!loading && data?.daftar?.length === 0
          ? <EmptyState icon={ClipboardList} title="Antrean kosong" text="Tidak ada cucian yang menunggu. Pesanan baru akan muncul di sini." />
          : data?.daftar && <TransaksiTable rows={data.daftar} variant="antrean" />}
        {loading && <div className="panel-body"><div className="skeleton" style={{ height: 120 }} aria-hidden="true" /></div>}
      </Panel>
    </>
  );
}