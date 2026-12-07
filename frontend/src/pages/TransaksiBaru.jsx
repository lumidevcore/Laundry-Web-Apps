import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Loader2, X } from "lucide-react";
import api from "../api";
import { useToast } from "../Toast";
import { EmptyState, ErrorNote, Panel, rupiah } from "../ui";
import { KAMUS_ANGKA, KAMUS_BAYAR, KAMUS_FRASA, KATA_ABAIKAN, bangunAliasLayanan, parseCepat } from "../kamus";

const PRESET = [1, 2, 3, 5, 7];
const FORM_KOSONG = { pelanggan_id: "", layanan_id: "", berat_kg: "", status_pembayaran: "Belum Lunas" };

function Baris({ ok, label, children }) {
  return (
    <li>
      <span className={ok ? "ok" : "no"} aria-hidden="true">
        {ok ? <Check size={14} /> : <X size={14} />}
      </span>
      <span className="sr-only">{ok ? "Dikenali: " : "Belum: "}</span>
      <span className="muted">{label}:</span> {children}
    </li>
  );
}

export default function TransaksiBaru() {
  const nav = useNavigate();
  const toast = useToast();
  const simpanRef = useRef(null);
  const [pelanggan, setPelanggan] = useState([]);
  const [layanan, setLayanan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState({});
  const [form, setForm] = useState(FORM_KOSONG);
  const [cepat, setCepat] = useState("");
  const [hasil, setHasil] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [p, l] = await Promise.all([api.get("/pelanggan"), api.get("/layanan")]);
        setPelanggan(p.data);
        setLayanan(l.data);
      } catch {
        setError("Data pelanggan atau layanan gagal dimuat.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const alias = useMemo(() => bangunAliasLayanan(layanan), [layanan]);

  const pel = pelanggan.find((p) => String(p.id) === String(form.pelanggan_id));
  const lay = layanan.find((l) => String(l.id) === String(form.layanan_id));
  const berat = parseFloat(String(form.berat_kg).replace(",", "."));
  const beratOk = Number.isFinite(berat) && berat > 0;
  const total = lay && beratOk ? Math.round(berat * lay.harga_per_kg) : 0;

  // ---- Transaksi cepat ----
  const terapkan = () => {
    if (!cepat.trim()) return;
    const h = parseCepat(cepat, { pelanggan, layanan });
    setHasil(h);
    setErrs({});
    setForm({
      pelanggan_id: h.pelanggan ? String(h.pelanggan.id) : "",
      layanan_id: h.layanan ? String(h.layanan.id) : "",
      berat_kg: h.berat != null ? String(h.berat).replace(".", ",") : "",
      status_pembayaran: h.bayar || "Belum Lunas",
    });
    if (h.pelanggan && h.layanan && h.berat > 0) setTimeout(() => simpanRef.current?.focus(), 0);
  };

  const pilihKandidat = (p) => {
    setForm((f) => ({ ...f, pelanggan_id: String(p.id) }));
    setHasil((h) => ({ ...h, pelanggan: p, kandidat: [] }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const v = {};
    if (!form.pelanggan_id) v.pelanggan = "Pilih pelanggan.";
    if (!form.layanan_id) v.layanan = "Pilih jenis layanan.";
    if (!beratOk || berat < 0.1 || berat > 500) v.berat = "Isi berat antara 0,1 dan 500 kg.";
    setErrs(v);
    if (Object.keys(v).length) return;

    setBusy(true);
    try {
      const { data } = await api.post("/transaksi", {
        pelanggan_id: Number(form.pelanggan_id),
        layanan_id: Number(form.layanan_id),
        berat_kg: berat,
        status_pembayaran: form.status_pembayaran,
      });
      toast(`Transaksi ${data.kode_transaksi} tersimpan.`);
      nav(`/admin/transaksi/${data.id}/nota`);
    } catch (err) {
      setErrs({ umum: err.response?.data?.message || "Gagal menyimpan transaksi." });
      setBusy(false);
    }
  };

  if (loading) return <div className="skeleton" style={{ height: 320 }} aria-hidden="true" />;
  if (error) return <ErrorNote message={error} />;

  if (pelanggan.length === 0 || layanan.length === 0)
    return (
      <Panel title="Data belum lengkap">
        <EmptyState title="Lengkapi data master dulu"
          text="Transaksi membutuhkan minimal satu pelanggan dan satu layanan." />
        <div className="modal-foot" style={{ padding: "0 20px 20px", justifyContent: "center" }}>
          {pelanggan.length === 0 && <Link className="btn btn-ghost" to="/admin/pelanggan">Tambah pelanggan</Link>}
          {layanan.length === 0 && <Link className="btn btn-ghost" to="/admin/layanan">Tambah layanan</Link>}
        </div>
      </Panel>
    );

  return (
    <form className="trx-grid" onSubmit={submit} noValidate>
      <div className="stack">
        <Panel title="Transaksi cepat">
          <div className="panel-body">
            <div className="field">
              <label htmlFor="cepat">Ketik satu baris, lalu tekan Enter</label>
              <div className="cepat">
                <input
                  id="cepat" className="input" autoFocus autoComplete="off"
                  placeholder="Contoh: budi 2,5 cs lunas"
                  value={cepat} onChange={(e) => setCepat(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); terapkan(); } }}
                />
                <button type="button" className="btn btn-ghost" onClick={terapkan}>Terapkan</button>
              </div>
              <small className="muted">
                Urutan bebas: nama pelanggan, berat, layanan (singkatan boleh), dan lunas/belum.
                Jika semua terbaca, tekan Enter sekali lagi untuk menyimpan.
              </small>
            </div>

            {hasil && (
              <ul className="hasil" aria-live="polite">
                <Baris ok={!!hasil.pelanggan} label="Pelanggan">
                  {hasil.pelanggan ? <b>{hasil.pelanggan.nama}</b>
                    : hasil.kandidat.length > 1 ? (
                      <>
                        Pilih salah satu:{" "}
                        {hasil.kandidat.map((p) => (
                          <button key={p.id} type="button" className="chip" onClick={() => pilihKandidat(p)}>
                            {p.nama}{p.no_hp ? ` · ${p.no_hp}` : ""}
                          </button>
                        ))}
                      </>
                    ) : hasil.sisa ? <>“{hasil.sisa}” tidak ditemukan. <Link to="/admin/pelanggan"><u>Tambah pelanggan</u></Link></>
                    : "belum disebut"}
                </Baris>
                <Baris ok={!!hasil.layanan} label="Layanan">
                  {hasil.layanan
                    ? <><b>{hasil.layanan.nama_layanan}</b> ({rupiah(hasil.layanan.harga_per_kg)}/kg)</>
                    : "tidak dikenali. Pilih manual di bawah atau lihat kamus."}
                </Baris>
                <Baris ok={hasil.berat > 0} label="Berat">
                  {hasil.berat > 0 ? <b>{hasil.berat} kg</b> : "belum disebut"}
                </Baris>
                <Baris ok label="Pembayaran">
                  <b>{hasil.bayar || "Belum Lunas"}</b>{!hasil.bayar && " (bawaan)"}
                </Baris>
              </ul>
            )}

            <details className="kamus">
              <summary>Lihat kamus singkatan</summary>
              <div className="kamus-grid">
                <div>
                  <h4>Layanan</h4>
                  <div className="tags">
                    {[...alias.entries()].map(([k, l]) => <code key={k}>{k} → {l.nama_layanan}</code>)}
                  </div>
                </div>
                <div>
                  <h4>Pembayaran</h4>
                  <div className="tags">
                    {Object.entries(KAMUS_BAYAR).map(([k, v]) => <code key={k}>{k} → {v}</code>)}
                  </div>
                </div>
                <div>
                  <h4>Angka berat</h4>
                  <div className="tags">
                    {Object.entries(KAMUS_ANGKA).map(([k, v]) => <code key={k}>{k} → {v}</code>)}
                  </div>
                </div>
                <div>
              <h4>Frasa</h4>
             <div className="tags">
                {Object.entries(KAMUS_FRASA).map(([k, v]) => <code key={k}>{k} → {v}</code>)}
              </div>
            </div>
        <div>
            <h4>Kata yang diabaikan</h4>
                <div className="tags">{KATA_ABAIKAN.map((k) => <code key={k}>{k}</code>)}</div>
            </div>
                <p>Menambah singkatan: edit file <code>src/kamus.js</code>.</p>
              </div>
            </details>
          </div>
        </Panel>

        <Panel title="1. Pelanggan">
          <div className="panel-body field">
            <label htmlFor="pelanggan" className="sr-only">Pelanggan</label>
            <select id="pelanggan" className="input" value={form.pelanggan_id}
              aria-invalid={!!errs.pelanggan}
              onChange={(e) => setForm({ ...form, pelanggan_id: e.target.value })}>
              <option value="">Pilih pelanggan…</option>
              {pelanggan.map((p) => (
                <option key={p.id} value={p.id}>{p.nama}{p.no_hp ? ` — ${p.no_hp}` : ""}</option>
              ))}
            </select>
            {errs.pelanggan && <span className="field-error">{errs.pelanggan}</span>}
            <small className="muted">
              Pelanggan baru? <Link to="/admin/pelanggan"><u>Tambahkan dulu di sini</u></Link>.
            </small>
          </div>
        </Panel>

        <Panel title="2. Jenis layanan">
          <fieldset className="panel-body">
            <legend className="sr-only">Jenis layanan</legend>
            <div className="choices">
              {layanan.map((l) => (
                <label key={l.id} className={`choice ${String(form.layanan_id) === String(l.id) ? "on" : ""}`}>
                  <input type="radio" name="layanan" value={l.id}
                    checked={String(form.layanan_id) === String(l.id)}
                    onChange={(e) => setForm({ ...form, layanan_id: e.target.value })} />
                  <span className="choice-name">{l.nama_layanan}</span>
                  <span className="choice-price">{rupiah(l.harga_per_kg)}<small> / kg</small></span>
                </label>
              ))}
            </div>
            {errs.layanan && <span className="field-error" style={{ display: "block", marginTop: 10 }}>{errs.layanan}</span>}
          </fieldset>
        </Panel>

        <Panel title="3. Berat cucian">
          <div className="panel-body field">
            <label htmlFor="berat" className="sr-only">Berat dalam kilogram</label>
            <input id="berat" className="input" inputMode="decimal" placeholder="Contoh: 2,5"
              value={form.berat_kg} aria-invalid={!!errs.berat}
              onChange={(e) => setForm({ ...form, berat_kg: e.target.value })} />
            {errs.berat && <span className="field-error">{errs.berat}</span>}
            <div className="chips" role="group" aria-label="Pilihan cepat berat">
              {PRESET.map((b) => (
                <button key={b} type="button" className={`chip ${berat === b ? "on" : ""}`}
                  onClick={() => setForm({ ...form, berat_kg: String(b) })}>
                  {b} kg
                </button>
              ))}
            </div>
          </div>
        </Panel>

        <Panel title="4. Pembayaran">
          <fieldset className="panel-body">
            <legend className="sr-only">Status pembayaran</legend>
            <div className="seg">
              {["Belum Lunas", "Lunas"].map((s) => (
                <label key={s} className={`choice ${form.status_pembayaran === s ? "on" : ""}`}>
                  <input type="radio" name="bayar" value={s}
                    checked={form.status_pembayaran === s}
                    onChange={() => setForm({ ...form, status_pembayaran: s })} />
                  <span className="choice-name">{s}</span>
                  <span className="choice-price">
                    <small>{s === "Lunas" ? "Dibayar sekarang" : "Dibayar saat diambil"}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </Panel>
      </div>

      <aside className="summary" aria-live="polite">
        <Panel title="Ringkasan">
          <div className="panel-body sum">
            <dl>
              <div><dt>Pelanggan</dt><dd>{pel?.nama || "—"}</dd></div>
              <div><dt>Layanan</dt><dd>{lay?.nama_layanan || "—"}</dd></div>
              <div><dt>Berat</dt><dd>{beratOk ? `${berat} kg` : "—"}</dd></div>
              <div><dt>Harga per kg</dt><dd>{lay ? rupiah(lay.harga_per_kg) : "—"}</dd></div>
              <div><dt>Pembayaran</dt><dd>{form.status_pembayaran}</dd></div>
            </dl>
            <div className="sum-total"><span>Total</span><b>{rupiah(total)}</b></div>
            {errs.umum && <div className="alert" role="alert" style={{ marginBottom: 12 }}>{errs.umum}</div>}
            <button ref={simpanRef} className="btn btn-primary btn-block" disabled={busy}>
              {busy
                ? <><Loader2 size={18} className="spin" aria-hidden="true" /> Menyimpan…</>
                : "Simpan & lihat nota"}
            </button>
          </div>
        </Panel>
      </aside>
    </form>
  );
}