/* =====================================================================
   js/mulai.js — penyala (urutan muat: 7, paling akhir)
   ---------------------------------------------------------------------
   Isi    : memuat soal.json (jadwal harian) & bank-soal.json (bank soal),
            lalu menyalakan permainan dan koneksi online.

   KONEKTOR — memakai dari file lain:
     • aturan.js    → clean, fnv; mengisi bank & useSamples
     • permainan.js → updateNames, init, tick, setReady
     • online.js    → onlineInit
     • File data    → soal.json, bank-soal.json (satu folder dengan index.html)
   ===================================================================== */

const idOk = (x) => (typeof x.id === "string" && /^[\w.-]{1,60}$/.test(x.id) ? x.id : "f" + fnv(String(x.q)));
const cleanAll = (arr, t) =>
  (Array.isArray(arr) ? arr : [])
    .map((x) => (x && typeof x === "object" ? clean(idOk(x), t ? { ...x, t } : x) : null))
    .filter(Boolean);
async function getJSON(u) {
  try {
    const r = await fetch(u, { cache: "no-store" });
    return r.ok ? await r.json() : null;
  } catch (e) {
    return null;
  }
}
/* ⇄ KONEKTOR: membaca soal.json & bank-soal.json, lalu mengisi bank (aturan.js) dan memanggil setReady (permainan.js) */
async function loadFile() {
  const [j, b] = await Promise.all([getJSON("soal.json"), getJSON("bank-soal.json")]);
  const jad = j ? cleanAll(j.soal) : [];
  const bk = b
    ? [
        ...cleanAll(b.tepat, "e"),
        ...cleanAll(b.statistik, "s"),
        ...cleanAll(b.pilihan_ganda, "m"),
        ...cleanAll(b.soal),
      ].map((q) => ({ ...q, tgl: q.tgl || "" }))
    : [];
  bank = [...jad, ...bk];
  useSamples = !bk.length && !(j && j.contoh === false);
  updateNames();
  setReady();
}
updateNames();
init();
setInterval(tick, 1000);
onlineInit();
loadFile();
