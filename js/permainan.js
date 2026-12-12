/* =====================================================================
   js/permainan.js — alur permainan (urutan muat: 5)
   ---------------------------------------------------------------------
   Isi    : menyimpan progres harian di HP, menyusun layar (awal → soal →
            umpan balik → hasil), timer, skor, gelar, dialog (cara main,
            gelar, statistik), dan layar perayaan The Professor.

   KONEKTOR — elemen di index.html yang dipakai:
     #stage #pop #vibe #tLoc #tScore #fill #pbar #home #dlg #dlgT #dlgB
     #dlgX #proFx #names

   KONEKTOR — memakai dari file lain:
     • aturan.js    → aturan poin, pencocokan, pemilihan soal (lihat aturan.js)
     • cadangan.js  → EXTRA
     • lapangan.js  → scene.place / runTo / finish / setPro / tierOf / END
     • online.js    → prof, authState, cdnFail, lbOpen, online(), needLogin(),
                      renderLogin(), queueScore(), sentLine(), loadLB(),
                      openProfile()
     • suara.js     → suara.main(...) efek suara 8-bit (tendang, sorakan,
                      dribble, detik terakhir, naik suasana, akhir lari,
                      The Professor)

   KONEKTOR — dipakai oleh file lain:
     • online.js    → $, store, save, today, day, view, render
     • mulai.js     → updateNames, init, tick, setReady
   ===================================================================== */

/* ===== Permainan ===== */
const SK = "kuis-bola-harian-v1",
  TLIM = 25,
  TLIM_M = 15;
const limOf = (it) => (it && it.t === "m" ? TLIM_M : TLIM);
let store = { days: {} };
try {
  const raw = localStorage.getItem(SK);
  if (raw) {
    const p = JSON.parse(raw);
    if (p && p.days && typeof p.days === "object") store = p;
  }
} catch (e) {}
const save = () => {
  try {
    localStorage.setItem(SK, JSON.stringify(store));
  } catch (e) {}
};
const $ = (id) => document.getElementById(id);
let now,
  today,
  day,
  view = "home",
  fb = null,
  ready = false,
  qTimer = null;

const cls = (a) => (!a ? "" : a.p === 100 ? "g" : a.p >= 60 ? "y" : a.p >= 20 ? "o" : "x");
const sq = (p) => (p === 100 ? "🟩" : p >= 60 ? "🟨" : p >= 20 ? "🟧" : "⬛");
const total = () => day.a.reduce((x, y) => x + y.p, 0);
const curSet = () => day.q || pickSet(now);
const LOC = (s) =>
  s < 100
    ? "Terowongan pemain"
    : s < 200
      ? "Lapangan sendiri"
      : s < 300
        ? "Lingkaran tengah"
        : s < 400
          ? "Sepertiga akhir"
          : s < 500
            ? "Kotak penalti"
            : "Depan gawang";
const END_TXT = {
  gol: "GOL!",
  tiang: "KENA TIANG!",
  tribun: "MELAMBUNG KE TRIBUN",
  tengah: "TERTAHAN DI TENGAH",
  merah: "KARTU MERAH!",
  terowongan: "BELUM KELUAR TEROWONGAN",
};
const END_EMO = { gol: "⚽🥅", tiang: "🥅💥", tribun: "🏟️", tengah: "⭕", merah: "🟥", terowongan: "🚪" };
function verdict(it, a) {
  if (a.to) return ["WAKTU HABIS", "x"];
  if (!a.g) return ["DILEWATI", "x"];
  if (it.t === "e" || it.t === "m") return a.p ? ["TEPAT!", "g"] : ["MELESET", "x"];
  return a.r
    ? [["GOLAZO!", "TAJAM!", "LUMAYAN", "TIPIS", "NYARIS"][a.r - 1], a.r === 1 ? "g" : a.r <= 3 ? "y" : "o"]
    : ["MELESET", "x"];
}
/* Tulisan besar di atas lapangan, antre 0,9 detik per tulisan.
   bunyi (opsional) dimainkan tepat saat tulisannya muncul.
   ⇄ KONEKTOR: bunyi biasanya memanggil suara.main(...) dari suara.js */
