import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, Plus, Printer } from "lucide-react";
import api from "../api";
import { useToast } from "../Toast";
import { APP_NAME, ErrorNote, rupiah } from "../ui";

export default function Nota() {
  const { id } = useParams();
  const toast = useToast();
  const [t, setT] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/transaksi/${id}`);
      setT(data);
    } catch (err) {
      setError(err.response?.data?.message || "Nota gagal dimuat.");
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const tandaiLunas = async () => {
    setBusy(true);
    try {
      await api.patch(`/transaksi/${id}/bayar`);
      toast("Pembayaran dicatat sebagai lunas.");
      await load();
    } catch (err) {
      toast(err.response?.data?.message || "Gagal memperbarui pembayaran.", "error");
    } finally {
      setBusy(false);
    }
  };

  if (error) return <ErrorNote message={error} />;
  if (!t) return <div className="skeleton" style={{ height: 380 }} aria-hidden="true" />;

  const lunas = t.status_pembayaran === "Lunas";

  return (
    <div className="nota-wrap">
      <div className="nota-actions no-print">
        <button className="btn btn-primary" onClick={() => window.print()}>
          <Printer size={18} aria-hidden="true" /> Cetak nota
        </button>
        {!lunas && (
          <button className="btn btn-ghost" onClick={tandaiLunas} disabled={busy}>
            <Check size={18} aria-hidden="true" /> Tandai lunas
          </button>
        )}
        <Link className="btn btn-ghost" to="/admin/transaksi/baru">
          <Plus size={18} aria-hidden="true" /> Transaksi baru
        </Link>
      </div>

      <article className="nota" aria-label={`Nota ${t.kode_transaksi}`}>
        <header className="nota-head">
          <b>{APP_NAME}</b>
          <span>Nota transaksi laundry</span>
        </header>
        <hr />
        <dl>
          <div><dt>Kode</dt><dd>{t.kode_transaksi}</dd></div>
          <div><dt>Tanggal</dt><dd>{new Date(t.tgl_transaksi).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}</dd></div>
          <div><dt>Kasir</dt><dd>{t.kasir}</dd></div>
          <div><dt>Pelanggan</dt><dd>{t.pelanggan}</dd></div>
          {t.no_hp && <div><dt>No. HP</dt><dd>{t.no_hp}</dd></div>}
        </dl>
        <hr />
        <dl>
          <div><dt>Layanan</dt><dd>{t.layanan}</dd></div>
          <div><dt>Berat</dt><dd>{t.berat_kg} kg</dd></div>
          <div><dt>Harga per kg</dt><dd>{rupiah(t.harga_satuan)}</dd></div>
        </dl>
        <hr />
        <div className="nota-total"><span>TOTAL</span><b>{rupiah(t.total_biaya)}</b></div>
        <div className={`nota-stamp ${lunas ? "lunas" : "belum"}`}>
          {lunas ? "LUNAS" : "BELUM LUNAS"}
        </div>
        <hr />
        <p className="nota-foot">
          Status cucian: <b>{t.status_pengerjaan}</b><br />
          Terima kasih. Tunjukkan nota ini saat mengambil cucian.
        </p>
      </article>
    </div>
  );
}