import { useCallback, useEffect, useMemo, useState } from "react";
import { Receipt, Search } from "lucide-react";
import api from "../api";
import Modal from "../Modal";
import { useToast } from "../Toast";
import { EmptyState, ErrorNote, Panel, TransaksiTable, rupiah } from "../ui";

const FILTER = [
  ["semua", "Semua"],
  ["belum", "Belum lunas"],
  ["lunas", "Lunas"],
];

export default function CariTransaksi() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("semua");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bayar, setBayar] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (kata) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/transaksi", { params: { q: kata } });
      setRows(data);
    } catch {
      setError("Data transaksi gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q, load]);

  const tampil = useMemo(
    () =>
      rows
        .map((r) => ({ ...r, status: r.status_pengerjaan }))
        .filter(
          (r) =>
            filter === "semua" ||
            (filter === "belum" ? r.status_pembayaran === "Belum Lunas" : r.status_pembayaran === "Lunas")
        ),
    [rows, filter]
  );

  const tagihan = tampil
    .filter((r) => r.status_pembayaran === "Belum Lunas")
    .reduce((a, r) => a + r.total_biaya, 0);

  const lunasi = async () => {
    setBusy(true);
    try {
      await api.patch(`/transaksi/${bayar.id}/bayar`);
      toast(`${bayar.kode_transaksi} tercatat lunas.`);
      setBayar(null);
      load(q.trim());
    } catch (err) {
      toast(err.response?.data?.message || "Gagal mencatat pembayaran.", "error");
      setBayar(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="toolbar">
        <div className="search">
          <Search size={18} aria-hidden="true" />
          <input
            className="input" type="search" aria-label="Cari transaksi"
            placeholder="Cari kode transaksi atau nama pelanggan"
            value={q} onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="chips" role="group" aria-label="Filter pembayaran" style={{ marginTop: 0 }}>
          {FILTER.map(([k, label]) => (
            <button key={k} type="button" className={`chip ${filter === k ? "on" : ""}`}
              aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorNote message={error} onRetry={() => load(q.trim())} />}

      <Panel
        title={`Hasil${!loading ? ` (${tampil.length})` : ""}`}
        action={tagihan > 0 && <span className="muted">Belum dibayar: <b>{rupiah(tagihan)}</b></span>}
      >
        {loading && rows.length === 0 ? (
          <div className="panel-body"><div className="skeleton" style={{ height: 140 }} aria-hidden="true" /></div>
        ) : tampil.length === 0 ? (
          <EmptyState icon={Receipt}
            title={q || filter !== "semua" ? "Transaksi tidak ditemukan" : "Belum ada transaksi"}
            text={q || filter !== "semua" ? "Coba kata kunci atau filter lain." : "Transaksi yang dibuat akan muncul di sini."} />
        ) : (
          <TransaksiTable rows={tampil} kelola onBayar={setBayar} />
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