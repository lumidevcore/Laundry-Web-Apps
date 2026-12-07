// ============================================================
//  KAMUS TRANSAKSI CEPAT (edit di sini untuk menambah kosakata)
//  Semua dibaca dengan aturan biasa, tanpa AI.
// ============================================================

// 1) Singkatan layanan -> potongan nama layanan di database.
//    Jika layanan itu belum ada, singkatannya diabaikan (aman).
export const KAMUS_LAYANAN = {
  // cuci saja
  wash: "cuci", cc: "cuci", basah: "cuci",
  // cuci + kering
  ck: "cuci kering", ckr: "cuci kering", kering: "cuci kering", cukering: "cuci kering",
  // cuci + setrika
  cs: "cuci setrika", csr: "cuci setrika", cuset: "cuci setrika",
  komplit: "cuci setrika", lengkap: "cuci setrika",
  // setrika
  st: "setrika", str: "setrika", gosok: "setrika", setrikaan: "setrika", ss: "setrika saja",
  // express
  exp: "express", expres: "express", ekspres: "express", kilat: "express", cepat: "express", xp: "express",
  // dry clean
  dc: "dry clean", dryclean: "dry clean",
  // layanan satuan / khusus
  bc: "bed cover", bedcover: "bed cover", sprei: "sprei",
  selimut: "selimut", slmt: "selimut", bantal: "bantal", guling: "guling",
  sepatu: "sepatu", spt: "sepatu", karpet: "karpet", boneka: "boneka",
  gorden: "gorden", gordyn: "gorden", jas: "jas", tas: "tas",
};

// 2) Kata status pembayaran.
export const KAMUS_BAYAR = {
  // lunas
  lunas: "Lunas", lns: "Lunas", bayar: "Lunas", byr: "Lunas", tunai: "Lunas",
  cash: "Lunas", kontan: "Lunas", tf: "Lunas", trf: "Lunas", transfer: "Lunas",
  qris: "Lunas", ovo: "Lunas", gopay: "Lunas", shopeepay: "Lunas",
  // belum lunas
  belum: "Belum Lunas", blm: "Belum Lunas", blum: "Belum Lunas", nanti: "Belum Lunas",
  ntar: "Belum Lunas", nyusul: "Belum Lunas", belakangan: "Belum Lunas",
  utang: "Belum Lunas", hutang: "Belum Lunas", bon: "Belum Lunas",
};

// 3) Frasa (beberapa kata) -> satu kata kamus. Diproses lebih dulu.
export const KAMUS_FRASA = {
  // belum lunas
  "belum lunas": "belum", "blm lunas": "belum", "belum bayar": "belum", "blm bayar": "belum",
  "belum dibayar": "belum", "bayar nanti": "belum", "bayar ntar": "belum",
  "bayar nyusul": "belum", "bayar belakangan": "belum", "bayar pas ambil": "belum",
  "bayar saat ambil": "belum", "bayar waktu ambil": "belum", "bayar pas diambil": "belum",
  // lunas
  "sudah lunas": "lunas", "udah lunas": "lunas", "sdh lunas": "lunas",
  "sudah bayar": "lunas", "udah bayar": "lunas", "sdh bayar": "lunas",
  "bayar lunas": "lunas", "bayar di muka": "lunas", "bayar dimuka": "lunas", "bayar depan": "lunas",
  // layanan
  "cuci dan setrika": "cs", "cuci sama setrika": "cs", "cuci plus setrika": "cs",
  "dry cleaning": "dc",
};

// 4) Angka dalam kata. Pecahan (setengah, dst.) dikenali terpisah.
export const KAMUS_ANGKA = {
  nol: 0, satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7,
  delapan: 8, sembilan: 9, sepuluh: 10, sebelas: 11,
  sekilo: 1, sekg: 1,
  setengah: 0.5, stgh: 0.5, setgh: 0.5, seperempat: 0.25, sperempat: 0.25,
};
// Pelengkap angka: "belas" (dua belas), "puluh" (dua puluh), "koma" (dua koma lima)

// 5) Kata satuan, kata pengisi, dan sapaan.
const SATUAN = new Set(["kg", "kgs", "kilo", "kilogram", "kiloan"]);

