/* =====================================================================
   js/online.js — koneksi ke backend Supabase (urutan muat: 6)
   ---------------------------------------------------------------------
   Isi    : login username/tamu + posisi, kirim skor (dengan antrean kalau
            offline), klasemen mingguan, chip & dialog profil.

   KONEKTOR — ke backend:
     • Library window.supabase (dimuat dari CDN di index.html)
     • Tabel pemain & skor serta fungsi klasemen_mingguan — dibuat oleh
       supabase/setup.sql. SB_URL & SB_KEY di bawah menunjuk proyek Supabase.

   KONEKTOR — elemen di index.html yang dipakai:
     #profBtn #stage (kotak login) #dlg #dlgT #dlgB, serta #lb dan #sentSt
     yang dibuat permainan.js di layar hasil

   KONEKTOR — memakai dari file lain:
     • aturan.js    → esc
     • permainan.js → $, store, save, today, day, view, render

   KONEKTOR — dipakai oleh file lain:
     • permainan.js → prof, authState, cdnFail, lbOpen, online(), needLogin(),
                      renderLogin(), queueScore(), sentLine(), loadLB(),
                      openProfile()
     • mulai.js     → onlineInit()
   ===================================================================== */

/* ===== Online (Supabase): login, skor, klasemen mingguan ===== */
const SB_URL = "https://nhijgtfddxghdmuwlffc.supabase.co",
  SB_KEY = "sb_publishable_R4WVMrBfkWiPFKVKNueFjg_WfuyA29I";
const POS = ["CF", "AM", "CM", "DM", "WG", "WB", "CB", "GK"];
const POS_NAMA = {
  CF: "Penyerang",
  AM: "Gel. serang",
  CM: "Gel. tengah",
  DM: "Gel. bertahan",
  WG: "Sayap",
  WB: "Bek sayap",
  CB: "Bek tengah",
  GK: "Kiper",
};
const LEGENDA = [
  "adriano",
  "ronaldinho",
  "ronaldo",
  "kaka",
  "pele",
  "zidane",
  "maradona",
  "messi",
  "totti",
  "pirlo",
  "xavi",
  "iniesta",
  "henry",
  "drogba",
  "rooney",
  "beckham",
  "maldini",
  "buffon",
  "casillas",
  "puyol",
  "nesta",
  "cafu",
  "figo",
  "raul",
  "etoo",
  "shevchenko",
  "nedved",
  "gerrard",
  "lampard",
  "cantona",
  "baggio",
  "batistuta",
  "klose",
  "ballack",
  "kahn",
  "cruyff",
  "eusebio",
  "garrincha",
  "zico",
  "romario",
  "rivaldo",
  "neymar",
  "salah",
  "modric",
  "benzema",
  "mbappe",
  "haaland",
  "bepe",
  "boaz",
  "kurniawan",
  "ponaryo",
  "witan",
];
const QK = "kbh-antrian-skor",
  PK = "kbh-profil";
/* authState: off (tanpa Supabase) | loading | need (perlu login) | ready | error */
let sb = null,
  prof = null,
  authState = "off",
  cdnFail = false,
  offlinePlay = false,
  lbOpen = false;