const popQ = [];
let popBusy = false;
function pop(main, sub, bunyi) {
  popQ.push([main, sub, bunyi]);
  if (!popBusy) nextPop();
}
function nextPop() {
  const it = popQ.shift();
  if (!it) {
    popBusy = false;
    return;
  }
  popBusy = true;
  const el = $("pop");
  el.innerHTML = esc(it[0]) + (it[1] ? `<small>${esc(it[1])}</small>` : "");
  el.classList.remove("on");
  void el.offsetWidth;
  el.classList.add("on");
  if (it[2]) it[2]();
  setTimeout(nextPop, 900);
}
const VIBE = ["SEPI", "HANGAT", "RAMAI", "MEMANAS", "BERGEMURUH", "PESTA!"];
const VIBE_UP = [
  null,
  ["STADION MULAI HANGAT", "skor lewat 101"],
  ["TRIBUN MAKIN RAMAI", "skor lewat 201"],
  ["SUASANA MEMANAS", "skor lewat 301"],
  ["STADION BERGEMURUH", "skor lewat 401"],
  ["PESTA DI STADION!", "skor lewat 501"],
];
let vibeT = 0;
function setVibe(t) {
  vibeT = t;
  const el = $("vibe");
  el.dataset.t = t;
  el.innerHTML = `SUASANA <b>${VIBE[t]}</b>`;
}
/* Saat skor menembus 500 di tengah kuis: layar perayaan + topi toga untuk si Nomor 10.
   ⇄ KONEKTOR: memanggil scene.setPro (lapangan.js); markup #proFx ada di index.html, gayanya di css/permainan.css */
let proTimer = null;
/* ⇄ KONEKTOR: memakai scene.setPro (lapangan.js) dan #proFx (index.html) */
function professorUnlocked() {
  scene.setPro(true, true);
  const fx = $("proFx");
  if (!fx) return;
  const cols = ["#ffc933", "#fff3b0", "#e5402a", "#2f5fc4", "#2e9b47", "#ffffff"];
  fx.querySelectorAll("i.cf").forEach((n) => n.remove());
  for (let k = 0; k < 30; k++) {
    const c = document.createElement("i");
    c.className = "cf";
    c.style.left = Math.random() * 100 + "%";
    c.style.background = cols[k % cols.length];
    c.style.animationDuration = 1.6 + Math.random() * 1.6 + "s";
    c.style.animationDelay = Math.random() * 0.6 + "s";
    fx.appendChild(c);
  }
  fx.hidden = false;
  suara.main("professor");
  if (navigator.vibrate)
    try {
      navigator.vibrate([60, 40, 60, 40, 160]);
    } catch (e) {}
  clearTimeout(proTimer);
  proTimer = setTimeout(closeProFx, 3800);
}
function closeProFx() {
  const fx = $("proFx");
  if (fx && !fx.hidden) {
    fx.hidden = true;
    fx.querySelectorAll("i.cf").forEach((n) => n.remove());
  }
  clearTimeout(proTimer);
}
if ($("proFx")) {
  $("proFx").addEventListener("click", closeProFx);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeProFx();
  });
}

/* Perayaan The Professor (skor ≥ 500): dipanggil saat bola masuk gawang */
function celebrate(fresh) {
  pop("GOL!", "");
  pop("THE PROFESSOR!", "Stadion berpesta untukmu");
  setVibe(5);
  if (fresh && navigator.vibrate)
    try {
      navigator.vibrate([90, 60, 90, 60, 240]);
    } catch (e) {}
}
const moveFor = (p) => (p === 100 ? "roulette" : p >= 60 ? "elastico" : p >= 20 ? "nutmeg" : null);

function updateNames() {
  const all = [...SAMPLE, ...bank].flatMap((q) =>
    q.t === "e" ? [q.a] : q.t === "s" ? q.l.map((x) => x.n) : [],
  );
  const names = [...new Set([...all, ...EXTRA])].sort((a, b) => a.localeCompare(b, "id"));
  $("names").innerHTML = names.map((n) => `<option value="${esc(n)}"></option>`).join("");
}
function track() {
  const s = total();
  $("fill").style.width = (s / 600) * 100 + "%";
  $("tLoc").textContent = LOC(s);
  $("tScore").textContent = s;
  $("pbar").setAttribute("aria-valuenow", s);
}
const mini6 = () =>
  `<div class="mini6" aria-hidden="true">${[0, 1, 2, 3, 4, 5]
    .map((i) => {
      const a = day.a[i];
      return `<i class="${a ? cls(a) : i === day.a.length && view === "q" ? "c" : ""}"></i>`;
    })
    .join("")}</div>`;

