/* =====================================================================
   js/lapangan.js — animasi lapangan piksel (urutan muat: 3)
   ---------------------------------------------------------------------
   Isi    : menggambar stadion, si Nomor 10, bek lawan, skill (Roulette,
            Elastico, Nutmeg), suasana stadion per tingkat skor, akhir lari,
            pesta The Professor, serta topi toga & kacamata Professor.
            Semua digambar ke <canvas id="cv"> di index.html.

   KONEKTOR — memakai dari file lain:
     • aturan.js    → rng

   KONEKTOR — dipakai oleh file lain (lewat objek `scene`):
     • permainan.js → scene.place(skor)        taruh pemain tanpa animasi
                      scene.runTo(skor, opsi)  lari + skill; opsi.onMove,
                                               opsi.onArrive (callback)
                      scene.finish(skor, cb, saatAkhir)  akhir lari; cb saat GOL;
                                               saatAkhir("tendang"/"kena") untuk suara
                      scene.setPro(on, efek)   pasang topi toga Professor
                      scene.tierOf(skor)       tingkat suasana 0–5
                      scene.END(skor)          jenis akhir lari
   ===================================================================== */

/* ===== Adegan piksel: pemain bola berlari dari terowongan ke gawang ===== */
const scene = (() => {
  const cv = document.getElementById("cv"),
    g = cv.getContext("2d");
  const VH = 80,
    WORLD = 600,
    FEET = 74,
    GX = 556;
  const ANCH = [
    [0, 28],
    [100, 118],
    [200, 226],
    [300, 330],
    [400, 436],
    [500, 498],
    [600, 522],
  ];
  const xOf = (s) => {
    s = Math.max(0, Math.min(600, s));
    for (let i = 1; i < ANCH.length; i++) {
      const [a, xa] = ANCH[i - 1],
        [b, xb] = ANCH[i];
      if (s <= b) return xa + ((xb - xa) * (s - a)) / (b - a);
    }
    return 522;
  };
  const tierOf = (s) => (s >= 501 ? 5 : s >= 401 ? 4 : s >= 301 ? 3 : s >= 201 ? 2 : s >= 101 ? 1 : 0);
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const isDark = () => {
    const t = document.documentElement.getAttribute("data-theme");
    return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  };
  let VW = 140,
    px = xOf(0),
    tx = px,
    cam = 0,
    camSet = false,
    runT = 0,
    end = null,
    endT = -1,
    lastT = 0,
    lastDraw = 0,
    fired = false,
    onGoal = null,
    onEnd = null,
    endEv = 0;
  /* Detik (sejak akhir lari dimulai) saat bola kena sasaran, per jenis akhir lari */
  const HIT_AT = { gol: 0.9, tiang: 0.75, tribun: 0.35, merah: 1, tengah: 0.6, terowongan: 0.6 };
  let tier = 0,
    pendTier = null,
    mv = null,
    beaten = [],
    cbs = {},
    arrivedFired = true,
    nextFw = 0,
    streak = 0,
    party = false,
    partyT = -1,
    capOn = false;
  const GOLDS = ["#ffd23f", "#ffe680", "#ffffff", "#f2b705", "#fff3b0"];
  let parts = [],
    smoke = [],
    fw = [],
    rain = [];

  /* Sprite 11×16. h rambut, s kulit, k gelap, j kaus, w putih */
  const HEAD = ["...hhhh....", "..hhhhhh...", "..hhssss...", "..hsssks...", "..hssss....", "...sss....."];
  const IDLE = [
    ...HEAD,
    "..jjjjjj...",
    ".jjjwwjjj..",
    ".sjjwwjjs..",
    ".sjjjjjjs..",
    "..jjjjjj...",
    "..wwwwww...",
    "..ww..ww...",
    "..ss..ss...",
    "..jj..jj...",
    ".kkk..kkk..",
  ];
  const RUNA = [
    ...HEAD,
    "..jjjjjj...",
    "sjjjwwjjj..",
    "..jjwwjjjs.",
    "..jjjjjjs..",
    "..jjjjjj...",
    "..wwwwww...",
    ".www..www..",
    "ss.....ss..",
    "jj......jj.",
    "kk......kkk",
  ];
  const RUNB = [
    ...HEAD,
    "..jjjjjj...",
    "..jjwwjjj..",
    ".sjjwwjjj..",
    "..jjjjjjs..",
    "..jjjjjj...",
    "..wwwwww...",
    "...wwww....",
    "....ss.....",
    "...jjj.....",
    "...kkkk....",
  ];
  const KICK = [
    ...HEAD,
    "..jjjjjj...",
    ".jjjwwjjj..",
    "sjjjwwjjjs.",
    "..jjjjjj...",
    "..jjjjjj...",
    "..wwwwww...",
    "..ww..www..",
    "..ss...sss.",
    "..jj....kkk",
    ".kkk.......",
  ];
  const FRONT = [
    "...hhhhh...",
    "..hhhhhhh..",
    "..hsssssh..",
    "..sksssks..",
    "..sssssss..",
    "....sss....",
    "..jjjjjjj..",
    ".jjjjwjjjj.",
    ".sjjjwjjjs.",
    ".sjjjjjjjs.",
    "..jjjjjjj..",
    "..wwwwwww..",
    "..www.www..",
    "..ss...ss..",
    "..jj...jj..",
    ".kkk...kkk.",
  ];
  const BACK = [
    "...hhhhh...",
    "..hhhhhhh..",
    "..hhhhhhh..",
    "..hhhhhhh..",
    "..shhhhhs..",
    "....sss....",
    "..jjjjjjj..",
    ".jjwjwwwjj.",
    ".sjwjwjwjs.",
    ".sjwjwwwjs.",
    "..jjjjjjj..",
    "..wwwwwww..",
    "..www.www..",
    "..ss...ss..",
    "..jj...jj..",
    ".kkk...kkk.",
  ];
  const CHEER = [
    "...hhhh....",
    "..hhhhhh...",
    "s.hhssss.s.",
    "s.hsssks.s.",
    "j.hssss..j.",
    "j..sss...j.",
    "jjjjjjjjjj.",
    "..jjwwjjj..",
    "..jjwwjjj..",
    "..jjjjjj...",
    "..jjjjjj...",
    "..wwwwww...",
    "..ww..ww...",
    "..ss..ss...",
    "..jj..jj...",
    ".kkk..kkk..",
  ];
  const REF = [
    "...hhhh....",
    "..hhhhhh.s.",
    "..hhssss.s.",
    "..hsssks.s.",
    "..hssss..j.",
    "...sss...j.",
    "..jjjjjjjj.",
    ".jjjjjjjj..",
    ".sjjjjjj...",
    ".sjjjjjj...",
    "..jjjjjj...",
    "..jjjjjj...",
    "..jj..jj...",
    "..ss..ss...",
    "..jj..jj...",
    ".kkk..kkk..",
  ];
  const WIDE = [
    ...HEAD,
    "..jjjjjj...",
    "sjjjwwjjjs.",
    "s.jjwwjj.s.",
    "..jjjjjj...",
    "..jjjjjj...",
    "..wwwwww...",
    ".ww....ww..",
    "ss......ss.",
    "jj......jj.",
    "kk......kk.",
  ];
  const SIT = [
    "...........",
    "...........",
    "...........",
    "...........",
    "...........",
    "...........",
    "...hhhh....",
    "..hhhhhh...",
    "..hhssss...",
    "..hsssks...",
    "...sss.....",
    "..jjjjjj...",
    ".sjjjjjjs..",
    "..jjjjjj...",
    "..wwwwwwsss",
    "..wwwwwwjkk",
  ];
  const BALL = [".ww.", "wwkw", "wkww", ".ww."];
  const PAL = { h: "#3b2414", s: "#e3a777", k: "#1a1410", j: "#d8342a", w: "#ffffff" };
  const PALD = { h: "#1a1410", s: "#b97b4f", k: "#1a1410", j: "#2f5fc4", w: "#ffffff" };
  const PALR = { h: "#6b6b6b", s: "#d9a070", k: "#111111", j: "#1e1e1e", w: "#1e1e1e" };
  const PALB = { w: "#ffffff", k: "#1a1410" };
  const GLY = {
    "?": ["kkk", "..k", ".kk", "...", ".k."],
    "!": [".k.", ".k.", ".k.", "...", ".k."],
    ".": [".....", ".....", ".....", ".....", "k.k.k"],
  };
  const MOVE_NAME = { roulette: "ROULETTE!", elastico: "ELASTICO!", nutmeg: "NUTMEG!" };
  const MOVE_DUR = { roulette: 1.3, elastico: 1, nutmeg: 1.1 };

  function spr(rows, pal, x, y, from = 0, to = rows.length, flip = false) {
    x = Math.round(x);
    y = Math.round(y);
    const w = rows[0].length;
    for (let r = from; r < to; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const col = pal[row[c]];
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(x + (flip ? w - 1 - c : c), y + r, 1, 1);
      }
    }
  }
  const rect = (c, x, y, w, h) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };

  /* ---- Suasana stadion per tingkat (0: sepi … 5: pesta) ---- */
  const SKY_L = [
    ["#aebcc6", "#cfd8de"],
    ["#8fd3ff", "#c4ebff"],
    ["#6cc0ff", "#b3e3ff"],
    ["#58a6ee", "#ffd9a0"],
    ["#ee8a5c", "#ffc68c"],
    ["#3b2a6b", "#d0558f"],
  ];
  const SKY_D = [
    ["#080c1b", "#0f1529"],
    ["#0d1430", "#1b2550"],
    ["#0e1636", "#202c5e"],
    ["#10183b", "#27336c"],
    ["#170f38", "#3c2a6e"],
    ["#1d0b36", "#561f66"],
  ];
  const DENS = [0.32, 0.48, 0.62, 0.76, 0.9, 1];
  const FLAGN = [0, 3, 7, 12, 18, 26],
    BANN = [0, 0, 2, 4, 6, 8],
    FLAREN = [0, 0, 0, 2, 4, 7];
  const FPAL = [
    ["#d8342a", "#ffffff"],
    ["#ffc933", "#2a1f16"],
    ["#2f5fc4", "#ffffff"],
    ["#2e9b47", "#ffc933"],
  ];
  const R0 = rng(21);
  const FLAGS = [...Array(26)].map(() => ({
    x: Math.floor(R0() * 880) + 10,
    y: 23 + Math.floor(R0() * 13),
    c: Math.floor(R0() * 4),
    ph: R0() * 6,
  }));
  const BANS = [...Array(8)].map((_, i) => ({
    x: 40 + i * 110 + Math.floor(R0() * 30),
    w: 44 + Math.floor(R0() * 30),
    c: Math.floor(R0() * 4),
  }));
  const FLARES = [...Array(7)].map((_, i) => ({
    x: 70 + i * 120 + Math.floor(R0() * 40),
    y: 37 + Math.floor(R0() * 6),
  }));

  const stands = {};
  function standsFor(dark, t, arms) {
    const key = dark + "-" + t + "-" + arms;
    if (stands[key]) return stands[key];
    const W = 900,
      H = 34,
      o = document.createElement("canvas");
    o.width = W;
    o.height = H;
    const c = o.getContext("2d");
    const base = dark ? "#262b3d" : "#55627a",
      row = dark ? "#1d2131" : "#46526a",
      seat = dark ? "#30364b" : "#66738c",
      roof = dark ? "#13151f" : "#2b2f3a";
    c.fillStyle = base;
    c.fillRect(0, 0, W, H);
    c.fillStyle = roof;
    c.fillRect(0, 0, W, 3);
    const r = rng(77),
      fan = ["#d8342a", "#ffffff", "#ffc933", "#2f5fc4", "#2e9b47", "#f2892a", "#1a1410", "#e3a777"],
      skin = ["#e3a777", "#c68a5a", "#8d5a3b", "#f1c7a0"];
    for (let y = 5; y < H - 2; y += 5) {
      c.fillStyle = row;
      c.fillRect(0, y + 3, W, 1);
      for (let x = 1; x < W - 2; x += 3) {
        const here = r(),
          sk = skin[Math.floor(r() * skin.length)],
          fc = fan[Math.floor(r() * fan.length)],
          up = r();
        if (here >= DENS[t]) {
          c.fillStyle = seat;
          c.fillRect(x, y + 2, 2, 1);
          continue;
        }
        const j = arms && up < 0.6 ? 1 : 0;
        c.fillStyle = sk;
        c.fillRect(x, y - j, 1, 1);
        c.fillStyle = fc;
        c.fillRect(x, y + 1 - j, 2, 2);
        if (j) {
          c.fillStyle = sk;
          c.fillRect(x - 1, y - 2, 1, 1);
          c.fillRect(x + 2, y - 2, 1, 1);
        }
      }
    }
    return (stands[key] = o);
  }

  function resize() {
    const r = cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const w = Math.max(60, Math.round((VH * r.width) / r.height));
    if (w !== VW || cv.height !== VH) {
      VW = w;
      cv.width = VW;
      cv.height = VH;
      g.imageSmoothingEnabled = false;
      if (typeof draw === "function" && lastT) draw(lastT);
    }
    lastDraw = 0;
  }
  if (window.ResizeObserver) new ResizeObserver(resize).observe(cv);
  else addEventListener("resize", resize);

  function ellipse(cx, cy, rx, ry, col) {
    g.fillStyle = col;
    for (let a = 0; a < Math.PI * 2; a += 0.05)
      g.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), 1, 1);
  }
  function slant(x, col) {
    g.fillStyle = col;
    for (let y = 55; y < 80; y++) g.fillRect(Math.round(x - (y - 55) * 0.22), y, 1, 1);
  }
  function bubble(x, y, glyph) {
    x = Math.round(x);
    y = Math.round(y);
    rect("#1a1410", x, y, 11, 9);
    rect("#ffffff", x + 1, y + 1, 9, 7);
    rect("#1a1410", x + 3, y + 9, 2, 1);
    rect("#ffffff", x + 3, y + 8, 2, 1);
    const gl = GLY[glyph];
    spr(gl, { k: "#1a1410" }, x + 1 + Math.floor((9 - gl[0].length) / 2), y + 2);
  }
  function tower(x, lit, t, beam, i) {
    if (beam) {
      const sw = RM.matches ? 0 : Math.sin(t * 1.4 + i) * 28;
      g.fillStyle = "rgba(255,243,176,.07)";
      g.beginPath();
      g.moveTo(x + 4, 4);
      g.lineTo(x - 16 + sw, 80);
      g.lineTo(x + 24 + sw, 80);
      g.closePath();
      g.fill();
      return;
    }
    rect("#3a3f52", x + 3, 4, 2, 18);
    rect(lit ? "#fff3b0" : "#5c5a48", x, 1, 8, 4);
    rect("#3a3f52", x, 4, 8, 1);
    if (lit) {
      g.fillStyle = `rgba(255,243,176,${[0, 0.12, 0.15, 0.19, 0.24, 0.3][tier]})`;
      g.fillRect(x - 6, 5, 20, 16);
    }
  }

  function drawStandsLayer(t, dark, cx) {
    const off = Math.max(0, Math.min(900 - VW, Math.round(cx * 0.6)));
    const arms = tier >= 4 && !RM.matches && Math.floor(t * (tier >= 5 ? 4 : 2)) % 2 === 1;
    const st = standsFor(dark, tier, arms),
      bounce = end === "gol" && endT > 1 && Math.floor(t * 7) % 2 ? -1 : 0;
    g.drawImage(st, off, 0, VW, 34, 0, 20 + bounce, VW, 34);
    /* Tifo */
    if (tier >= 4) {
      const cols = ["#d8342a", "#ffffff", "#ffc933"],
        x0 = tier >= 5 ? 0 : 300,
        x1 = tier >= 5 ? 900 : 520;
      for (let sx = 0; sx < VW; sx++) {
        const wx = sx + off;
        if (wx < x0 || wx > x1) continue;
        const yo = tier >= 5 && !RM.matches ? Math.round(Math.sin(t * 5 - wx * 0.12)) : 0;
        let y = 23,
          ci = -1,
          ys = 23;
        const yEnd = tier >= 5 ? 31 : 37;
        for (; y <= yEnd; y++) {
          const k = Math.floor((wx + y) / 4) % 3;
          if (k !== ci) {
            if (ci >= 0) {
              g.fillStyle = cols[ci];
              g.fillRect(sx, ys + yo, 1, y - ys);
            }
            ci = k;
            ys = y;
          }
        }
        g.fillStyle = cols[ci];
        g.fillRect(sx, ys + yo, 1, y - ys);
      }
    }
    /* Spanduk */
    for (let i = 0; i < BANN[tier]; i++) {
      const b = BANS[i],
        x = b.x - off;
      if (x > VW || x + b.w < 0) continue;
      const [a, c2] = FPAL[b.c];
      rect(a, x, 43, b.w, 5);
      for (let k = 3; k < b.w - 3; k += 4) rect(c2, x + k, 45, 2, 1);
    }
    /* Bendera */
    for (let i = 0; i < FLAGN[tier]; i++) {
      const f = FLAGS[i],
        x = f.x - off;
      if (x < -8 || x > VW + 2) continue;
      const [a, b] = FPAL[f.c];
      rect("#2a1f16", x, f.y, 1, 8);
      for (let c = 0; c < 5; c++) {
        const oy = RM.matches ? 0 : Math.round(Math.sin(t * 8 + f.ph + c * 0.9) * 0.8);
        rect(a, x + 1 + c, f.y + oy, 1, 1);
        rect(b, x + 1 + c, f.y + 1 + oy, 1, 1);
        rect(a, x + 1 + c, f.y + 2 + oy, 1, 1);
      }
    }
    /* Flare dan asapnya */
    for (let i = 0; i < FLAREN[tier]; i++) {
      const f = FLARES[i],
        x = f.x - off;
      if (x < -4 || x > VW + 4) continue;
      rect(Math.floor(t * 12 + i) % 2 ? "#ffd23f" : "#ff4a1c", x, f.y, 2, 2);
      rect("#ff8a2a", x, f.y + 2, 2, 1);
    }
    for (const p of smoke) {
      const x = p.x - off;
      if (x < -3 || x > VW + 3) continue;
      g.fillStyle = `rgba(${p.red ? "230,120,110" : "205,205,210"},${((0.5 * p.life) / p.max).toFixed(3)})`;
      g.fillRect(Math.round(x), Math.round(p.y), 2, 2);
    }
    /* Pesta The Professor: ombak penonton dan kilatan kamera */
    if (partyT >= 0 && !RM.matches) {
      const up = standsFor(dark, 5, true),
        span = VW + 60,
        wx = Math.round((partyT * 90) % span) - 30;
      for (const w of [wx, wx - Math.round(span / 2)]) {
        const a = Math.max(0, w - 14),
          b = Math.min(VW, w + 14);
        if (b > a) g.drawImage(up, Math.min(900 - 1, off + a), 0, b - a, 34, a, 19, b - a, 34);
      }
      g.fillStyle = "#ffffff";
      for (let i = 0; i < 12; i++)
        g.fillRect(Math.floor(Math.random() * VW), 22 + Math.floor(Math.random() * 22), 2, 1);
    }
  }

  function draw(t) {
    const dark = isDark(),
      sky = (dark ? SKY_D : SKY_L)[tier];
    const C = dark
      ? { p1: "#2d7a3a", p2: "#286f34", ln: "#d9f2dc" }
      : { p1: "#43a852", p2: "#3a9a48", ln: "#f4fff4" };
    const cx = Math.round(cam);
    rect(sky[0], 0, 0, VW, 12);
    rect(sky[1], 0, 12, VW, 10);
    if (dark || tier >= 5) {
      const r = rng(9);
      g.fillStyle = "#ffffff";
      for (let i = 0; i < 40; i++) {
        const sx = Math.floor(r() * 1200),
          sy = Math.floor(r() * 16);
        const x = (((sx - cx * 0.2) % 1200) + 1200) % 1200;
        if (x < VW) g.fillRect(x, sy, 1, 1);
      }
    }
    for (const p of fw) {
      g.fillStyle = p.c;
      g.globalAlpha = Math.max(0, Math.min(1, (p.life / p.max) * 1.4));
      g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }
    g.globalAlpha = 1;
    const lit = dark ? tier >= 1 : tier >= 4;
    if (dark || tier >= 4)
      for (let i = 0; i < 4; i++) {
        const x = Math.round(i * 190 + 40 - cx * 0.6);
        if (x > -30 && x < VW + 30) tower(x, lit, t, false, i);
      }
    if (!dark && tier <= 3) {
      const cc = tier === 0 ? "#e6ebef" : "#ffffff";
      for (let i = 0; i < (tier === 0 ? 9 : 6); i++) {
        const x = Math.round(((((i * 130 + 30 - cx * 0.3) % 1170) + 1170) % 1170) - 60),
          y = 3 + (i % 3) * 5;
        if (x > -40 && x < VW + 10) {
          rect(cc, x, y + 2, 22, 4);
          rect(cc, x + 5, y, 10, 3);
          rect(tier === 0 ? "#d5dce2" : "#e8f6ff", x + 2, y + 5, 18, 1);
        }
      }
    }
    drawStandsLayer(t, dark, cx);
    rect(dark ? "#13151f" : "#2b2f3a", 0, 19, VW, 2);
    {
      const x = 4 - cx;
      if (x > -30) {
        rect("#3b3346", x - 2, 32, 26, 22);
        rect("#120f18", x, 36, 22, 19);
        rect("#120f18", x + 2, 34, 18, 2);
        rect("#ffc933", x + 4, 29, 14, 3);
      }
    }
    /* Papan iklan (LED menyala mulai tingkat 3) */
    const ad = ["#ffc933", "#d8342a", "#2f5fc4", "#2e9b47"],
      shift = tier >= 3 && !RM.matches ? Math.floor(t * (tier >= 4 ? 4 : 2)) : 0;
    for (let wx = Math.floor(cx / 20) * 20; wx < cx + VW + 20; wx += 20) {
      const i = (((wx / 20 + shift) % 4) + 4) % 4,
        x = wx - cx;
      const col = tier >= 5 && !RM.matches ? `hsl(${Math.round((wx * 3 + t * 260) % 360)} 85% 55%)` : ad[i];
      rect(col, x, 49, 19, 6);
      rect(i === 0 && tier < 5 ? "#2a1f16" : "#ffffff", x + 3, 51, 2, 2);
      rect(i === 0 && tier < 5 ? "#2a1f16" : "#ffffff", x + 7, 51, 7, 2);
    }
    /* Lapangan */
    for (let wx = Math.floor(cx / 24) * 24; wx < cx + VW + 24; wx += 24)
      rect((wx / 24) % 2 ? C.p1 : C.p2, wx - cx, 55, 24, 25);
    rect(C.ln, 0, 56, VW, 1);
    slant(226 - cx, C.ln);
    ellipse(222 - cx, 67, 24, 8, C.ln);
    slant(452 - cx, C.ln);
    rect(C.ln, 498 - cx, 66, 2, 1);
    slant(532 - cx, C.ln);
    slant(GX + 2 - cx, C.ln);
    const gx = GX - cx,
      shake = end === "gol" && endT > 0.9 && endT < 2.2 ? Math.round(Math.sin(t * 40)) : 0;
    if (gx > -40 && gx < VW + 10) {
      g.fillStyle = "rgba(255,255,255,.55)";
      for (let y = 46; y < 74; y += 2)
        for (let x = gx + 2; x < gx + 22; x += 2) {
          const lim = gx + 18 + Math.round((y - 46) * 0.25);
          if (x <= lim) g.fillRect(x + ((y / 2) % 2 ? 1 : 0) + (x > gx + 8 ? shake : 0), y, 1, 1);
        }
      rect("#ffffff", gx + 2, 45, 18, 2);
      rect("#ffffff", gx, 45, 2, 30);
      g.fillStyle = "#ffffff";
      for (let y = 46; y < 75; y++) g.fillRect(gx + 19 + Math.round((y - 46) * 0.25), y, 1, 1);
    }
    if (tier >= 4 && (dark || tier >= 4))
      for (let i = 0; i < 4; i++) {
        const x = Math.round(i * 190 + 40 - cx * 0.6);
        if (x > -40 && x < VW + 40) tower(x, true, t, true, i);
      }
    /* Bek yang sudah dilewati */
    for (const b of beaten) {
      const x = b.x - cx - 5;
      if (x < -12 || x > VW) continue;
      if (b.type === "sit") spr(SIT, PALD, x, FEET - 16, 0, 16, true);
      else spr(IDLE, PALD, x, FEET - 16);
    }
    /* Wasit (akhir kartu merah) */
    if (end === "merah" && endT >= 0) {
      const k = Math.min(1, endT / 1),
        rx = px + 60 - 44 * k - cx,
        walking = k < 1;
      spr(walking ? (Math.floor(t * 10) % 2 ? RUNA : RUNB) : REF, PALR, rx, FEET - 16, 0, 16, true);
      if (!walking && (Math.floor(t * 4) % 2 || RM.matches)) {
        rect("#1a1410", rx - 1, FEET - 23, 5, 7);
        rect("#e5402a", rx, FEET - 22, 3, 5);
      }
    }
    /* Pemain, bek aktif, bola */
    const P = playerPose(t),
      sx = px - cx,
      D = defPose();
    const drawP = () => {
      if (P.idleBob != null) {
        spr(IDLE, PAL, sx, FEET - 16 + P.idleBob, 0, 11);
        spr(IDLE, PAL, sx, FEET - 16, 11, 16);
      } else spr(P.f, PAL, sx, FEET - 16 + P.dy, 0, 16, !!P.flip);
      if (capOn)
        professorGear(
          P.idleBob != null ? IDLE : P.f,
          sx,
          FEET - 16 + (P.idleBob != null ? P.idleBob : P.dy),
          !!P.flip,
        );
    };
    const drawD = () => {
      if (D) spr(D.f, PALD, D.x - cx - 5, FEET - 16 + (D.dy || 0), 0, 16, D.flip);
    };
    if (P.dy < 0) {
      drawP();
      drawD();
    } else {
      drawD();
      drawP();
    }
    if (streak > 0 && !RM.matches) {
      g.fillStyle = `rgba(255,255,255,${Math.min(0.8, streak).toFixed(2)})`;
      for (let i = 0; i < 3; i++) g.fillRect(Math.round(sx - 4 - i * 3), FEET - 12 + i * 3, 3, 1);
    }
    const B = ballPos(P);
    if (B.y > -6) spr(BALL, PALB, B.x - cx, B.y);
    if (end && endT > 0.6) {
      const gly =
        end === "tengah" || end === "tribun"
          ? "?"
          : end === "terowongan"
            ? "."
            : end === "merah" || end === "tiang"
              ? "!"
              : null;
      if (gly) bubble(sx + 5, FEET - 29 + (Math.floor(t * 2) % 2 && !RM.matches ? -1 : 0), gly);
    }
    if (mv && mv.done && mv.type === "nutmeg" && mv.after < 1.4) bubble(mv.defX - cx - 5, FEET - 29, "?");
    for (const p of parts) {
      g.fillStyle = p.c;
      g.fillRect(Math.round(p.x - cx), Math.round(p.y), 1, p.h);
    }
    for (const p of rain) {
      g.fillStyle = p.c;
      g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }
  }

  /* ---- Topi toga & kacamata The Professor (dipasang lewat scene.setPro) ---- */
  function professorGear(f, x, y, flip) {
    x = Math.round(x);
    y = Math.round(y);
    const px1 = (c, ix, iy) => rect(c, x + (flip ? 10 - ix : ix), y + iy, 1, 1);
    const K = "#1a1410",
      G = "#f2b705",
      L = "#bfe9ff";
    for (let i = 1; i <= 9; i++) px1(K, i, -1); /* papan topi */
    for (let i = f === FRONT || f === BACK ? 3 : 2; i <= 7; i++) px1(K, i, 0); /* badan topi */
    px1(G, 9, 0);
    px1(G, 9, 1); /* rumbai emas */
    if (f === BACK) return;
    if (f === FRONT) {
      [2, 4, 6, 8, 5].forEach((i) => px1(K, i, 3));
      px1(L, 3, 3);
      px1(L, 7, 3);
      return;
    }
    px1(K, 4, 3);
    px1(K, 5, 3);
    px1(L, 6, 3);
    px1(K, 7, 3); /* kacamata, tampak samping */
  }

  /* ---- Pose pemain, bola, dan bek saat skill ---- */
  function moveK() {
    return mv && mv.t >= 0 && !mv.done ? Math.min(1, mv.t) : null;
  }
  function playerPose(t) {
    const k = moveK();
    if (k != null) {
      const run = Math.floor(runT * 9) % 2 ? RUNA : RUNB;
      if (mv.type === "roulette") {
        const dy = -Math.round(Math.sin(k * Math.PI) * 3);
        if (k < 0.15) return { f: run, dy: 0 };
        if (k < 0.35) return { f: BACK, dy };
        if (k < 0.55) return { f: IDLE, dy, flip: true };
        if (k < 0.75) return { f: FRONT, dy };
        return { f: run, dy: 0 };
      }
      if (mv.type === "elastico") {
        if (k < 0.45) return { f: KICK, dy: 0 };
        return { f: run, dy: 0 };
      }
      if (mv.type === "nutmeg") {
        const dy = -Math.round(Math.sin(Math.min(1, k / 0.85) * Math.PI) * 3);
        if (k < 0.2) return { f: KICK, dy: 0 };
        return { f: run, dy };
      }
    }
    const running = Math.abs(tx - px) > 0.5 || (mv && !mv.done);
    if (running) return { f: Math.floor(runT * 9) % 2 ? RUNA : RUNB, dy: 0 };
    if (end && endT >= 0) {
      if ((end === "gol" || end === "tiang" || end === "tribun") && endT < 0.3) return { f: KICK, dy: 0 };
      if (end === "gol" && endT > 0.9) return { f: CHEER, dy: -Math.round(Math.abs(Math.sin(t * 6)) * 4) };
      return { f: IDLE, dy: 0 };
    }
    return { idleBob: Math.floor(t * 2) % 2, dy: 0 };
  }
  function ballPos(P) {
    const k = moveK();
    if (k != null) {
      if (mv.type === "roulette") {
        const dy = P.dy || 0;
        if (k < 0.15) return { x: px + 11, y: FEET - 4 };
        if (k < 0.35) return { x: px + 6, y: FEET - 3 + dy };
        if (k < 0.55) return { x: px - 3, y: FEET - 4 + dy };
        if (k < 0.75) return { x: px + 5, y: FEET - 2 + dy };
        return { x: px + 11, y: FEET - 4 };
      }
      if (mv.type === "elastico") {
        if (k < 0.22) {
          const q = k / 0.22;
          return { x: px + 11 + q * 4, y: FEET - 4 + Math.round(q * 3) };
        }
        if (k < 0.45) {
          const q = (k - 0.22) / 0.23;
          return { x: px + 15 - q * 6, y: FEET - 1 - Math.round(q * 6) };
        }
        return { x: px + 11, y: FEET - 4 - Math.round(Math.abs(Math.sin(runT * 9)) * 2) };
      }
      if (mv.type === "nutmeg") {
        const x0 = mv.start + 11,
          x1 = mv.start + mv.span + 11;
        if (k < 0.15) return { x: x0, y: FEET - 4 };
        if (k < 0.6) return { x: x0 + (x1 - x0) * ((k - 0.15) / 0.45), y: FEET - 4 };
        return { x: Math.max(x1, px + 11), y: FEET - 4 };
      }
    }
    let bx = px + 11,
      by = FEET - 4;
    if (Math.abs(tx - px) > 0.5) by = FEET - 4 - Math.round(Math.abs(Math.sin(runT * 9)) * 2);
    if (end && endT >= 0.25) {
      const e = endT - 0.25,
        x0 = px + 11,
        y0 = FEET - 4,
        shake = end === "gol" && endT > 0.9 && endT < 2.2 ? Math.round(Math.sin(lastT * 40)) : 0;
      if (end === "gol") {
        const q = Math.min(1, e / 0.65);
        bx = x0 + (GX + 10 - x0) * q;
        by = y0 + (62 - y0) * q - Math.sin(q * Math.PI) * 10;
        if (q >= 1) {
          bx += shake;
          by = 62 + Math.min(10, (e - 0.65) * 25);
        }
      } else if (end === "tiang") {
        if (e < 0.5) {
          const q = e / 0.5;
          bx = x0 + (GX - x0) * q;
          by = y0 + (48 - y0) * q - Math.sin(q * Math.PI) * 8;
        } else {
          const q = Math.min(1, (e - 0.5) / 0.7);
          bx = GX - (GX - x0 - 22) * q;
          by = 48 + (y0 - 48) * q - Math.sin(q * Math.PI) * 12;
        }
      } else if (end === "tribun") {
        const q = Math.min(1, e);
        bx = x0 + 110 * q;
        by = y0 - 90 * q - Math.sin(q * Math.PI) * 10;
      }
    }
    return { x: bx, y: by };
  }
  function defPose() {
    if (!mv || mv.done) return null;
    const k = mv.t < 0 ? 0 : Math.min(1, mv.t),
      x = mv.defX;
    if (mv.type === "roulette") {
      if (k < 0.25) return { f: IDLE, x, flip: true };
      if (k < 0.7) return { f: WIDE, x: x - 2, flip: true };
      return { f: SIT, x, flip: true };
    }
    if (mv.type === "elastico") {
      if (k < 0.22) return { f: IDLE, x, flip: true };
      if (k < 0.45) return { f: IDLE, x: x + 1, dy: 1, flip: true };
      return { f: SIT, x: x + 2, flip: true };
    }
    if (k < 0.15) return { f: IDLE, x, flip: true };
    if (k < 0.7) return { f: WIDE, x, flip: true };
    return { f: IDLE, x, flip: false };
  }

  function burst(x, y, n, r, pal) {
    const cols = pal || ["#ffd23f", "#ff4a6e", "#7cf0ff", "#ffffff", "#9dff6a", "#c08bff"],
      c = cols[Math.floor(r() * cols.length)];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        v = 12 + r() * 12;
      fw.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        c: i % 3 ? c : "#ffffff",
        life: 0.9,
        max: 0.9,
      });
    }
  }

  function update(dt, t) {
    /* Gerak maju, dengan skill di tengah lari */
    if (RM.matches) {
      px = tx;
      if (mv && !mv.done) {
        mv.done = true;
        mv.after = 9;
        beaten.push({ x: mv.defX, type: mv.type === "nutmeg" ? "turn" : "sit" });
      }
    } else if (mv && !mv.done) {
      if (mv.t < 0) {
        px = Math.min(mv.start, px + 56 * dt);
        runT += dt;
        if (px >= mv.start - 0.01) {
          mv.t = 0;
          if (cbs.onMove) cbs.onMove(MOVE_NAME[mv.type]);
        }
      } else {
        mv.t += dt / MOVE_DUR[mv.type];
        const k = Math.min(1, mv.t);
        runT += dt;
        const e =
          mv.type === "elastico"
            ? k < 0.45
              ? (k / 0.45) * 0.12
              : 0.12 + 0.88 * ((k - 0.45) / 0.55)
            : mv.type === "nutmeg"
              ? k * k * (3 - 2 * k)
              : 0.5 - 0.5 * Math.cos(Math.PI * k);
        px = mv.start + mv.span * e;
        streak = mv.type === "elastico" && k > 0.45 ? 1 - (k - 0.45) / 0.55 : 0;
        if (k >= 1) {
          mv.done = true;
          mv.after = 0;
          streak = 0;
          beaten.push({ x: mv.defX, type: mv.type === "nutmeg" ? "turn" : "sit" });
          if (beaten.length > 8) beaten.shift();
        }
      }
    } else if (px < tx) {
      px = Math.min(tx, px + 56 * dt);
      runT += dt;
    } else if (px > tx) px = tx;
    if (mv && mv.done) mv.after = (mv.after || 0) + dt;
    const arrived = Math.abs(tx - px) <= 0.5 && (!mv || mv.done);
    if (arrived && !arrivedFired) {
      arrivedFired = true;
      if (pendTier != null) {
        const up = pendTier > tier;
        tier = pendTier;
        pendTier = null;
        if (up && !RM.matches) {
          const r = rng(Math.floor(t * 1000));
          for (let i = 0; i < 3; i++) burst(20 + r() * (VW - 40), 5 + r() * 9, 16, r);
        }
      }
      if (cbs.onArrive) cbs.onArrive(tier);
    }
    if (end && arrived) {
      if (endT < 0) endT = 0;
      else endT += dt;
      if (RM.matches) endT = Math.max(endT, 3);
    }
    /* ⇄ KONEKTOR: kabari permainan.js (untuk suara.js) saat menendang dan saat bola kena */
    if (end && endT >= 0 && onEnd) {
      if (endEv < 1 && endT >= 0.2) {
        endEv = 1;
        if (end === "gol" || end === "tiang" || end === "tribun") onEnd("tendang");
      }
      if (endEv < 2 && endT >= HIT_AT[end]) {
        endEv = 2;
        onEnd("kena");
      }
    }
    if (end === "gol" && endT > 0.9 && !fired) {
      fired = true;
      if (party) {
        tier = 5;
        pendTier = null;
        partyT = 0;
      }
      if (onGoal) onGoal();
      const r = rng(3),
        cols = ["#ffc933", "#d8342a", "#ffffff", "#2f5fc4", "#2e9b47"];
      for (let i = 0; i < 70; i++)
        parts.push({
          x: GX - 30 + r() * 60,
          y: 10 + r() * 16,
          vx: (r() - 0.5) * 40,
          vy: r() * -20,
          c: cols[i % 5],
          h: 1 + (i % 2),
          life: 2.5 + r(),
        });
    }
    /* Partikel suasana */
    if (!RM.matches) {
      const off = cam * 0.6;
      for (let i = 0; i < FLAREN[tier]; i++) {
        const f = FLARES[i];
        if (f.x - off < -20 || f.x - off > VW + 20) continue;
        if (Math.random() < dt * (6 + tier * 2))
          smoke.push({
            x: f.x + Math.random() * 2,
            y: f.y - 1,
            vx: 2 + Math.random() * 3,
            vy: -5 - Math.random() * 4,
            life: 2.2,
            max: 2.2,
            red: Math.random() < 0.35,
          });
      }
      const barrage = partyT >= 0 && partyT < 6;
      if (tier >= 4 && t > nextFw) {
        const r = Math.random;
        if (barrage) {
          for (let i = 0; i < 2; i++)
            burst(8 + r() * (VW - 16), 3 + r() * 12, 26, r, r() < 0.6 ? GOLDS : null);
          nextFw = t + 0.12 + r() * 0.18;
        } else {
          burst(
            10 + r() * (VW - 20),
            4 + r() * 10,
            tier >= 5 ? 20 : 14,
            r,
            partyT >= 0 && r() < 0.5 ? GOLDS : null,
          );
          nextFw = t + (tier >= 5 ? 0.45 + r() * 0.4 : 1.6 + r() * 0.8);
        }
      }
      if (tier >= 5) {
        const rate = partyT >= 0 ? 20 : 7,
          pal = partyT >= 0 ? GOLDS : ["#ffd23f", "#ff4a6e", "#ffffff", "#7cf0ff"];
        for (let i = 0; i < 3; i++)
          if (Math.random() < dt * rate)
            rain.push({
              x: Math.random() * VW,
              y: 20,
              vx: (Math.random() - 0.5) * 6,
              vy: 7 + Math.random() * 7,
              c: pal[Math.floor(Math.random() * pal.length)],
            });
      }
    }
    if (partyT >= 0) partyT += dt;
    for (const p of parts) {
      p.vy += 40 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    for (const p of smoke) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    for (const p of fw) {
      p.vy += 14 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    for (const p of rain) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    parts = parts.filter((p) => p.life > 0 && p.y < 82);
    smoke = smoke.filter((p) => p.life > 0).slice(-220);
    fw = fw.filter((p) => p.life > 0).slice(-300);
    rain = rain.filter((p) => p.y < 56).slice(-120);
    /* Kamera */
    let target = px - VW * 0.38;
    if (end && (end === "gol" || end === "tiang")) target = Math.max(target, GX + 26 - VW);
    if (end === "merah") target = Math.max(target, px + 40 - VW);
    if (end === "terowongan") target = 0;
    target = Math.max(0, Math.min(WORLD - VW, target));
    if (!camSet || RM.matches) {
      cam = target;
      camSet = true;
    } else cam += (target - cam) * Math.min(1, dt * 4);
  }

  function loop(ts) {
    const t = ts / 1000,
      dt = lastT ? Math.min(0.05, t - lastT) : 0;
    lastT = t;
    update(dt, t);
    const busy =
      Math.abs(tx - px) > 0.5 ||
      (mv && !mv.done) ||
      parts.length ||
      fw.length ||
      (end && endT < 3) ||
      partyT >= 0;
    const idleGap = RM.matches ? 0.5 : tier >= 3 ? 0.05 : tier >= 1 ? 0.1 : 0.12;
    if (busy || t - lastDraw > idleGap) {
      draw(t);
      lastDraw = t;
    }
    requestAnimationFrame(loop);
  }
  resize();
  requestAnimationFrame(loop);

  const END = (s) =>
    s >= 500
      ? "gol"
      : s >= 400
        ? "tiang"
        : s >= 300
          ? "tribun"
          : s >= 200
            ? "tengah"
            : s >= 100
              ? "merah"
              : "terowongan";
  /* ⇄ KONEKTOR: API `scene` di bawah ini dipanggil oleh permainan.js */
  return {
    place(s) {
      px = tx = xOf(s);
      end = null;
      endT = -1;
      parts = [];
      fired = false;
      camSet = false;
      mv = null;
      beaten = [];
      tier = tierOf(s);
      pendTier = null;
      arrivedFired = true;
      cbs = {};
      onEnd = null;
      party = false;
      partyT = -1;
      capOn = false;
    },
    /* Pasang/lepas topi toga Professor. fx=true: munculkan kilau emas di kepala */
    setPro(on, fx) {
      capOn = !!on;
      if (on && fx && !RM.matches) {
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          parts.push({
            x: px + 5 + Math.cos(a) * 3,
            y: FEET - 18 + Math.sin(a) * 3,
            vx: Math.cos(a) * 28,
            vy: Math.sin(a) * 28 - 18,
            c: i % 2 ? "#ffd23f" : "#ffffff",
            h: 1,
            life: 0.9,
          });
        }
      }
    },
    runTo(s, opt = {}) {
      const nx = Math.max(px, xOf(s));
      if (mv && !mv.done) {
        mv.done = true;
        beaten.push({ x: mv.defX, type: "sit" });
      }
      mv = null;
      const D = nx - px;
      if (opt.move && D > 4 && !RM.matches) {
        const span = Math.max(10, Math.min(26, D * 0.8)),
          start = px + (D - span) / 2;
        mv = { type: opt.move, start, span, defX: start + span / 2 + 4, t: -1, done: false };
      }
      tx = nx;
      cbs = opt;
      arrivedFired = false;
      pendTier = tierOf(s);
    },
    finish(s, cb, saatAkhir) {
      tx = Math.max(px, xOf(s));
      end = END(s);
      endT = -1;
      fired = false;
      parts = [];
      onGoal = cb || null;
      onEnd = saatAkhir || null;
      endEv = 0;
      party = s >= 500;
      partyT = -1;
      if (pendTier == null) tier = tierOf(s);
    },
    tierOf,
    END,
  };
})();
