import { useCallback, useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Shirt, Trash2 } from "lucide-react";
import api from "../api";
import Modal from "../Modal";
import { useToast } from "../Toast";
import { EmptyState, ErrorNote, Panel, rupiah } from "../ui";

function FormLayanan({ item, onSaved, onCancel }) {
  const [form, setForm] = useState({
    nama_layanan: item.nama_layanan || "",
    harga_per_kg: item.harga_per_kg ?? "",
  });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (!form.nama_layanan.trim()) v.nama = "Nama layanan wajib diisi.";
    if (!(Number(form.harga_per_kg) > 0)) v.harga = "Harga harus lebih dari 0.";
    setErrs(v);
    if (Object.keys(v).length) return;

    setBusy(true);
    try {
      const body = { nama_layanan: form.nama_layanan, harga_per_kg: Number(form.harga_per_kg) };
      if (item.id) await api.put(`/layanan/${item.id}`, body);
      else await api.post("/layanan", body);
      onSaved(item.id ? "Layanan diperbarui." : "Layanan ditambahkan.");
    } catch (err) {
      setErrs({ umum: err.response?.data?.message || "Gagal menyimpan data." });
      setBusy(false);
    }
  };

  return (
    <form className="modal-form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="l-nama">Nama layanan</label>
        <input id="l-nama" className="input" autoFocus placeholder="Contoh: Cuci Setrika"
          value={form.nama_layanan} aria-invalid={!!errs.nama}
          onChange={(e) => setForm({ ...form, nama_layanan: e.target.value })} />
        {errs.nama && <span className="field-error">{errs.nama}</span>}
      </div>
      <div className="field">
        <label htmlFor="l-harga">Harga per kg (Rp)</label>
        <input id="l-harga" className="input" type="number" inputMode="numeric" min="0" step="500"
          value={form.harga_per_kg} aria-invalid={!!errs.harga}
          onChange={(e) => setForm({ ...form, harga_per_kg: e.target.value })} />
        {errs.harga && <span className="field-error">{errs.harga}</span>}
      </div>

      {errs.umum && <div className="alert" role="alert">{errs.umum}</div>}

      <div className="modal-foot">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Batal</button>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? <><Loader2 size={18} className="spin" aria-hidden="true" /> Menyimpan…</> : "Simpan"}
        </button>
      </div>
    </form>
  );
}

export default function Layanan() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState(null);
  const [hapus, setHapus] = useState(null);
  const [menghapus, setMenghapus] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/layanan");
      setRows(data);
    } catch {
      setError("Data layanan gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const disimpan = (pesan) => {
    setEdit(null);
    toast(pesan);
    load();
  };

  const konfirmasiHapus = async () => {
    setMenghapus(true);
    try {
      await api.delete(`/layanan/${hapus.id}`);
      toast("Layanan dihapus.");
      setHapus(null);
      load();
    } catch (err) {
      toast(err.response?.data?.message || "Gagal menghapus layanan.", "error");
      setHapus(null);
    } finally {
      setMenghapus(false);
    }
  };

  return (
    <>
      <div className="toolbar">
        <p className="muted">Harga dihitung per kilogram cucian.</p>
        <button className="btn btn-primary" onClick={() => setEdit({})}>
          <Plus size={18} aria-hidden="true" /> Tambah layanan
        </button>
      </div>

      {error && <ErrorNote message={error} onRetry={load} />}

      <Panel title={`Daftar layanan${!loading ? ` (${rows.length})` : ""}`}>
        {loading ? (
          <div className="panel-body"><div className="skeleton" style={{ height: 140 }} aria-hidden="true" /></div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Shirt} title="Belum ada layanan"
            text="Tambahkan jenis layanan beserta tarifnya, misalnya Cuci Kering atau Cuci Setrika." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Layanan</th><th className="num">Harga per kg</th><th><span className="sr-only">Aksi</span></th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><b>{r.nama_layanan}</b></td>
                    <td className="num">{rupiah(r.harga_per_kg)}</td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-btn" aria-label={`Ubah ${r.nama_layanan}`} onClick={() => setEdit(r)}>
                          <Pencil size={18} aria-hidden="true" />
                        </button>
                        <button className="icon-btn danger" aria-label={`Hapus ${r.nama_layanan}`} onClick={() => setHapus(r)}>
                          <Trash2 size={18} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Modal open={!!edit} title={edit?.id ? "Ubah layanan" : "Tambah layanan"} onClose={() => setEdit(null)}>
        {edit && <FormLayanan item={edit} onSaved={disimpan} onCancel={() => setEdit(null)} />}
      </Modal>

      <Modal open={!!hapus} title="Hapus layanan?" onClose={() => setHapus(null)}>
        {hapus && (
          <div className="modal-form">
            <p>Layanan <b>{hapus.nama_layanan}</b> akan dihapus permanen.</p>
            <div className="modal-foot">
              <button className="btn btn-ghost" onClick={() => setHapus(null)}>Batal</button>
              <button className="btn btn-danger" onClick={konfirmasiHapus} disabled={menghapus}>
                {menghapus ? "Menghapus…" : "Ya, hapus"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}