/* ⇄ KONEKTOR: memanggil needLogin() & renderLogin() dari online.js bila pemain belum masuk */
function renderHome() {
  if (needLogin()) {
    renderLogin();
    return;
  }
  const n = day.a.length,
    partial = n > 0 && n < 6,
    acct = online() && authState === "loading" && !day.q;
  const dstr = now.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Jakarta",
  });
  $("stage").innerHTML =
    `<div class="card"><p class="chip">KUIS #${day.n} · ${esc(dstr)}</p><h1 class="h1">Bawa si Nomor 10 sampai ke gawang.</h1><p class="lead">Enam pertanyaan bola: 2 tebak tepat, 2 statistik, dan 2 pilihan ganda. Makin tepat jawabanmu, makin jauh ia berlari menggiring bola.</p></div>
<button class="pbtn" id="go" type="button" ${(ready || day.q) && !acct ? "" : "disabled"}>${acct ? "Menyiapkan akun…" : !ready && !day.q ? "Menyiapkan soal…" : partial ? `Lanjut · soal ${n + 1}/6 ▶` : "Kick-off ▶"}</button>
<div class="rules"><div><b>100</b><span>tebak tepat · 25 dtk</span></div><div><b>20–100</b><span>statistik · 25 dtk</span></div><div><b>100</b><span>pilihan ganda · 15 dtk</span></div></div>
<div class="links"><button class="lbtn" type="button" data-dlg="help">Cara main</button><button class="lbtn" type="button" data-dlg="titles">Gelar</button><button class="lbtn" type="button" data-dlg="stats">Statistik</button></div>
${cdnFail ? `<p class="note">Klasemen sedang tidak tersedia. Kamu tetap bisa bermain, tapi skor tidak tercatat.</p>` : ""}`;
  $("go").addEventListener("click", start);
}

function start() {
  if (online() && !prof) return;
  if (!day.q) {
    if (!ready) return;
    day.q = clone(curSet());
  }
  beginQ();
}
function beginQ() {
  const i = day.a.length;
  if (!day.cur || day.cur.i !== i) {
    day.cur = { i, t0: Date.now() };
  }
  save();
  view = "q";
  render();
  const a = $("ans");
  if (a) a.focus({ preventScroll: true });
}

function renderQ() {
  const i = day.a.length,
    it = day.q[i];
  const chip =
    it.t === "e"
      ? "TEBAK TEPAT · 100 / 0"
      : it.t === "m"
        ? "PILIHAN GANDA · 100 / 0"
        : "TEBAK STATISTIK · LIMA BESAR";
  const body =
    it.t === "m"
      ? `<div class="opts" role="group" aria-label="Pilihan jawaban">${optsOf(it, today)
          .map(
            (o, k) =>
              `<button class="opt" type="button" data-o="${esc(o)}"><i>${"ABCDEF"[k]}</i><span>${esc(o)}</span></button>`,
          )
          .join("")}</div>`
      : `<form class="af" id="f" autocomplete="off"><label class="sr" for="ans">Jawaban</label><input class="ans" id="ans" list="names" maxlength="120" placeholder="Ketik jawabanmu…" enterkeyhint="send" autocapitalize="words" spellcheck="false"><button class="pbtn" type="submit">Tendang ▶</button></form>`;
  $("stage").innerHTML =
    `<div class="qhead"><span>SOAL ${i + 1}/6</span>${mini6()}<span>${total()} PTS</span></div>
<div class="timer"><div class="tbar" aria-hidden="true"><div class="tfill" id="tfill"></div></div><span class="tsec" id="tsec" aria-label="Sisa detik">${limOf(it)}</span></div>
<div class="card"><p class="chip">${chip}</p><h2 class="qt">${esc(it.q)}</h2></div>
${body}
<button class="ghost" id="skip" type="button">Lewati soal ini (0 poin)</button>`;
  if (it.t === "m")
    $("stage")
      .querySelectorAll(".opt")
      .forEach((b) =>
        b.addEventListener("click", () => {
          if (view !== "q") return;
          b.classList.add("pick");
          suara.main("tendang");
          answer(b.dataset.o, false);
        }),
      );
  else
    $("f").addEventListener("submit", (e) => {
      e.preventDefault();
      const v = $("ans").value.trim();
      if (v) {
        suara.main("tendang");
        answer(v, false);
      } else $("ans").focus();
    });
  $("skip").addEventListener("click", () => answer("", false));
  startTimer();
}
function startTimer() {
  clearInterval(qTimer);
  let detikTerakhir = null;
  const upd = () => {
    if (view !== "q" || !day.cur) {
      clearInterval(qTimer);
      return;
    }
    const L = limOf(day.q[day.a.length]) * 1000,
      left = L - (Date.now() - day.cur.t0);
    if (left <= 0) {
      clearInterval(qTimer);
      answer("", true);
      return;
    }
    const f = left / L,
      tf = $("tfill"),
      ts = $("tsec");
    if (!tf) return;
    tf.style.width = (Math.ceil(f * 25) / 25) * 100 + "%";
    tf.className = "tfill" + (f < 0.25 ? " r" : f < 0.5 ? " o" : "");
    const sisa = Math.ceil(left / 1000);
    ts.textContent = sisa;
    /* ⇄ KONEKTOR: detak 5 detik terakhir dari suara.js */
    if (sisa <= 5 && sisa !== detikTerakhir) {
      detikTerakhir = sisa;
      suara.main("detik", sisa);
    }
  };
  upd();
  qTimer = setInterval(upd, 200);
}

