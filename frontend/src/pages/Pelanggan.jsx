import { useCallback, useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import api from "../api";
import Modal from "../Modal";
import { useToast } from "../Toast";
import { EmptyState, ErrorNote, Panel } from "../ui";

function FormPelanggan({ item, onSaved, onCancel }) {
  const [form, setForm] = useState({
    nama: item.nama || "",
    no_hp: item.no_hp || "",
    alamat: item.alamat || "",
  });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (!form.nama.trim()) v.nama = "Nama wajib diisi.";
    if (form.no_hp && !/^[0-9+\-\s]{8,20}$/.test(form.no_hp)) v.no_hp = "Nomor HP tidak valid.";
    setErrs(v);
    if (Object.keys(v).length) return;

    setBusy(true);
    try {
      if (item.id) await api.put(`/pelanggan/${item.id}`, form);
      else await api.post("/pelanggan", form);
      onSaved(item.id ? "Data pelanggan diperbarui." : "Pelanggan ditambahkan.");
    } catch (err) {
      setErrs({ umum: err.response?.data?.message || "Gagal menyimpan data." });
      setBusy(false);
    }
  };

  return (
    <form className="modal-form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="p-nama">Nama pelanggan</label>
        <input id="p-nama" className="input" autoFocus value={form.nama}
          aria-invalid={!!errs.nama} aria-describedby={errs.nama ? "p-nama-err" : undefined}
          onChange={(e) => setForm({ ...form, nama: e.target.value })} />
        {errs.nama && <span id="p-nama-err" className="field-error">{errs.nama}</span>}
      </div>
      <div className="field">
        <label htmlFor="p-hp">Nomor HP</label>
        <input id="p-hp" className="input" inputMode="tel" placeholder="Contoh: 0812 3456 7890"
          value={form.no_hp} aria-invalid={!!errs.no_hp}
          onChange={(e) => setForm({ ...form, no_hp: e.target.value })} />
        {errs.no_hp && <span className="field-error">{errs.no_hp}</span>}
      </div>
      <div className="field">
        <label htmlFor="p-alamat">Alamat</label>
        <textarea id="p-alamat" className="input" value={form.alamat}
          onChange={(e) => setForm({ ...form, alamat: e.target.value })} />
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

export default function Pelanggan() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState(null); // null = tertutup, {} = baru, {id,...} = ubah
  const [hapus, setHapus] = useState(null);
  const [menghapus, setMenghapus] = useState(false);

  const load = useCallback(async (kata) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/pelanggan", { params: { q: kata } });
      setRows(data);
    } catch {
      setError("Data pelanggan gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q, load]);

  const disimpan = (pesan) => {
    setEdit(null);
    toast(pesan);
    load(q.trim());
  };

  const konfirmasiHapus = async () => {
    setMenghapus(true);
    try {
      await api.delete(`/pelanggan/${hapus.id}`);
      toast("Pelanggan dihapus.");
      setHapus(null);
      load(q.trim());
    } catch (err) {
      toast(err.response?.data?.message || "Gagal menghapus pelanggan.", "error");
      setHapus(null);
    } finally {
      setMenghapus(false);
    }
  };

  return (
    <>
      <div className="toolbar">
        <div className="search">
          <Search size={18} aria-hidden="true" />
          <input className="input" type="search" placeholder="Cari nama atau nomor HP"
            aria-label="Cari pelanggan" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button className="btn btn-primary" onClick={() => setEdit({})}>
          <Plus size={18} aria-hidden="true" /> Tambah pelanggan
        </button>
      </div>

      {error && <ErrorNote message={error} onRetry={() => load(q.trim())} />}

      <Panel title={`Daftar pelanggan${!loading ? ` (${rows.length})` : ""}`}>
        {loading ? (
          <div className="panel-body"><div className="skeleton" style={{ height: 140 }} aria-hidden="true" /></div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Users}
            title={q ? "Pelanggan tidak ditemukan" : "Belum ada pelanggan"}
            text={q ? "Coba kata kunci lain." : "Tambahkan pelanggan pertama untuk mulai mencatat transaksi."} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Nama</th><th>Nomor HP</th><th>Alamat</th><th>Terdaftar</th><th><span className="sr-only">Aksi</span></th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><b>{r.nama}</b></td>
                    <td>{r.no_hp || "—"}</td>
                    <td className="wrap">{r.alamat || "—"}</td>
                    <td>{new Date(r.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-btn" aria-label={`Ubah ${r.nama}`} onClick={() => setEdit(r)}>
                          <Pencil size={18} aria-hidden="true" />
                        </button>
                        <button className="icon-btn danger" aria-label={`Hapus ${r.nama}`} onClick={() => setHapus(r)}>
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

      <Modal open={!!edit} title={edit?.id ? "Ubah pelanggan" : "Tambah pelanggan"} onClose={() => setEdit(null)}>
        {edit && <FormPelanggan item={edit} onSaved={disimpan} onCancel={() => setEdit(null)} />}
      </Modal>

      <Modal open={!!hapus} title="Hapus pelanggan?" onClose={() => setHapus(null)}>
        {hapus && (
          <div className="modal-form">
            <p>Data <b>{hapus.nama}</b> akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.</p>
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