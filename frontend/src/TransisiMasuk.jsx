import { ROLE_LABEL } from "./menu";

const GELEMBUNG = [
  { l: "8%", s: 34, d: "0s" },
  { l: "22%", s: 18, d: "-1.4s" },
  { l: "38%", s: 52, d: "-2.6s" },
  { l: "61%", s: 24, d: "-0.8s" },
  { l: "76%", s: 44, d: "-3.4s" },
  { l: "90%", s: 20, d: "-2s" },
];

export default function TransisiMasuk({ info }) {
  if (!info) return null;
  const nama = info.nama.split(" ")[0];

  return (
    <div className={`tm ${info.fase}`} role="status" aria-live="polite">
      {GELEMBUNG.map((g, i) => (
        <i key={i} className="tm-b" aria-hidden="true"
          style={{ left: g.l, width: g.s, height: g.s, animationDelay: g.d }} />
      ))}

      <div className="tm-center">
        <svg className="tm-svg" viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <clipPath id="tmClip"><circle cx="60" cy="60" r="46" /></clipPath>
          </defs>
          <circle cx="60" cy="60" r="56" fill="#e3eef1" stroke="#a5c0c7" strokeWidth="3" />
          <circle cx="60" cy="60" r="46" fill="#0d3540" />
          <g clipPath="url(#tmClip)">
            <g className="tm-spin">
              <ellipse cx="44" cy="50" rx="13" ry="7" fill="#f6c453" transform="rotate(-25 44 50)" />
              <ellipse cx="78" cy="70" rx="12" ry="6.5" fill="#ef8a7a" transform="rotate(30 78 70)" />
              <rect x="56" y="30" width="22" height="12" rx="6" fill="#7fd0e3" transform="rotate(15 67 36)" />
              <ellipse cx="50" cy="82" rx="11" ry="6" fill="#f4fafb" transform="rotate(-10 50 82)" />
            </g>
            <path className="tm-wave"
              d="M0 70 q12 -6 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 V120 H0Z"
              fill="#3cc0cf" opacity="0.4" />
          </g>
          <path d="M30 40 a38 38 0 0 1 24 -18" stroke="#fff" strokeOpacity="0.35"
            strokeWidth="4" strokeLinecap="round" fill="none" />
        </svg>

        <p className="tm-hello">Sugeng Rawuh, {nama}</p>
        <p className="tm-sub">Menyiapkan dashboard {ROLE_LABEL[info.role]}</p>
        <span className="tm-bar" aria-hidden="true"><i /></span>
      </div>
    </div>
  );
}