/* ⇄ KONEKTOR: memakai matchS/rankOf (aturan.js), scene.runTo (lapangan.js), queueScore (online.js) */
function answer(g, to) {
  if (view !== "q") return;
  clearInterval(qTimer);
  const i = day.a.length,
    it = day.q[i],
    before = total();
  let p = 0,
    r = 0,
    ki = -1;
  if (!to && g) {
    if (it.t === "e") {
      if (match(g, it.a, it.al)) p = 100;
    } else if (it.t === "m") {
      if (g === it.a) p = 100;
    } else {
      ki = it.l.findIndex((x) => matchS(g, x.n, x.al));
      if (ki >= 0) {
        r = rankOf(it.l, ki);
        p = PTS[r - 1];
      }
    }
  }
  const rec = { g: to ? "" : g, p, r };
  if (to) rec.to = 1;
  if (ki >= 0) rec.k = ki;
  day.a.push(rec);
  delete day.cur;
  if (day.a.length === 6) day.s = total();
  save();
  fb = i;
  view = "fb";
  render();
  if (day.a.length === 6) queueScore();
  const v = verdict(it, rec);
  /* ⇄ KONEKTOR: suara.js — sorakan kalau dapat poin, "huuu" kalau meleset */
  pop(p ? "+" + p : v[0], p ? v[0] : "", () => suara.main(p ? "benar" : "salah", p));
  const vibeBefore = vibeT;
  const crossed = before < 500 && total() >= 500;
  scene.runTo(total(), {
    move: moveFor(p),
    /* tulisan dribble (ROULETTE!/ELASTICO!/NUTMEG!) + suaranya */
    onMove: (name) => pop(name, "skill", () => suara.main("dribble", name)),
    onArrive: (t) => {
      /* Saat The Professor terbuka, fanfare-nya sudah membawa sorakan sendiri */
      if (t > vibeBefore && VIBE_UP[t])
        pop(VIBE_UP[t][0], VIBE_UP[t][1], crossed ? null : () => suara.main("naik", t));
      setVibe(t);
      if (crossed) professorUnlocked();
    },
  });
}

