import { useEffect, useState } from "react";

const TAHAP = ["Diterima", "Dicuci", "Dikeringkan", "Disetrika", "Selesai"];

export default function WashingMachine() {
  const [i, setI] = useState(1);

  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % TAHAP.length), 2200);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="machine-wrap" aria-hidden="true">
      <svg className="machine" viewBox="0 0 320 350" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="mBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#144853" />
            <stop offset="1" stopColor="#c9dee3" />
          </linearGradient>
          <linearGradient id="mGlass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#14485369" stopOpacity="1" />
            <stop offset="1" stopColor="#0a2a33" />
          </linearGradient>
          <clipPath id="mClip">
            <circle cx="160" cy="205" r="70" />
          </clipPath>
        </defs>

        {/* bayangan lantai */}
        <ellipse cx="160" cy="338" rx="112" ry="8" fill="rgba(0,0,0,.28)" />

        <g className="m-shake">
          {/* bodi */}
          <rect x="30" y="16" width="260" height="316" rx="26" fill="url(#mBody)" />
          <rect x="30" y="84" width="260" height="3" fill="#b3ccd2" />

          {/* panel kontrol */}
          <rect x="52" y="34" width="92" height="34" rx="8" fill="#0c2a33" />
          <circle className="m-led" cx="68" cy="51" r="4" fill="#3cc0cf" />
          <rect x="80" y="46" width="52" height="10" rx="5" fill="#1c5560" />
          <circle cx="188" cy="51" r="6" fill="#f6c453" />
          <circle cx="236" cy="51" r="17" fill="#e3eef1" stroke="#a5c0c7" strokeWidth="2" />
          <path d="M236 38 v12" stroke="#0e6b73" strokeWidth="3" strokeLinecap="round" />

          {/* pintu */}
          <circle cx="160" cy="205" r="94" fill="#dbe9ed" stroke="#b3ccd2" strokeWidth="3" />
          <circle cx="160" cy="205" r="80" fill="#8fb4bd" />
          <circle cx="160" cy="205" r="72" fill="#0d3540" />

          {/* isi drum */}
          <g clipPath="url(#mClip)">
            <g className="m-drum">
              <ellipse cx="128" cy="190" rx="26" ry="14" fill="#f6c453" transform="rotate(-25 128 190)" />
              <ellipse cx="194" cy="226" rx="24" ry="13" fill="#ef8a7a" transform="rotate(30 194 226)" />
              <rect x="150" y="146" width="40" height="22" rx="10" fill="#7fd0e3" transform="rotate(15 170 157)" />
              <ellipse cx="148" cy="246" rx="22" ry="12" fill="#f4fafb" transform="rotate(-10 148 246)" />
            </g>

            <path
              className="m-wave"
              d="M0 220 q25 -9 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V300 H0 Z"
              fill="#3cc0cf"
              opacity="0.42"
            />

            <circle className="m-rise" cx="130" cy="262" r="4" fill="#fff" style={{ animationDelay: "0s" }} />
            <circle className="m-rise" cx="168" cy="270" r="3" fill="#fff" style={{ animationDelay: "-1.1s" }} />
            <circle className="m-rise" cx="196" cy="258" r="5" fill="#fff" style={{ animationDelay: "-2s" }} />
            <circle className="m-rise" cx="148" cy="274" r="2.5" fill="#fff" style={{ animationDelay: "-0.6s" }} />
          </g>

          {/* pantulan kaca */}
          <path
            d="M106 172 a62 62 0 0 1 46 -40"
            stroke="#fff" strokeOpacity="0.35" strokeWidth="6"
            strokeLinecap="round" fill="none"
          />
        </g>

        {/* kaki */}
        <rect x="58" y="330" width="34" height="8" rx="3" fill="#8aa7af" />
        <rect x="228" y="330" width="34" height="8" rx="3" fill="#8aa7af" />
      </svg>

      <div className="m-status">
        <span>Status pesanan</span>
        <b key={i}>{TAHAP[i]}</b>
        <span className="m-steps">
          {TAHAP.map((_, k) => (
            <i key={k} className={k <= i ? "on" : ""} />
          ))}
        </span>
      </div>
    </div>
  );
}