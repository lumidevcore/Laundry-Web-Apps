import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, ClipboardList, RefreshCw, Undo2 } from "lucide-react";
import api from "../api";
import { useToast } from "../Toast";
import { EmptyState, ErrorNote, StatusBadge, waktu } from "../ui";

const ALUR = ["Diterima", "Dicuci", "Dikeringkan", "Disetrika", "Selesai", "Diambil"];

// Label tombol = aksi yang akan dilakukan dari status saat ini
const TOMBOL = {
  Diterima: "Mulai cuci",
  Dicuci: "Pindah ke pengeringan",
  Dikeringkan: "Mulai setrika",
  Disetrika: "Tandai selesai",
  Selesai: "Serahkan ke pelanggan",
};

function lama(tgl) {
  const menit = Math.max(0, Math.round((Date.now() - new Date(tgl).getTime()) / 60000));
  if (menit < 1) return "baru saja";
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  return `${Math.floor(jam / 24)} hari lalu`;
}

export default function Antrean() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState("Semua");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [proses, setProses] = useState(null);

  const load = useCallback(async (diam = false) => {
    if (!diam) setLoading(true);
    try {
      const { data } = await api.get("/antrean");
      setRows(data);
      setError("");
    } catch {
      if (!diam) setError("Antrean gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Muat saat dibuka, lalu perbarui otomatis tiap 30 detik
  useEffect(() => {
    load();
    const t = setInterval(() => load(true), 30000);
    return () => clearInterval(t);
  }, [load]);

  const pindah = async (r, arah) => {
    const tujuan = ALUR[ALUR.indexOf(r.status) + arah];
    setProses(r.id);
    try {
      await api.patch(`/antrean/${r.id}/status`, { status: tujuan });
      toast(`${r.kode_transaksi} → ${tujuan}`);
    } catch (err) {
      toast(err.response?.data?.message || "Gagal memperbarui status.", "error");
    } finally {
      await load(true);
      setProses(null);
    }
  };

  const filterList = ["Semua", ...ALUR.slice(0, 5)];
  const jumlah = (s) => (s === "Semua" ? rows.length : rows.filter((r) => r.status === s).length);
  const tampil = useMemo(
    () => (filter === "Semua" ? rows : rows.filter((r) => r.status === filter)),
    [rows, filter]
  );

  return (
    <>
      <div className="toolbar">
        <div className="chips" role="group" aria-label="Filter tahap" style={{ marginTop: 0 }}>
          {filterList.map((s) => (
            <button key={s} type="button" className={`chip ${filter === s ? "on" : ""}`}
              aria-pressed={filter === s} onClick={() => setFilter(s)}>
              {s} ({jumlah(s)})
            </button>
          ))}
        </div>
        <button className="btn btn-ghost" onClick={() => load()}>
          <RefreshCw size={17} aria-hidden="true" /> Muat ulang
        </button>
      </div>

      {error && <ErrorNote message={error} onRetry={() => load()} />}

      {loading && rows.length === 0 ? (
        <div className="skeleton" style={{ height: 200 }} aria-hidden="true" />
      ) : tampil.length === 0 ? (
        <div className="panel">
          <EmptyState icon={ClipboardList}
            title={filter === "Semua" ? "Antrean kosong" : `Tidak ada cucian "${filter}"`}
            text="Pesanan baru dari kasir akan muncul di sini. Halaman diperbarui otomatis tiap 30 detik." />
        </div>
      ) : (
        <ul className="antrean">
          {tampil.map((r) => {
            const idx = ALUR.indexOf(r.status);
            return (
              <li key={r.id} className="job">
                <div className="job-top">
                  <b>{r.kode_transaksi}</b>
                  <StatusBadge status={r.status} />
                </div>
                <div className="job-name">{r.pelanggan}</div>
                <div className="job-meta">{r.layanan} · {r.berat_kg} kg</div>
                <div className="job-time">Masuk {lama(r.tgl_transaksi)} · {waktu(r.tgl_transaksi)}</div>
                <div className="mini" aria-hidden="true">
                  {ALUR.slice(0, 5).map((_, k) => <i key={k} className={k <= idx ? "on" : ""} />)}
                </div>
                <div className="job-actions">
                  <button className="btn btn-primary" disabled={proses === r.id} onClick={() => pindah(r, 1)}>
                    {TOMBOL[r.status]} <ArrowRight size={17} aria-hidden="true" />
                  </button>
                  {idx > 0 && (
                    <button className="icon-btn" disabled={proses === r.id}
                      title={`Kembalikan ke ${ALUR[idx - 1]}`}
                      aria-label={`Kembalikan ${r.kode_transaksi} ke ${ALUR[idx - 1]}`}
                      onClick={() => pindah(r, -1)}>
                      <Undo2 size={18} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}