function renderFb() {
  const i = fb,
    it = day.q[i],
    a = day.a[i],
    last = i === 5,
    [label, c] = verdict(it, a);
  let h = `<div class="qhead"><span>SOAL ${i + 1}/6</span>${mini6()}<span>${total()} PTS</span></div>
<div class="verdict ${c}"><span>${label}</span><b>+${a.p}</b></div><div class="card"><p class="chip">${it.t === "e" ? "TEBAK TEPAT" : it.t === "m" ? "PILIHAN GANDA" : "TEBAK STATISTIK"}</p><h2 class="qt">${esc(it.q)}</h2>`;
  h += `<p class="yours">${a.to ? "Waktu habis sebelum menjawab." : a.g ? "Jawabanmu: <b>" + esc(a.g) + "</b>" : "Soal dilewati."}${it.t === "e" && !a.p ? ` Jawaban benar: <b>${esc(it.a)}</b>.` : ""}</p>`;
  if (it.t === "m")
    h += `<ul class="optres">${optsOf(it, today)
      .map(
        (o, k) =>
          `<li class="${o === it.a ? "ok" : o === a.g ? "bad" : ""}"><i>${"ABCDEF"[k]}</i><span>${esc(o)}</span>${o === it.a ? "<b>BENAR</b>" : o === a.g ? "<b>PILIHANMU</b>" : ""}</li>`,
      )
      .join("")}</ul>`;
  if (it.t === "s")
    h += `<ol class="top5">${it.l
      .map((x, k) => {
        const rk = rankOf(it.l, k),
          me = a.k != null ? a.k === k : a.r === k + 1;
        return `<li class="${me ? "me" : ""}"><span class="rk">${rk}</span><span>${esc(x.n)}</span><span class="v">${x.v == null ? "" : esc((fmt(x.v) + " " + (it.u || "")).trim())}<em>${PTS[rk - 1]} PTS</em></span></li>`;
      })
      .join("")}</ol>`;
  h += `</div><button class="pbtn" id="next" type="button">${last ? "Lihat akhir lari ▶" : "Soal berikutnya ▶"}</button>`;
  $("stage").innerHTML = h;
  $("next").addEventListener("click", () => {
    fb = null;
    if (last) {
      view = "done";
      render();
      /* ⇄ KONEKTOR: lapangan.js mengabarkan saat menendang dan saat bola kena → suara.js */
      const e = scene.END(day.s);
      scene.finish(
        day.s,
        () => celebrate(true),
        (tahap) => suara.main("akhir", e, tahap),
      );
      window.scrollTo(0, 0);
    } else beginQ();
  });
  $("next").focus({ preventScroll: true });
}

function shareText() {
  const t = titleOf(day.s),
    e = scene.END(day.s);
  return `Kuis Bola Harian #${day.n}\n${day.s}/600 · ${t[1]} ${END_EMO[e]}\n${day.a.map((a) => sq(a.p)).join("")}`;
}
/* ⇄ KONEKTOR: tombol klasemen memanggil loadLB() dan status kirim skor memanggil sentLine() dari online.js */
function renderDone() {
  const t = titleOf(day.s),
    e = scene.END(day.s);
  $("stage").innerHTML =
    `<div class="card${day.s >= 500 ? " pro" : ""}"><p class="chip">KUIS #${day.n} · AKHIR LARI</p>${day.s >= 500 ? `<p class="probadge">🏆 THE PROFESSOR</p>` : ""}<p class="ending">${esc(END_TXT[e])}</p><div class="big">${day.s}<span> / 600</span></div><p class="dsub">GELAR HARI INI</p><p class="ending" style="margin:4px 0 6px">${t[1]}</p><p class="lead">${t[3]}</p><div class="sqs" aria-label="Ringkasan enam jawaban">${day.a.map((a) => `<i class="${cls(a)}"></i>`).join("")}</div><p class="sent" id="sentSt" role="status"></p></div>
${online() && prof ? `<button class="pbtn red" id="lbBtn" type="button" aria-expanded="${lbOpen}" aria-controls="lb">🏆 Klasemen minggu ini</button><div class="card lb" id="lb" ${lbOpen ? "" : "hidden"}></div>` : ""}
<div class="btn2"><button class="pbtn" id="copy" type="button">Salin hasil</button><button class="pbtn soft" type="button" data-dlg="stats">Statistik</button></div>
<p class="copied" id="copied" role="status"></p>
<div class="card"><p class="chip">REKAP</p><ul class="recap">${day.q.map((it, i) => `<li><span>${i + 1}. ${esc(it.q)}</span><b>+${day.a[i].p}</b></li>`).join("")}</ul></div>
<p class="cd">KUIS BERIKUTNYA DALAM<br><span id="cd">--:--:--</span></p>`;
  if ($("lbBtn")) {
    $("lbBtn").addEventListener("click", () => {
      lbOpen = !lbOpen;
      $("lb").hidden = !lbOpen;
      $("lbBtn").setAttribute("aria-expanded", lbOpen);
      if (lbOpen) {
        loadLB();
        $("lb").scrollIntoView({ block: "nearest" });
      }
    });
    if (lbOpen) loadLB();
  }
  sentLine();
  $("copy").addEventListener("click", () => {
    const s = shareText(),
      done = () => ($("copied").textContent = "Hasil disalin. Tempel di chat atau media sosial.");
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(s).then(done, () => {
        $("copied").textContent = s;
      });
    else $("copied").textContent = s;
  });
  tick();
}