export const KATA_ABAIKAN = [
  "tolong", "tlg", "mohon", "cucian", "cucinya", "laundry", "untuk", "buat",
  "atas", "nama", "an", "a.n", "a/n", "dari", "dan", "sama", "yg", "yang",
  "dengan", "dgn", "sudah", "sdh", "udh", "udah", "ya", "dong", "nih", "tuh",
  "ini", "itu", "pakai", "pake", "jenis", "layanan", "berat", "seberat",
  "sebanyak", "total", "paket", "order", "pesanan", "transaksi", "baru",
  "saja", "aja", "aj", "doang", "ke", "di", "pas", "saat", "waktu", "ambil", "diambil",
];

export const KATA_SAPAAN = [
  "pak", "bapak", "bpk", "bu", "ibu", "mas", "mbak", "mba", "kak", "kakak",
  "bang", "abang", "om", "tante", "dik", "adik",
];

// ============================================================
//  MESIN PEMBACA (tidak perlu diedit)
// ============================================================

const ABAIKAN = new Set(KATA_ABAIKAN);
const SAPAAN = new Set(KATA_SAPAAN);
const PECAHAN = new Set(["setengah", "stgh", "setgh", "seperempat", "sperempat"]);
const ada = (obj, k) => Object.hasOwn(obj, k);

const norm = (x) =>
  String(x).toLowerCase().replace(/[^\p{L}\p{N}\s.,/+]/gu, " ").replace(/\s+/g, " ").trim();

const satuan = (t) => (ada(KAMUS_ANGKA, t) && !PECAHAN.has(t) ? KAMUS_ANGKA[t] : null);

function cariLayanan(layanan, kata) {
  const persis = layanan.find((l) => l.nama_layanan.toLowerCase() === kata);
  if (persis) return persis;
  return layanan
    .filter((l) => l.nama_layanan.toLowerCase().includes(kata))
    .sort((a, b) => a.nama_layanan.length - b.nama_layanan.length)[0];
}

// Singkatan otomatis dari nama layanan + kamus manual di atas
export function bangunAliasLayanan(layanan) {
  const map = new Map();
  const tambah = (alias, l) => { if (alias && !map.has(alias)) map.set(alias, l); };

  layanan.forEach((l) => {
    const kata = norm(l.nama_layanan).split(" ");
    tambah(kata.join(""), l);                                        // "cucisetrika"
    if (kata.length > 1) tambah(kata.map((k) => k[0]).join(""), l);  // "cs"
  });

  Object.entries(KAMUS_LAYANAN).forEach(([alias, isi]) => {
    const l = cariLayanan(layanan, isi);
    if (l) map.set(alias, l);
  });
  return map;
}

// Membaca angka dalam kata: "dua", "lima belas", "dua puluh lima", "dua koma lima", "dua setengah"
function bacaAngkaKata(tokens, i) {
  let j = i;
  let nilai = null;
  const u = satuan(tokens[j]);

  if (u !== null) {
    nilai = u;
    j++;
    if (u >= 1 && u <= 9 && tokens[j] === "belas") {
      nilai = 10 + u;
      j++;
    } else if (u >= 1 && u <= 9 && tokens[j] === "puluh") {
      nilai = u * 10;
      j++;
      const s2 = satuan(tokens[j]);
      if (s2 !== null && s2 >= 1 && s2 <= 9) { nilai += s2; j++; }
    }
    if (tokens[j] === "koma") {
      let des = "";
      let k = j + 1;
      while (satuan(tokens[k]) !== null && satuan(tokens[k]) <= 9) { des += satuan(tokens[k]); k++; }
      if (des) { nilai = parseFloat(`${nilai}.${des}`); j = k; }
    }
  }

  if (PECAHAN.has(tokens[j])) {
    nilai = (nilai ?? 0) + KAMUS_ANGKA[tokens[j]];
    j++;
  }
  return j > i ? { nilai, panjang: j - i } : null;
}

// Jarak edit (Levenshtein) untuk toleransi salah ketik
function jarak(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
  return d[a.length][b.length];
}

function cocokkan(pelanggan, kata) {
  const nama = (p) => p.nama.toLowerCase();
  const persis = pelanggan.filter((p) => nama(p) === kata);
  if (persis.length) return persis;
  const awal = pelanggan.filter((p) => nama(p).startsWith(kata));
  if (awal.length) return awal;
  return pelanggan.filter((p) => nama(p).includes(kata));
}

