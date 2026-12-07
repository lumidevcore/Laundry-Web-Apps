import { useState } from "react";
import { Link } from "react-router-dom";


import { Clock, PackageCheck, Plus, Receipt, Wallet } from "lucide-react";
import api from "../api";
import Modal from "../Modal";
import { useAuth } from "../AuthContext";
import { useToast } from "../Toast";
import useDashboard from "../useDashboard";
import {
  EmptyState, ErrorNote, Hero, Panel, StatCard, TransaksiTable, rupiah,
}  
from "../ui";
export default function DashboardAdmin() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useDashboard();
  const [bayar, setBayar] = useState(null);
  const [busy, setBusy] = useState(false);

  const s = data?.per_status;
  const proses = s ? s.Dicuci + s.Dikeringkan + s.Disetrika : 0;

  const lunasi = async () => {
    setBusy(true);
    try {
      await api.patch(`/transaksi/${bayar.id}/bayar`);
      toast(`${bayar.kode_transaksi} tercatat lunas.`);
      setBayar(null);
      reload();
    } catch (err) {
      toast(err.response?.data?.message || "Gagal mencatat pembayaran.", "error");
      setBayar(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Hero
        name={user.nama.split(" ")[0]}
        sub="Ringkasan operasional laundry hari ini."
        action={
          <Link className="btn btn-primary" to="/admin/transaksi/baru">
            <Plus size={18} aria-hidden="true" /> Transaksi baru
          </Link>
        }
      />

      {error && <ErrorNote message={error} onRetry={reload} />}

      <div className="stat-grid">
        <StatCard loading={loading && !data} tone="info" icon={Receipt} label="Transaksi hari ini" value={data?.transaksi_hari_ini ?? 0} hint="Pesanan masuk hari ini" />
        <StatCard loading={loading && !data} tone="warn" icon={Clock} label="Sedang diproses" value={proses} hint="Dicuci, dikeringkan, disetrika" />
        <StatCard loading={loading && !data} tone="ok" icon={PackageCheck} label="Siap diambil" value={s?.Selesai ?? 0} hint="Menunggu pelanggan" />
        <StatCard loading={loading && !data} tone="bad" icon={Wallet} label="Belum lunas" value={data?.belum_lunas ?? 0} hint="Perlu ditagih saat pengambilan" hintOk="Semua transaksi sudah lunas" />
      </div>

      <Panel
        title="Transaksi terbaru"
        action={<Link className="btn btn-ghost" to="/admin/transaksi">Lihat semua</Link>}
      >
        {loading && !data ? (
          <div className="panel-body"><div className="skeleton" style={{ height: 120 }} aria-hidden="true" /></div>
        ) : data?.daftar?.length === 0 ? (
          <EmptyState icon={Receipt} title="Belum ada transaksi"
            text="Buat transaksi pertama untuk mulai mencatat pesanan pelanggan." />
        ) : (
          data?.daftar && <TransaksiTable rows={data.daftar} kelola onBayar={setBayar} />
        )}
      </Panel>

      <Modal open={!!bayar} title="Catat pelunasan?" onClose={() => setBayar(null)}>
        {bayar && (
          <div className="modal-form">
            <p>
              <b>{bayar.pelanggan}</b> membayar <b>{rupiah(bayar.total_biaya)}</b> untuk
              transaksi {bayar.kode_transaksi}.
            </p>
            <div className="modal-foot">
              <button className="btn btn-ghost" onClick={() => setBayar(null)}>Batal</button>
              <button className="btn btn-primary" onClick={lunasi} disabled={busy}>
                {busy ? "Menyimpan…" : "Ya, sudah dibayar"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}