function tick() {
  const n = new Date();
  if (keyOf(n) !== today) {
    init();
    return;
  }
  const el = $("cd");
  if (!el) return;
  const d = Math.max(0, mid(n).getTime() + 864e5 - n.getTime());
  el.textContent =
    pad(Math.floor(d / 36e5)) + ":" + pad(Math.floor(d / 6e4) % 60) + ":" + pad(Math.floor(d / 1e3) % 60);
}

function render() {
  if (view !== "q") clearInterval(qTimer);
  if (day.a.length >= 6 && view !== "fb") view = "done";
  const cq = view === "q" && day.q && day.q[day.a.length];
  document.body.classList.toggle("compact", !!cq && cq.t !== "m");
  if (view === "fb") renderFb();
  else if (view === "done") renderDone();
  else if (view === "q") renderQ();
  else renderHome();
  track();
}

/* ===== Dialog: cara main, gelar, statistik ===== */
function statsData() {
  const done = Object.entries(store.days)
    .filter(([, v]) => v && typeof v.s === "number")
    .sort((a, b) => (a[0] < b[0] ? 1 : -1));
  const sc = done.map(([, v]) => v.s),
    avg = sc.length ? Math.round(sc.reduce((a, b) => a + b, 0) / sc.length) : null;
  let st = 0,
    c = mid(new Date()).getTime() + 36e5;
  const ok = (k) => store.days[k] && typeof store.days[k].s === "number";
  if (!ok(keyOf(new Date(c)))) c -= 864e5;
  while (ok(keyOf(new Date(c)))) {
    st++;
    c -= 864e5;
  }
  return { done, sc, avg, st };
}
const ladderHTML = () => {
  const t = day.s != null ? titleOf(day.s) : null;
  return `<ol class="ladder">${TT.map((x) => `<li class="${t && t[1] === x[1] ? "on" : ""}"><span class="rg">${x[2]} POIN</span><h3>${x[1]}</h3><p>${x[3]}</p></li>`).join("")}</ol>`;
};
/* ⇄ KONEKTOR: kind "profil" diteruskan ke openProfile() di online.js */
function openDlg(kind) {
  if (kind === "profil") {
    if (prof && online()) openProfile();
    return;
  }
  const d = $("dlg"),
    B = $("dlgB");
  if (kind === "help") {
    $("dlgT").textContent = "CARA MAIN";
    B.innerHTML = `<ol class="steps"><li><span>Setiap hari ada <b>6 soal</b> yang sama untuk semua pemain. Soal baru muncul tengah malam.</span></li><li><span>Komposisinya: <b>2 tebak tepat, 2 statistik, 2 pilihan ganda</b>. Setiap soal hanya bisa dijawab sekali, dan waktu habis berarti 0 poin.</span></li><li><span><b>Tebak tepat</b> (25 detik): benar 100 poin, salah 0. Nama belakang saja sudah cukup.</span></li><li><span><b>Tebak statistik</b> (25 detik): sebut satu nama dari lima besar. Peringkat 1 = 100, 2 = 80, 3 = 60, 4 = 40, 5 = 20. Nama depan atau belakang saja sudah cukup.</span></li><li><span><b>Pilihan ganda</b> (15 detik): ketuk satu dari empat pilihan. Benar 100 poin, salah 0.</span></li><li><span>Poin jadi jarak lari. Jawaban 100 poin dibayar dengan <b>Roulette</b>, 60–80 poin dengan <b>Elastico</b>, dan 20–40 poin dengan <b>Nutmeg</b> melewati bek lawan.</span></li><li><span>Suasana stadion makin meriah setiap skor lewat <b>101, 201, 301, 401, dan 501</b>. Lewat 501, stadion berpesta.</span></li><li><span>Tempat si Nomor 10 berhenti menentukan akhir larinya dan gelarmu.</span></li><li><span>Game ini bersuara. Ketuk tombol speaker di pojok kanan atas untuk mematikan atau menyalakannya.</span></li></ol><p class="dsub">AKHIR LARI DAN GELAR</p>${ladderHTML()}`;
  } else if (kind === "titles") {
    $("dlgT").textContent = "GELAR HARIAN";
    B.innerHTML = `<p>Skor maksimal 600 poin (6 soal × 100 poin).</p>${ladderHTML()}`;
  } else {
    $("dlgT").textContent = "STATISTIK PRIBADI";
    const { done, sc, avg, st } = statsData(),
      cnt = TT.map((x) => sc.filter((s) => titleOf(s)[1] === x[1]).length),
      mx = Math.max(1, ...cnt);
    B.innerHTML = `<div class="sgrid"><div><b>${sc.length}</b><span>Kuis selesai</span></div><div><b>${avg ?? "–"}</b><span>Rata-rata skor</span></div><div><b>${sc.length ? Math.max(...sc) : "–"}</b><span>Skor terbaik</span></div><div><b>${st}</b><span>Hari beruntun</span></div></div>
<p class="dsub">SEBARAN GELAR</p><div class="dist">${TT.map((x, k) => `<div><span>${x[1]}</span><span class="dbar"><i style="width:${(cnt[k] / mx) * 100}%"></i></span><b>${cnt[k]}</b></div>`).join("")}</div>
<p class="dsub">RIWAYAT</p>${
      done.length
        ? `<table><thead><tr><th>TANGGAL</th><th class="r">KUIS</th><th class="r">SKOR</th><th>GELAR</th></tr></thead><tbody>${done
            .slice(0, 10)
            .map(
              ([k, v]) =>
                `<tr><td>${esc(fmtD(k))}</td><td class="r">#${esc(v.n)}</td><td class="r">${v.s}</td><td>${titleOf(v.s)[1]}</td></tr>`,
            )
            .join("")}</tbody></table>`
        : `<p class="note">Belum ada riwayat. Selesaikan kuis hari ini untuk mulai mengisi statistik.</p>`
    }
<p class="note">Data hanya tersimpan di browser ini. <button class="ghost" type="button" id="wipe" style="padding:4px 0">Hapus data di perangkat ini</button></p>`;
    $("wipe").addEventListener("click", function () {
      if (this.dataset.sure) {
        store = { days: {} };
        save();
        d.close();
        init();
        return;
      }
      this.dataset.sure = "1";
      this.textContent = "Yakin? Ketuk sekali lagi untuk menghapus";
    });
  }
  if (!d.open) d.showModal();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-dlg]");
  if (b) openDlg(b.dataset.dlg);
});
$("dlgX").addEventListener("click", () => $("dlg").close());
$("dlg").addEventListener("click", (e) => {
  if (e.target === $("dlg")) $("dlg").close();
});
$("home").addEventListener("click", (e) => {
  e.preventDefault();
  if (view === "done" || view === "fb" || view === "q") return;
  view = "home";
  render();
});