export function parseCepat(teks, { pelanggan, layanan }) {
  const hasil = {
    pelanggan: null, kandidat: [], mirip: false,
    layanan: null, berat: null, bayar: null, sisa: "",
  };
  let s = ` ${norm(teks)} `;

  // 1. frasa dulu (yang terpanjang lebih dulu)
  Object.entries(KAMUS_FRASA)
    .sort((a, b) => b[0].length - a[0].length)
    .forEach(([frasa, ganti]) => { s = s.split(` ${frasa} `).join(` ${ganti} `); });

  // 2. nama layanan lengkap (terpanjang dulu, agar "cuci setrika" menang atas "cuci")
  [...layanan]
    .sort((a, b) => b.nama_layanan.length - a.nama_layanan.length)
    .forEach((l) => {
      const nama = ` ${norm(l.nama_layanan)} `;
      if (!hasil.layanan && s.includes(nama)) {
        hasil.layanan = l;
        s = s.replace(nama, " ");
      }
    });

  // 3. baca kata per kata
  const tokens = s.split(" ")
    .map((t) => t.replace(/^[.,/]+|[.,/]+$/g, ""))
    .filter((t) => t && t !== "+");
  const alias = bangunAliasLayanan(layanan);
  const sisa = [];
  let hp = null;

  for (let i = 0; i < tokens.length; ) {
    const t = tokens[i];

    if (ABAIKAN.has(t)) { i++; continue; }
    if (ada(KAMUS_BAYAR, t)) { hasil.bayar = KAMUS_BAYAR[t]; i++; continue; }
    if (SATUAN.has(t)) { i++; continue; }

    if (/^\+?\d{8,15}$/.test(t)) { hp = t.replace(/\D/g, ""); i++; continue; }   // nomor HP

    const m = t.match(/^(\d+(?:[.,]\d+)?)(kg|kgs|kilo|kilogram)?$/);              // 2,5 / 2kg
    if (m) { hasil.berat = parseFloat(m[1].replace(",", ".")); i++; continue; }

    const p = t.match(/^(\d+)\/(\d+)$/);                                           // 1/2
    if (p && Number(p[2]) > 0) {
      hasil.berat = (hasil.berat ?? 0) + Number(p[1]) / Number(p[2]);
      i++; continue;
    }

    if (PECAHAN.has(t) && hasil.berat !== null) {                                  // "2 setengah"
      hasil.berat += KAMUS_ANGKA[t];
      i++; continue;
    }

    const angka = bacaAngkaKata(tokens, i);                                        // "lima belas"
    if (angka) { hasil.berat = angka.nilai; i += angka.panjang; continue; }

    if (alias.has(t)) {
      if (!hasil.layanan) hasil.layanan = alias.get(t);
      i++; continue;
    }

    sisa.push(t);
    i++;
  }

  if (hasil.berat !== null) hasil.berat = Math.round(hasil.berat * 100) / 100;

  // 4. pelanggan: lewat nomor HP dulu
  let kata = sisa.join(" ");
  if (hp) {
    const akhir = hp.slice(-8);
    const cocok = pelanggan.filter((p) => p.no_hp && p.no_hp.replace(/\D/g, "").endsWith(akhir));
    if (cocok.length === 1) hasil.pelanggan = cocok[0];
    else if (cocok.length > 1) hasil.kandidat = cocok;
  }

  // 5. pelanggan: lewat nama
  if (!hasil.pelanggan && hasil.kandidat.length === 0 && kata) {
    let kandidat = cocokkan(pelanggan, kata);

    if (!kandidat.length) {                       // coba tanpa sapaan (pak, bu, mas, ...)
      const tanpa = sisa.filter((t) => !SAPAAN.has(t)).join(" ");
      if (tanpa && tanpa !== kata) { kata = tanpa; kandidat = cocokkan(pelanggan, kata); }
    }

    if (kandidat.length === 1) hasil.pelanggan = kandidat[0];
    else if (kandidat.length > 1) hasil.kandidat = kandidat;
    else {                                        // terakhir: toleransi salah ketik
      const batas = kata.length >= 7 ? 2 : kata.length >= 4 ? 1 : 0;
      if (batas) {
        const mirip = pelanggan.filter((p) => {
          const n = p.nama.toLowerCase();
          return Math.min(jarak(kata, n), jarak(kata, n.split(" ")[0])) <= batas;
        });
        if (mirip.length) { hasil.kandidat = mirip.slice(0, 5); hasil.mirip = true; }
      }
    }
  }

  hasil.sisa = kata || hp || "";
  return hasil;
}