const lsGet = (k, d) => {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : d;
  } catch (e) {
    return d;
  }
};
const lsSet = (k, v) => {
  try {
    if (v == null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {}
};
const guestName = () =>
  LEGENDA[Math.floor(Math.random() * LEGENDA.length)] + (10 + Math.floor(Math.random() * 9990));
const validUser = (u) => /^[A-Za-z0-9_]{3,15}$/.test(u);
const online = () => authState !== "off" && !offlinePlay;
const needLogin = () => online() && (authState === "need" || authState === "error");
const soft = () => {
  profChip();
  if (view === "home" || view === "done") render();
};
const ringkas = (a) => a.map((x) => (x.p === 100 ? "G" : x.p >= 60 ? "Y" : x.p >= 20 ? "O" : "X")).join("");

/* ⇄ KONEKTOR: dipanggil mulai.js; setelah selesai memanggil render() milik permainan.js */
async function onlineInit() {
  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    cdnFail = true;
    soft();
    return;
  }
  try {
    sb = window.supabase.createClient(SB_URL, SB_KEY);
  } catch (e) {
    cdnFail = true;
    soft();
    return;
  }
  prof = lsGet(PK, null);
  authState = prof ? "ready" : "loading";
  soft();
  try {
    const {
      data: { session },
    } = await sb.auth.getSession();
    if (!session) {
      prof = null;
      lsSet(PK, null);
      authState = "need";
    } else {
      const { data, error } = await sb
        .from("pemain")
        .select("username,posisi,tamu")
        .eq("id", session.user.id)
        .maybeSingle();
      if (error) throw error;
      if (data) {
        prof = data;
        lsSet(PK, data);
        authState = "ready";
        flushQueue();
      } else {
        prof = null;
        lsSet(PK, null);
        authState = "need";
      }
    }
  } catch (e) {
    authState = prof ? "ready" : "error";
  }
  profChip();
  render();
  addEventListener("online", () => flushQueue());
}

async function session() {
  const {
    data: { session: s },
  } = await sb.auth.getSession();
  if (s) return s;
  const { data, error } = await sb.auth.signInAnonymously();
  if (error) throw error;
  return data.session;
}
const dupOf = (e) =>
  e && e.code === "23505" ? (/pemain_pkey/.test(e.message || "") ? "pkey" : "username") : null;

async function register(mode, name, posisi) {
  const s = await session(),
    uid = s.user.id,
    tamu = mode === "tamu";
  for (let i = 0; i < (tamu ? 6 : 1); i++) {
    const username = tamu && i > 0 ? guestName() : name;
    const { error } = await sb.from("pemain").insert({ id: uid, username, posisi, tamu });
    if (!error) {
      prof = { username, posisi, tamu };
      break;
    }
    const d = dupOf(error);
    if (d === "pkey") {
      const { data, error: e2 } = await sb
        .from("pemain")
        .select("username,posisi,tamu")
        .eq("id", uid)
        .maybeSingle();
      if (e2 || !data) throw e2 || error;
      prof = data;
      break;
    }
    if (d !== "username") throw error;
    if (!tamu) throw { code: "taken" };
  }
  if (!prof) throw { code: "taken" };
  lsSet(PK, prof);
  authState = "ready";
  profChip();
  /* Kuis hari ini sudah selesai sebelum login? Kirim skornya juga. */
  if (day && typeof day.s === "number" && !day.sent) queueScore();
  return prof;
}

async function updateProfile(fields) {
  const s = await session();
  const { error } = await sb.from("pemain").update(fields).eq("id", s.user.id);
  if (error) throw error;
  Object.assign(prof, fields);
  lsSet(PK, prof);
  profChip();
}

/* ---- Skor: dikirim saat kuis selesai, diantre di HP kalau koneksi gagal ---- */
let flushing = null,
  sendState = "";
/* ⇄ KONEKTOR: dipanggil permainan.js (answer) saat soal keenam selesai */
function queueScore() {
  if (!online() || !prof || !day || typeof day.s !== "number" || day.sent) return Promise.resolve();
  const q = lsGet(QK, []);
  if (!q.some((x) => x.tanggal === today)) q.push({ tanggal: today, skor: day.s, ringkasan: ringkas(day.a) });
  lsSet(QK, q);
  return flushQueue();
}
function markSent(k) {
  if (store.days[k]) {
    store.days[k].sent = 1;
    save();
  }
}
function flushQueue() {
  if (flushing) return flushing;
  if (!sb || !prof || authState !== "ready") return Promise.resolve();
  const q = lsGet(QK, []);
  if (!q.length) return Promise.resolve();
  sendState = "sending";
  sentLine();
  flushing = (async () => {
    const keep = [];
    for (const r of q) {
      let error = null;
      try {
        ({ error } = await sb.from("skor").insert(r));
      } catch (e) {
        error = { code: "net" };
      }
      if (!error || error.code === "23505") {
        markSent(r.tanggal);
        continue;
      }
      if (error.code === "42501" || error.code === "23514" || error.code === "23503") {
        continue;
      } /* ditolak aturan: dibuang */
      keep.push(r);
    }
    lsSet(QK, keep);
    sendState = keep.some((r) => r.tanggal === today) ? "queued" : "";
  })().finally(() => {
    flushing = null;
    sentLine();
  });
  return flushing;
}
function sentLine() {
  const el = $("sentSt");
  if (!el) return;
  if (!online()) {
    el.textContent = cdnFail
      ? "Klasemen sedang tidak tersedia, jadi skor ini tidak tercatat."
      : offlinePlay
        ? "Main tanpa klasemen: skor ini tidak tercatat."
        : "";
    return;
  }
  if (day.sent) {
    el.textContent = "✓ Skor tercatat di klasemen minggu ini.";
    el.className = "sent ok";
    return;
  }
  el.className = "sent";
  el.textContent =
    sendState === "sending"
      ? "Menyimpan skor ke klasemen…"
      : sendState === "queued"
        ? "Koneksi gagal. Skor disimpan di HP dan dikirim otomatis saat koneksi pulih."
        : !prof
          ? "Masuk dulu supaya skor tercatat di klasemen."
          : "";
}

/* ---- Klasemen mingguan (Sabtu–Jumat, WIB) ---- */
const fmtR = (a, b) => {
  const f = (k) => {
    const p = k.split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]);
  };
  const A = f(a),
    B = f(b);
  return A.getMonth() === B.getMonth()
    ? `${A.getDate()}–${B.getDate()} ${B.toLocaleDateString("id-ID", { month: "short" })}`
    : `${A.toLocaleDateString("id-ID", { day: "numeric", month: "short" })} – ${B.toLocaleDateString("id-ID", { day: "numeric", month: "short" })}`;
};
/* ⇄ KONEKTOR: dipanggil permainan.js (tombol Klasemen minggu ini); memanggil fungsi klasemen_mingguan di Supabase */
async function loadLB() {
  const box = $("lb");
  if (!box) return;
  box.innerHTML = `<p class="chip">KLASEMEN MINGGU INI</p><p class="note">Memuat klasemen…</p>`;
  try {
    await flushQueue();
    const s = await session();
    const { data, error } = await sb.rpc("klasemen_mingguan", { p_pemain: s.user.id });
    if (error) throw error;
    if (!$("lb")) return;
    const rows = Array.isArray(data) ? data : [];
    const per = rows[0] ? fmtR(rows[0].mulai, rows[0].selesai) : "";
    let li = rows
      .filter((r) => r.peringkat <= 5)
      .map(lbRow)
      .join("");
    const me = rows.find((r) => r.saya && r.peringkat > 5);
    if (me) li += `<li class="gap" aria-hidden="true">⋯</li>` + lbRow(me);
    $("lb").innerHTML =
      `<p class="chip">KLASEMEN MINGGU INI${per ? " · " + esc(per.toUpperCase()) : ""}</p>${rows.length ? `<ol class="lbl">${li}</ol>` : `<p class="note">Belum ada skor minggu ini.</p>`}
${rows.length && !rows.some((r) => r.saya) ? `<p class="note">Skormu belum masuk klasemen.</p>` : ""}<p class="note">Total skor Sabtu–Jumat (WIB). Klasemen mulai dari nol lagi setiap Sabtu 00.00 WIB.</p>`;
  } catch (e) {
    if (!$("lb")) return;
    $("lb").innerHTML =
      `<p class="chip">KLASEMEN MINGGU INI</p><p class="note">Klasemen belum bisa dimuat. Periksa koneksi internetmu.</p><button class="lbtn" type="button" id="lbRetry">Coba lagi</button>`;
    $("lbRetry").addEventListener("click", loadLB);
  }
}
function lbRow(r) {
  const md = r.peringkat <= 3 ? ` m${r.peringkat}` : "";
  return `<li class="${r.saya ? "me" : ""}"><span class="rk${md}">${r.peringkat}</span><span class="nm"><b>${esc(r.username)}</b><i class="pos">${esc(r.posisi)}</i>${r.saya ? `<em>KAMU</em>` : ""}</span><span class="pt">${Number(r.total).toLocaleString("id-ID")}<small>${r.hari} hari</small></span></li>`;
}

