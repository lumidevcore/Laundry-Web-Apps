export const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const hariIni = () => {
  const t = iso(new Date());
  return { dari: t, sampai: t };
};
export const tujuhHari = () => {
  const d = new Date();
  d.setDate(d.getDate() - 6);
  return { dari: iso(d), sampai: iso(new Date()) };
};
export const bulanIni = () => {
  const n = new Date();
  return { dari: iso(new Date(n.getFullYear(), n.getMonth(), 1)), sampai: iso(n) };
};
export const bulanLalu = () => {
  const n = new Date();
  return {
    dari: iso(new Date(n.getFullYear(), n.getMonth() - 1, 1)),
    sampai: iso(new Date(n.getFullYear(), n.getMonth(), 0)),
  };
};

export const tanggalIndo = (s) =>
  new Date(`${s}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

const PRESET = [
  ["Hari ini", hariIni],
  ["7 hari terakhir", tujuhHari],
  ["Bulan ini", bulanIni],
  ["Bulan lalu", bulanLalu],
];

export default function Rentang({ value, onChange }) {
  const sama = (p) => p.dari === value.dari && p.sampai === value.sampai;
  const salah = value.dari && value.sampai && value.dari > value.sampai;

  return (
    <div className="rentang">
      <div className="rentang-fields">
        <div className="field">
          <label htmlFor="dari">Dari tanggal</label>
          <input id="dari" type="date" className="input" value={value.dari}
            onChange={(e) => onChange({ ...value, dari: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="sampai">Sampai tanggal</label>
          <input id="sampai" type="date" className="input" value={value.sampai}
            onChange={(e) => onChange({ ...value, sampai: e.target.value })} />
        </div>
      </div>
      <div className="chips" role="group" aria-label="Rentang cepat" style={{ marginTop: 0 }}>
        {PRESET.map(([label, fn]) => (
          <button key={label} type="button" className={`chip ${sama(fn()) ? "on" : ""}`}
            aria-pressed={sama(fn())} onClick={() => onChange(fn())}>
            {label}
          </button>
        ))}
      </div>
      {salah && <span className="field-error">Tanggal awal tidak boleh setelah tanggal akhir.</span>}
    </div>
  );
}