import { useCallback, useEffect, useState } from "react";
import { History, Search } from "lucide-react";
import api from "../api";
import Rentang, { bulanIni } from "../Rentang";
import { EmptyState, ErrorNote, Panel, StatusBadge, rupiah, waktu } from "../ui";

const FILTER = [
  ["semua", "Semua"],
  ["lunas", "Lunas"],
  ["belum", "Belum lunas"],
];

export default function Riwayat() {
  const [rentang, setRentang] = useState(bulanIni());
  const [q, setQ] = useState("");
  const [bayar, setBayar] = useState("semua");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const valid = rentang.dari && rentang.sampai && rentang.dari <= rentang.sampai;

  const load = useCallback(async () => {
    if (!valid) { setRows([]); setLoading(false); return; }
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/laporan/riwayat", {
        params: { dari: rentang.dari, sampai: rentang.sampai, q: q.trim(), bayar },
      });
      setRows(data);
    } catch (err) {
      setError(err.response?.data?.message || "Riwayat gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [rentang, q, bayar, valid]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const total = rows.reduce((a, r) => a + r.total_biaya, 0);

  return (
    <>
      <div className="filter-bar">
        <Rentang value={rentang} onChange={setRentang} />
        <div className="toolbar">
          <div className="search">
            <Search size={18} aria-hidden="true" />
            <input className="input" type="search" aria-label="Cari transaksi"
              placeholder="Cari kode transaksi atau nama pelanggan"
              value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="chips" role="group" aria-label="Filter pembayaran" style={{ marginTop: 0 }}>
            {FILTER.map(([k, label]) => (
              <button key={k} type="button" className={`chip ${bayar === k ? "on" : ""}`}
                aria-pressed={bayar === k} onClick={() => setBayar(k)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && <ErrorNote message={error} onRetry={load} />}

      <Panel title={`Transaksi${!loading ? ` (${rows.length})` : ""}`}>
        {loading && rows.length === 0 ? (
          <div className="panel-body"><div className="skeleton" style={{ height: 160 }} aria-hidden="true" /></div>
        ) : rows.length === 0 ? (
          <EmptyState icon={History} title="Tidak ada transaksi"
            text="Coba ubah rentang tanggal, kata kunci, atau filter pembayaran." />
        ) : (
          <div className="table-wrap">
            <table className="table compact">
              <thead>
                <tr>
                  <th>Kode</th><th>Waktu</th><th>Pelanggan</th><th>Layanan</th>
                  <th className="num">Berat</th><th className="num">Total</th>
                  <th>Pengerjaan</th><th>Pembayaran</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><b>{r.kode_transaksi}</b></td>
                    <td>{waktu(r.tgl_transaksi)}</td>
                    <td>{r.pelanggan}</td>
                    <td>{r.layanan}</td>
                    <td className="num">{r.berat_kg} kg</td>
                    <td className="num">{rupiah(r.total_biaya)}</td>
                    <td><StatusBadge status={r.status_pengerjaan} /></td>
                    <td><StatusBadge status={r.status_pembayaran} /></td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={5}>Nilai seluruh transaksi di atas</td>
                  <td className="num">{rupiah(total)}</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Panel>

      {rows.length === 500 && (
        <p className="note">Menampilkan 500 transaksi terbaru. Persempit rentang tanggal untuk melihat sisanya.</p>
      )}
    </>
  );
}