/* ---- Tampilan: kotak login, chip profil, dialog profil ---- */
function posChips(name, sel) {
  return `<div class="posg" role="radiogroup" aria-label="Posisi favorit">${POS.map((p) => `<label class="pc"><input type="radio" name="${name}" value="${p}" ${p === sel ? "checked" : ""}><b>${p}</b><span>${POS_NAMA[p]}</span></label>`).join("")}</div>`;
}
/* ⇄ KONEKTOR: dipanggil permainan.js (renderHome) saat pemain belum masuk */
function renderLogin() {
  const g = guestName();
  $("stage").innerHTML =
    `<div class="card login"><p class="chip">MASUK KE LAPANGAN</p><h1 class="h1">Siapa namamu di lapangan?</h1>
<div class="seg2" role="radiogroup" aria-label="Cara masuk"><label><input type="radio" name="lgm" value="user" checked><span>Pakai username</span></label><label><input type="radio" name="lgm" value="tamu"><span>Main sebagai tamu</span></label></div>
<div id="lgU"><label class="lbl2" for="lgName">Username</label><input class="ans" id="lgName" maxlength="15" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="mis. budi_10"><p class="hint">3–15 karakter: huruf, angka, atau garis bawah.</p></div>
<div id="lgG" hidden><p class="lbl2">Nama tamu</p><div class="gname"><b id="lgGN">${esc(g)}</b><button class="lbtn" type="button" id="lgRe">Acak lagi</button></div><p class="hint">Bisa diganti dengan username sendiri nanti, skormu tetap aman.</p></div>
<p class="lbl2">Posisi favorit</p>${posChips("lgp", "")}
<p class="note">Username, posisi, dan skormu akan tampil di klasemen yang bisa dilihat semua pemain.</p>
<button class="pbtn" type="button" id="lgGo">Masuk ▶</button><p class="ast" id="lgMsg" role="status"></p>
${authState === "error" ? `<button class="ghost" type="button" id="lgOff">Main tanpa klasemen</button>` : ""}</div>
<div class="links"><button class="lbtn" type="button" data-dlg="help">Cara main</button><button class="lbtn" type="button" data-dlg="titles">Gelar</button><button class="lbtn" type="button" data-dlg="stats">Statistik</button></div>`;
  const mode = () => document.querySelector("input[name=lgm]:checked").value;
  const msg = (m, bad) => {
    $("lgMsg").textContent = m;
    $("lgMsg").className = "ast" + (bad ? " bad" : "");
  };
  document.querySelectorAll("input[name=lgm]").forEach((r) =>
    r.addEventListener("change", () => {
      const t = mode() === "tamu";
      $("lgU").hidden = t;
      $("lgG").hidden = !t;
      msg("");
    }),
  );
  $("lgRe").addEventListener("click", () => {
    $("lgGN").textContent = guestName();
  });
  if (authState === "error")
    msg("Server klasemen belum bisa dihubungi. Coba lagi sebentar, atau main tanpa klasemen.", true);
  if ($("lgOff"))
    $("lgOff").addEventListener("click", () => {
      offlinePlay = true;
      soft();
    });
  $("lgGo").addEventListener("click", async () => {
    const m = mode(),
      pos = (document.querySelector("input[name=lgp]:checked") || {}).value;
    const name = m === "tamu" ? $("lgGN").textContent : $("lgName").value.trim();
    if (m === "user" && !validUser(name)) {
      msg("Username harus 3–15 karakter: huruf, angka, atau garis bawah.", true);
      $("lgName").focus();
      return;
    }
    if (!pos) {
      msg("Pilih posisi favoritmu dulu.", true);
      return;
    }
    $("lgGo").disabled = true;
    msg("Menyiapkan akun…");
    try {
      await register(m, name, pos);
      render();
    } catch (e) {
      $("lgGo").disabled = false;
      if (e && e.code === "taken")
        msg(
          m === "tamu"
            ? "Nama tamu bentrok terus. Ketuk Acak lagi, lalu coba lagi."
            : "Username itu sudah dipakai. Coba yang lain.",
          true,
        );
      else msg("Gagal terhubung ke server. Periksa internetmu lalu coba lagi.", true);
    }
  });
}
function profChip() {
  const b = $("profBtn");
  if (!b) return;
  if (!prof || !online()) {
    b.hidden = true;
    return;
  }
  b.hidden = false;
  b.innerHTML = `<i class="pos">${esc(prof.posisi)}</i><span>${esc(prof.username)}</span>`;
  b.setAttribute("aria-label", `Profil: ${prof.username}, posisi ${prof.posisi}`);
}
/* ⇄ KONEKTOR: dipanggil permainan.js (openDlg "profil") */
function openProfile() {
  const d = $("dlg"),
    B = $("dlgB");
  $("dlgT").textContent = "PROFIL PEMAIN";
  B.innerHTML = `<div><label class="lbl2" for="pfName">Username</label><input class="ans" id="pfName" maxlength="15" autocapitalize="none" spellcheck="false" value="${esc(prof.username)}"><p class="hint">3–15 karakter: huruf, angka, atau garis bawah. Skormu tetap aman saat ganti nama.</p></div>
<div><p class="lbl2">Posisi favorit</p>${posChips("pfp", prof.posisi)}</div>
<button class="pbtn" type="button" id="pfSave">Simpan</button><p class="ast" id="pfMsg" role="status"></p>
<p class="note">Akun ini tersimpan di browser HP ini saja. Kalau data browser dihapus atau berganti HP, akun lama tidak bisa dipakai lagi.</p>`;
  $("pfSave").addEventListener("click", async () => {
    const name = $("pfName").value.trim(),
      pos = document.querySelector("input[name=pfp]:checked").value,
      m = $("pfMsg");
    if (!validUser(name)) {
      m.textContent = "Username harus 3–15 karakter: huruf, angka, atau garis bawah.";
      m.className = "ast bad";
      return;
    }
    const f = {};
    if (name !== prof.username) {
      f.username = name;
      f.tamu = false;
    }
    if (pos !== prof.posisi) f.posisi = pos;
    if (!Object.keys(f).length) {
      d.close();
      return;
    }
    $("pfSave").disabled = true;
    m.textContent = "Menyimpan…";
    m.className = "ast";
    try {
      await updateProfile(f);
      m.textContent = "Tersimpan.";
      m.className = "ast good";
      setTimeout(() => d.close(), 600);
    } catch (e) {
      $("pfSave").disabled = false;
      m.textContent =
        dupOf(e) === "username"
          ? "Username itu sudah dipakai. Coba yang lain."
          : "Gagal menyimpan. Periksa internetmu lalu coba lagi.";
      m.className = "ast bad";
    }
  });
  if (!d.open) d.showModal();
}
