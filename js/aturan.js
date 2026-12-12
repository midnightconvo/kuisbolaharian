/* =====================================================================
   js/aturan.js — aturan permainan (urutan muat: 2)
   ---------------------------------------------------------------------
   Isi    : poin & gelar, waktu WIB, pencocokan jawaban, nilai seri,
            pemilihan 6 soal harian (2 tepat, 2 statistik, 2 pilihan ganda),
            dan pembersih data soal dari file JSON.

   KONEKTOR — memakai dari file lain:
     • cadangan.js  → EX, ST

   KONEKTOR — dipakai oleh file lain:
     • permainan.js → PTS, TT, titleOf, esc, match, matchS, rankOf, pickSet,
                      optsOf, keyOf, mid, dayIdx, pad, fmt, fmtD, clone,
                      legacySet, validSet, SAMPLE, bank
     • lapangan.js  → rng (angka acak yang bisa diulang)
     • online.js    → esc
     • mulai.js     → clean, fnv, dan mengisi bank & useSamples

   Catatan: semua nama tingkat atas di file js/ bersifat global dan dibagi
   antarfile lewat tag <script> biasa di index.html.
   ===================================================================== */

const PTS = [100, 80, 60, 40, 20];
const NEED = { e: 2, s: 2, m: 2 };
const TT = [
  [500, "The Professor", "500–600", "GOL! Si Nomor 10 menuntaskan larinya dan menjebol gawang."],
  [400, "The Manager", "400–499", "Sampai di kotak penalti, tapi tembakannya membentur tiang."],
  [300, "The Regular Fans", "300–399", "Masuk sepertiga akhir, lalu bolanya melambung ke tribun penonton."],
  [200, "Not Enough Shoot", "200–299", "Tertahan di lingkaran tengah tanpa sempat menembak."],
  [100, "Throw Out Player", "100–199", "Kena kartu merah sebelum keluar dari lapangan sendiri."],
  [0, "Know Nothing", "0–99", "Masih kebingungan di mulut terowongan pemain."],
];
const titleOf = (s) => TT.find((t) => s >= t[0]);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const norm = (s) =>
  String(s)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/ş/g, "s")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const match = (g, name, al) => {
  const n = norm(g);
  if (!n) return false;
  if ([name, ...(al || [])].map(norm).includes(n)) return true;
  const last = norm(name).split(" ").pop();
  return n.length >= 4 && n === last;
};
const rng = (a) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const perm = (n, seed) => {
  const r = rng(seed),
    a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const fnv = (s) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};
const score = (k, id) => rng(fnv(k + "|" + id))();
const pad = (n) => String(n).padStart(2, "0");
/* Semua hitungan hari memakai WIB (UTC+7), apa pun zona waktu perangkat */
const WIB = 7 * 36e5;
const wp = (d) => {
  const w = new Date(d.getTime() + WIB);
  return { y: w.getUTCFullYear(), m: w.getUTCMonth(), d: w.getUTCDate() };
};
const keyOf = (d) => {
  const p = wp(d);
  return p.y + "-" + pad(p.m + 1) + "-" + pad(p.d);
};
const mid = (d) => {
  const p = wp(d);
  return new Date(Date.UTC(p.y, p.m, p.d) - WIB);
};
const BASE = new Date(Date.UTC(2026, 0, 1) - WIB);
const dayIdx = (d) => Math.round((mid(d) - BASE) / 864e5);
const md = (x, n) => ((x % n) + n) % n;
const fmt = (v) => (v == null ? "" : Number(v).toLocaleString("id-ID"));
const fmtD = (k) => {
  const p = k.split("-");
  return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};
const clone = (x) => JSON.parse(JSON.stringify(x));

/* Bank contoh bawaan, dalam format yang sama dengan soal di penyimpanan bersama */
const SAMPLE = [
  ...EX.map((x, i) => ({ id: "contoh-e" + i, t: "e", q: x[0], a: x[1], al: x[2], tgl: "", c: 0 })),
  ...ST.map((s, i) => ({
    id: "contoh-s" + i,
    t: "s",
    q: s.q,
    u: s.u,
    l: s.l.map((x) => ({ n: x[0], al: x[1], v: x[2] })),
    tgl: "",
    c: 0,
  })),
];
const isSample = (q) => q.id.startsWith("contoh-");
/* Set lama (sebelum ada bank bersama), hanya untuk riwayat yang tersimpan */
const PE = perm(EX.length, 2026),
  PS = perm(ST.length, 1930);
const legacySet = (d) => {
  const i = dayIdx(d),
    e = (k) => SAMPLE[PE[md(i * 4 + k, EX.length)]],
    s = (k) => SAMPLE[EX.length + PS[md(i * 2 + k, ST.length)]];
  return [e(0), s(0), e(1), e(2), s(1), e(3)];
};

/* Soal dari penyimpanan bersama: data tak dipercaya, dibersihkan dulu */
const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
const strs = (v) =>
  Array.isArray(v)
    ? v
        .filter((x) => typeof x === "string")
        .map((x) => x.slice(0, 80))
        .slice(0, 12)
    : [];