/* ⇄ KONEKTOR: dipanggil mulai.js saat halaman dibuka dan oleh tick() saat ganti hari (WIB) */
function init() {
  now = new Date();
  today = keyOf(now);
  let dirty = false;
  for (const k in store.days) {
    if (k !== today && store.days[k] && (store.days[k].q || store.days[k].cur)) {
      delete store.days[k].q;
      delete store.days[k].cur;
      dirty = true;
    }
  }
  let d = store.days[today];
  if (!d || !Array.isArray(d.a)) {
    d = store.days[today] = { n: dayIdx(now) + 1, a: [] };
    dirty = true;
  }
  if (d.q && !validSet(d.q)) {
    delete d.q;
    delete d.cur;
    dirty = true;
  }
  if (!d.q && d.a.length) {
    d.q = clone(legacySet(now));
    dirty = true;
  }
  if (d.a.length >= 6 && typeof d.s !== "number") {
    d.s = d.a.reduce((x, y) => x + (y.p || 0), 0);
    dirty = true;
  }
  if (dirty) save();
  day = d;
  fb = null;
  if (day.a.length >= 6) {
    view = "done";
    scene.place(0);
    scene.finish(day.s, () => celebrate(false));
    setVibe(scene.tierOf(day.s));
  } else {
    scene.place(total());
    setVibe(scene.tierOf(total()));
    view = day.q && day.cur && day.cur.i === day.a.length ? "q" : "home";
  }
  if (total() >= 500) scene.setPro(true, false);
  render();
}

/* ⇄ KONEKTOR: dipanggil mulai.js setelah soal.json & bank-soal.json selesai dimuat */
function setReady() {
  if (ready) return;
  ready = true;
  if (view === "home") render();
}
