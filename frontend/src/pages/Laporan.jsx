import { useCallback, useEffect, useState } from "react";
import { Clock, Download, Package, Printer, Receipt, Wallet } from "lucide-react";
import api from "../api";
import Rentang, { bulanIni, tanggalIndo } from "../Rentang";
import { EmptyState, ErrorNote, Panel, StatCard, rupiah } from "../ui";

function unduhCsv(nama, baris) {
  const isi =
    "\uFEFF" +
    baris.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([isi], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Laporan() {
  const [rentang, setRentang] = useState(bulanIni());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const valid = rentang.dari && rentang.sampai && rentang.dari <= rentang.sampai;

  const load = useCallback(async () => {
    if (!valid) { setLoading(false); return; }
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/laporan/pendapatan", { params: rentang });
      setData(data);
    } catch (err) {
      setError(err.response?.data?.message || "Laporan gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [rentang, valid]);

  useEffect(() => { load(); }, [load]);

  const s = data?.ringkasan;
  const hari = data ? data.per_hari.filter((h) => h.jumlah > 0) : [];
  const kosong = !loading && data && s.jumlah === 0;

  const csv = () =>
    unduhCsv(`laporan-${rentang.dari}_${rentang.sampai}.csv`, [
      ["Laporan Pendapatan", `${rentang.dari} s/d ${rentang.sampai}`],
      [],
      ["Tanggal", "Jumlah transaksi", "Pendapatan (lunas)", "Belum lunas"],
      ...hari.map((h) => [h.tgl, h.jumlah, h.pendapatan, h.belum_lunas]),
      ["Total", s.jumlah, s.pendapatan, s.belum_nominal],
      [],
      ["Layanan", "Jumlah transaksi", "Berat (kg)", "Pendapatan (lunas)"],
      ...data.per_layanan.map((l) => [l.layanan, l.jumlah, l.berat, l.pendapatan]),
    ]);

  return (
    <>
      <div className="filter-bar no-print">
        <Rentang value={rentang} onChange={setRentang} />
        <div className="filter-actions">
          <button className="btn btn-ghost" disabled={!data} onClick={() => window.print()}>
            <Printer size={18} aria-hidden="true" /> Cetak
          </button>
          <button className="btn btn-ghost" disabled={!data || s.jumlah === 0} onClick={csv}>
            <Download size={18} aria-hidden="true" /> Unduh CSV
          </button>
        </div>
      </div>

      <h2 className="print-only">
        Laporan Pendapatan, {tanggalIndo(rentang.dari)} sampai {tanggalIndo(rentang.sampai)}
      </h2>

      {error && <ErrorNote message={error} onRetry={load} />}

      <div className="stat-grid">
        <StatCard loading={loading && !data} tone="ok" icon={Wallet} label="Pendapatan"
          value={rupiah(s?.pendapatan)} hint="Dari transaksi lunas" />
        <StatCard loading={loading && !data} tone="info" icon={Receipt} label="Total transaksi"
          value={s?.jumlah ?? 0} hint="Pesanan pada rentang ini" />
        <StatCard loading={loading && !data} tone={s?.belum_nominal > 0 ? "bad" : "ok"} icon={Clock}
          label="Belum dibayar" value={rupiah(s?.belum_nominal)}
          hint={s?.belum_jumlah > 0 ? `${s.belum_jumlah} transaksi belum lunas` : "Semua transaksi sudah lunas"} />
        <StatCard loading={loading && !data} tone="info" icon={Package} label="Total berat"
          value={`${s?.total_berat ?? 0} kg`} hint="Cucian yang diterima" />
      </div>

      {kosong ? (
        <Panel title="Rekap">
          <EmptyState icon={Receipt} title="Belum ada transaksi"
            text="Tidak ada transaksi pada rentang tanggal ini. Coba pilih rentang lain." />
        </Panel>
      ) : (
        data && (
          <div className="grid-2">
            <Panel title="Rekap per hari">
              <div className="table-wrap">
                <table className="table compact">
                  <thead>
                    <tr>
                      <th>Tanggal</th><th className="num">Transaksi</th>
                      <th className="num">Pendapatan</th><th className="num">Belum lunas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hari.map((h) => (
                      <tr key={h.tgl}>
                        <td>{tanggalIndo(h.tgl)}</td>
                        <td className="num">{h.jumlah}</td>
                        <td className="num">{rupiah(h.pendapatan)}</td>
                        <td className="num">{rupiah(h.belum_lunas)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td>Total</td>
                      <td className="num">{s.jumlah}</td>
                      <td className="num">{rupiah(s.pendapatan)}</td>
                      <td className="num">{rupiah(s.belum_nominal)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </Panel>

            <Panel title="Per layanan">
              <div className="table-wrap">
                <table className="table compact">
                  <thead>
                    <tr><th>Layanan</th><th className="num">Transaksi</th><th className="num">Pendapatan</th></tr>
                  </thead>
                  <tbody>
                    {data.per_layanan.map((l) => (
                      <tr key={l.layanan}>
                        <td><b>{l.layanan}</b><br /><span className="muted">{l.berat} kg</span></td>
                        <td className="num">{l.jumlah}</td>
                        <td className="num">{rupiah(l.pendapatan)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
        )
      )}

      <p className="note">
        Pendapatan dihitung dari transaksi berstatus Lunas, berdasarkan tanggal transaksi dibuat.
        Hari tanpa transaksi tidak ditampilkan.
      </p>
    </>
  );
}