function clean(id, d) {
  if (!d || (d.t !== "e" && d.t !== "s" && d.t !== "m")) return null;
  const q = str(d.q, 400).trim();
  if (!q) return null;
  const tgl = typeof d.tgl === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.tgl) ? d.tgl : "";
  const c = typeof d.c === "number" && isFinite(d.c) ? d.c : 0;
  if (d.t === "e") {
    const a = str(d.a, 120).trim();
    if (!a) return null;
    return { id, t: "e", q, a, al: strs(d.al), tgl, c };
  }
  if (d.t === "m") {
    const a = str(d.a, 120).trim();
    const o = [
      ...new Set(
        strs(d.o)
          .map((x) => x.trim())
          .filter((x) => x && x !== a),
      ),
    ].slice(0, 5);
    if (!a || !o.length) return null;
    return { id, t: "m", q, a, o, tgl, c };
  }
  if (!Array.isArray(d.l) || d.l.length !== 5) return null;
  const l = d.l.map((x) => ({
    n: str(x && x.n, 120).trim(),
    al: strs(x && x.al),
    v: x && typeof x.v === "number" && isFinite(x.v) ? x.v : null,
  }));
  if (l.some((x) => !x.n)) return null;
  return { id, t: "s", q, u: str(d.u, 30).trim(), l, tgl, c };
}
const validSet = (q) =>
  Array.isArray(q) &&
  q.length === 6 &&
  q.every(
    (x) =>
      x &&
      typeof x.q === "string" &&
      ((x.t === "e" && typeof x.a === "string") ||
        (x.t === "m" && typeof x.a === "string" && Array.isArray(x.o)) ||
        (x.t === "s" && Array.isArray(x.l) && x.l.length === 5)),
  );
/* Urutan pilihan ganda diacak, tapi sama untuk semua pemain pada hari yang sama */
/* ⇄ KONEKTOR: dipakai permainan.js (renderQ, renderFb) untuk soal pilihan ganda */
const optsOf = (it, k) => {
  const a = [it.a, ...it.o],
    r = rng(fnv(k + "#" + it.id));
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/* Pilih 6 soal harian: soal terjadwal untuk tanggal itu dulu, lalu bank acak.
   Bank acak memakai rendezvous hash per tanggal, jadi menambah soal tidak mengacak ulang set lain;
   soal baru di bank acak baru ikut dipilih mulai hari berikutnya. */
/* ⇄ KONEKTOR: bank & useSamples diisi oleh mulai.js (loadFile) dari soal.json + bank-soal.json */
let bank = [],
  useSamples = true;
/* ⇄ KONEKTOR: dipanggil permainan.js (curSet, start) untuk menentukan 6 soal hari ini */
function pickSet(d) {
  const k = keyOf(d),
    start = mid(d).getTime();
  const ranked = (list) =>
    list
      .map((q) => [score(k, q.id), q])
      .sort((a, b) => a[0] - b[0])
      .map((x) => x[1]);
  const take = (t, n, used) => {
    if (n <= 0) return [];
    const pool = [...(useSamples ? SAMPLE : []), ...bank].filter(
      (q) => q.t === t && !q.tgl && q.c < start && !used.includes(q),
    );
    let out = ranked(pool).slice(0, n);
    if (out.length < n)
      out = out.concat(
        ranked(SAMPLE.filter((q) => q.t === t && !used.includes(q) && !out.includes(q))).slice(
          0,
          n - out.length,
        ),
      );
    return out;
  };
  /* Soal terjadwal untuk tanggal ini, sesuai urutan di file / urutan disimpan */
  const sched = bank
    .map((q, i) => [q, i])
    .filter(([q]) => q.tgl === k)
    .sort((a, b) => a[0].c - b[0].c || a[1] - b[1])
    .map((x) => x[0]);
  if (sched.length >= 6) return sched.slice(0, 6);
  if (sched.length) {
    const used = [...sched],
      cnt = (t) => sched.filter((q) => q.t === t).length,
      fill = [];
    let left = 6 - sched.length;
    for (const t of ["s", "m"]) {
      const f = take(t, Math.min(left, Math.max(0, NEED[t] - cnt(t))), used);
      used.push(...f);
      fill.push(...f);
      left -= f.length;
    }
    fill.push(...take("e", left, used));
    return [...sched, ...fill];
  }
  /* Tanpa jadwal: 2 tebak tepat, 2 statistik, 2 pilihan ganda (kalau pilihan ganda kurang, diganti tebak tepat) */
  const s = take("s", NEED.s, []),
    m = take("m", NEED.m, s),
    e = take("e", 6 - s.length - m.length, [...s, ...m]);
  const E = [...e],
    S = [...s],
    Mq = [...m],
    out = [];
  for (const t of ["e", "s", "m", "e", "s", "m"]) {
    const src = t === "e" ? E : t === "s" ? S : Mq;
    if (src.length) out.push(src.shift());
  }
  out.push(...E, ...S, ...Mq);
  return out.slice(0, 6);
}
/* Soal statistik juga menerima nama depan atau nama belakang saja (minimal 3 huruf) */
/* ⇄ KONEKTOR: dipakai permainan.js (answer) untuk soal statistik */
const matchS = (g, name, al) => {
  if (match(g, name, al)) return true;
  const n = norm(g);
  if (n.length < 3) return false;
  const t = norm(name).split(" ").filter(Boolean);
  return n === t[0] || n === t[t.length - 1];
};
/* Peringkat dengan nilai seri: nilai sama = peringkat dan poin sama (1, 1, 3, 3, 3) */
const rankOf = (l, k) => (l[k].v == null ? k + 1 : 1 + l.filter((x) => x.v != null && x.v > l[k].v).length);
