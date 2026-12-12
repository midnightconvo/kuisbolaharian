/* =====================================================================
   js/suara.js — efek suara 8-bit (urutan muat: 4)
   ---------------------------------------------------------------------
   Isi    : semua suara dibuat langsung oleh kode lewat Web Audio API,
            tanpa file rekaman: tendangan, sorakan jawaban benar, dribble
            (skill), detik terakhir, naik tingkat suasana, akhir lari,
            fanfare The Professor, dan klik tombol. Juga tombol 🔊/🔇 di
            header. Pilihan nyala/mati disimpan di HP (localStorage
            "kbh-suara"); bawaannya menyala.
            Aturan browser: suara baru boleh berbunyi setelah pemain
            mengetuk layar sekali. Sebelum itu, panggilan diabaikan tanpa
            error. Saat halaman disembunyikan (pindah tab/aplikasi), sunyi.

   KONEKTOR — elemen di index.html yang dipakai:
     #sndBtn (tombol suara di header)

   KONEKTOR — memakai dari file lain: tidak ada (berdiri sendiri)

   KONEKTOR — dipakai oleh file lain (lewat objek `suara`):
     • permainan.js → suara.main("tendang")           tombol Tendang / ketuk pilihan ganda
                      suara.main("benar", poin)       sorakan saat jawaban dapat poin
                      suara.main("salah")             meleset, dilewati, waktu habis
                      suara.main("dribble", nama)     saat tulisan ROULETTE!/ELASTICO!/NUTMEG! muncul
                      suara.main("detik", sisa)       5 detik terakhir
                      suara.main("naik", tingkat)     suasana stadion naik (1–5)
                      suara.main("akhir", jenis, tahap)  akhir lari; tahap "tendang"/"kena"
                      suara.main("professor")         layar perayaan The Professor
     • klik tombol biasa (.pbtn .ib .lbtn .ghost) dipasang otomatis di file ini
   ===================================================================== */

const suara = (() => {
  const KEY = "kbh-suara";
  let on = true;
  try {
    on = localStorage.getItem(KEY) !== "0";
  } catch (e) {}
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null,
    out = null,
    nb = null;

  /* Nada (Hz) yang dipakai */
  const N = {
    E4: 329.63,
    F4: 349.23,
    Fs4: 369.99,
    G4: 392,
    A4: 440,
    B4: 493.88,
    C5: 523.25,
    D5: 587.33,
    E5: 659.25,
    G5: 783.99,
    A5: 880,
    B5: 987.77,
    C6: 1046.5,
    D6: 1174.66,
    E6: 1318.51,
    G6: 1567.98,
  };

  /* Mesin suara dibuat pada ketukan pertama (syarat browser, terutama iPhone) */
  function siapkan() {
    if (ctx || !AC) return;
    try {
      ctx = new AC();
      out = ctx.createGain();
      out.gain.value = 0.55;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.ratio.value = 6;
      out.connect(comp);
      comp.connect(ctx.destination);
      /* Desis 8-bit: derau acak yang ditahan per 4 sampel supaya terdengar "kasar" */
      nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = nb.getChannelData(0);
      let v = 0;
      for (let i = 0; i < d.length; i++) {
        if (i % 4 === 0) v = Math.random() * 2 - 1;
        d[i] = v;
      }
      const s = ctx.createBufferSource();
      s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      s.connect(ctx.destination);
      s.start(0);
    } catch (e) {
      ctx = null;
    }
  }
  function buka() {
    siapkan();
    if (ctx && ctx.state === "suspended")
      try {
        const p = ctx.resume();
        if (p && p.catch) p.catch(() => {});
      } catch (e) {}
  }
  ["pointerdown", "touchend", "keydown"].forEach((ev) =>
    window.addEventListener(ev, buka, { capture: true, passive: true }),
  );

  /* ---- Bahan dasar ---- */
  const T0 = (t) => ctx.currentTime + 0.01 + t;

  /* Getaran nada (vibrato/trill): LFO ke frekuensi */
  function getar(param, T, d, hz, dalam, bentuk) {
    const l = ctx.createOscillator(),
      lg = ctx.createGain();
    l.type = bentuk || "sine";
    l.frequency.value = hz;
    lg.gain.value = dalam;
    l.connect(lg);
    lg.connect(param);
    l.start(T);
    l.stop(T + d + 0.03);
  }

  /* Satu nada 8-bit. o.w bentuk gelombang, o.ke luncuran nada, o.v volume,
     o.tahan bagian nada yang ditahan sebelum meredup (0 = langsung meredup) */
  function nada(f, t, d, o = {}) {
    const T = T0(t),
      os = ctx.createOscillator(),
      g = ctx.createGain(),
      v = o.v == null ? 0.4 : o.v,
      th = o.tahan == null ? 0.7 : o.tahan;
    os.type = o.w || "square";
    os.frequency.setValueAtTime(f, T);
    if (o.ke) os.frequency.exponentialRampToValueAtTime(o.ke, T + d);
    if (o.getar) getar(os.frequency, T, d, o.getar[0], o.getar[1], o.getar[2]);
    g.gain.setValueAtTime(0.0001, T);
    g.gain.linearRampToValueAtTime(v, T + 0.004);
    if (th > 0) g.gain.setValueAtTime(v, T + Math.max(0.005, d * th));
    g.gain.exponentialRampToValueAtTime(0.0001, T + d);
    os.connect(g);
    g.connect(out);
    os.start(T);
    os.stop(T + d + 0.03);
  }

  /* Desis tersaring: bahan sorakan, "wus", jaring gawang. o.f/o.ke frekuensi
     saringan, o.a waktu naik, o.goyang denyut (Hz) supaya mirip banyak suara */
  function desis(t, d, o = {}) {
    const T = T0(t),
      s = ctx.createBufferSource(),
      fl = ctx.createBiquadFilter(),
      g = ctx.createGain(),
      v = o.v == null ? 0.4 : o.v,
      a = o.a == null ? 0.01 : o.a,
      th = o.tahan == null ? 0.3 : o.tahan;
    s.buffer = nb;
    s.loop = true;
    fl.type = o.jenis || "bandpass";
    fl.frequency.setValueAtTime(o.f || 1000, T);
    if (o.ke) fl.frequency.exponentialRampToValueAtTime(o.ke, T + d);
    fl.Q.value = o.q == null ? 0.8 : o.q;
    g.gain.setValueAtTime(0.0001, T);
    g.gain.linearRampToValueAtTime(v, T + a);
    g.gain.setValueAtTime(v, T + Math.max(a + 0.001, d * th));
    g.gain.exponentialRampToValueAtTime(0.0001, T + d);
    s.connect(fl);
    if (o.goyang) {
      const w = ctx.createGain();
      w.gain.value = 0.6;
      getar(w.gain, T, d, o.goyang, 0.4, "triangle");
      fl.connect(w);
      w.connect(g);
    } else fl.connect(g);
    g.connect(out);
    s.start(T, Math.random() * 0.5);
    s.stop(T + d + 0.03);
  }

  /* Deretan nada berurutan */
  function urut(fs, t, langkah, o = {}) {
    fs.forEach((f, i) => {
      const akhir = i === fs.length - 1;
      nada(f, t + i * langkah, akhir && o.akhir ? o.akhir : langkah * 1.1, o);
    });
  }

  /* Sorakan penonton 8-bit */
  function sorak(t, d, v) {
    desis(t, d, { f: 950, q: 0.9, v, a: 0.14, tahan: 0.45, goyang: 7 });
    desis(t + 0.04, d * 0.9, { f: 2300, q: 1.3, v: v * 0.5, a: 0.16, tahan: 0.4, goyang: 11 });
  }
  /* Penonton kecewa ("huuu") */
  function huu(t, d, v) {
    desis(t, d, { f: 650, ke: 320, q: 1.1, v, a: 0.12, tahan: 0.35, goyang: 5 });
  }
  /* Peluit wasit 8-bit (trill) */
  function peluit(t, d) {
    nada(2350, t, d, { v: 0.16, tahan: 0.85, getar: [32, 140, "square"] });
  }
  /* Tendangan: "pok" nada menengah (terdengar di speaker HP) + klik benturan + dentum rendah */
  function tendangan(v) {
    v = v || 0.95;
    nada(420, 0, 0.09, { ke: 140, v, tahan: 0 });
    desis(0, 0.06, { f: 1800, q: 1, v: v * 1.1, a: 0.002, tahan: 0 });
    nada(150, 0, 0.14, { w: "triangle", ke: 50, v: v * 0.8, tahan: 0 });
  }

  /* ---- Daftar suara per momen ---- */
  const S = {
    klik() {
      nada(1320, 0, 0.035, { v: 0.4, tahan: 0 });
    },
    tendang() {
      tendangan();
    },
    benar(p) {
      const besar = p >= 100,
        sedang = p >= 60;
      if (besar) urut([N.C5, N.E5, N.G5, N.C6], 0.09, 0.075, { v: 0.26, akhir: 0.3 });
      else if (sedang) urut([N.E5, N.G5, N.C6], 0.09, 0.08, { v: 0.24, akhir: 0.22 });
      else urut([N.G5, N.C6], 0.09, 0.09, { v: 0.22, akhir: 0.18 });
      sorak(0.12, besar ? 1.7 : sedang ? 1.25 : 0.85, besar ? 0.6 : sedang ? 0.46 : 0.32);
    },
    salah() {
      nada(N.E4, 0.05, 0.15, { v: 0.24 });
      nada(N.B4 / 2, 0.21, 0.15, { v: 0.24 });
      nada(165, 0.37, 0.45, { ke: 150, v: 0.26, tahan: 0.5, getar: [9, 5] });
      huu(0.15, 0.75, 0.22);
    },
    dribble(nama) {
      const n = String(nama || "").toUpperCase();
      if (n.includes("ELASTICO")) {
        desis(0, 0.13, { f: 700, ke: 3600, q: 2.5, v: 0.75, a: 0.02, tahan: 0.2 });
        desis(0.13, 0.15, { f: 3600, ke: 600, q: 2.5, v: 0.75, a: 0.02, tahan: 0.2 });
        urut([N.B5, N.E6], 0.28, 0.07, { v: 0.3, akhir: 0.16 });
      } else if (n.includes("NUTMEG")) {
        desis(0, 0.2, { f: 350, ke: 1800, q: 2, v: 0.75, a: 0.03, tahan: 0.2 });
        nada(900, 0.18, 0.06, { ke: 1900, v: 0.32, tahan: 0 });
        urut([N.C6, N.E6], 0.26, 0.07, { v: 0.3, akhir: 0.16 });
      } else {
        desis(0, 0.26, { f: 500, ke: 4000, q: 2.5, v: 0.8, a: 0.03, tahan: 0.2 });
        urut([N.G5, N.B5, N.D6, N.G6], 0.2, 0.05, { v: 0.3, akhir: 0.18 });
      }
    },
    detik(s) {
      if (s <= 1) nada(N.G6, 0, 0.08, { v: 0.7, tahan: 0 });
      else nada(s % 2 ? 1320 : 990, 0, 0.045, { v: 0.6, tahan: 0 });
    },
    naik(t) {
      t = Math.max(1, Math.min(5, t | 0));
      const k = Math.pow(2, (2 * (t - 1)) / 12);
      sorak(0, 0.9 + 0.3 * t, 0.26 + 0.07 * t);
      if (t >= 5)
        urut(
          [N.G4, N.G4, N.G4, N.C5].map((f) => f * k),
          0.05,
          0.1,
          { v: 0.24, akhir: 0.4 },
        );
      else urut([N.G4 * k, N.C5 * k], 0.05, 0.11, { v: 0.22, akhir: 0.3 });
    },
    akhir(e, tahap) {
      if (tahap === "tendang") {
        tendangan(1.05);
        return;
      }
      if (e === "gol") {
        desis(0, 0.35, { jenis: "highpass", f: 2600, v: 0.35, a: 0.005, tahan: 0.1 });
        urut([N.C5, N.E5, N.G5, N.C6], 0.08, 0.1, { v: 0.26, akhir: 0.55 });
        sorak(0.05, 2.6, 0.7);
      } else if (e === "tiang") {
        nada(N.C6, 0, 0.5, { v: 0.45, tahan: 0 });
        nada(1397, 0, 0.45, { w: "triangle", v: 0.5, tahan: 0 });
        nada(N.C5, 0, 0.3, { w: "triangle", v: 0.45, tahan: 0 });
        huu(0.15, 1.1, 0.34);
      } else if (e === "tribun") {
        nada(500, 0, 0.75, { w: "triangle", ke: 1900, v: 0.34, tahan: 0.75 });
        huu(0.45, 1.0, 0.3);
      } else if (e === "merah") {
        peluit(0, 0.12);
        peluit(0.18, 0.12);
        peluit(0.36, 0.6);
        huu(0.5, 1.0, 0.3);
      } else {
        urut([N.G4, N.Fs4, N.F4], 0, 0.24, { v: 0.24 });
        nada(N.E4, 0.72, 0.8, { v: 0.26, tahan: 0.6, getar: [6, 8] });
      }
    },
    professor() {
      const seq = [
        [N.C5, 0, 0.1],
        [N.E5, 0.1, 0.1],
        [N.G5, 0.2, 0.1],
        [N.C6, 0.3, 0.28],
        [N.G5, 0.6, 0.1],
        [N.C6, 0.7, 0.65],
      ];
      seq.forEach(([f, t, d]) => {
        nada(f, t, d, { v: 0.26, tahan: 0.8 });
        nada(f / 1.26, t, d, { v: 0.13, tahan: 0.8 });
      });
      urut([N.C6, N.E6, N.G6], 1.4, 0.05, { v: 0.14, akhir: 0.2 });
      sorak(0.3, 2.4, 0.55);
    },
  };

  /* ⇄ KONEKTOR: satu-satunya pintu yang dipanggil permainan.js */
  function main(nama, ...args) {
    if (!on || !ctx || !S[nama] || document.hidden) return;
    if (ctx.state === "suspended") buka();
    if (ctx.state === "closed") return;
    try {
      S[nama](...args);
    } catch (e) {}
  }

  /* ---- Tombol 🔊/🔇 di header (⇄ KONEKTOR: #sndBtn di index.html) ---- */
  const SPK = "M0 3h2v3H0zM2 2h1v5H2zM3 1h1v7H3zM4 0h1v9H4z";
  const ikon = (d) =>
    `<svg width="22" height="18" viewBox="0 0 11 9" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${SPK}${d}"/></svg>`;
  const IKON_ON = ikon("M6 3h1v3H6zM8 1h1v1H8zM9 2h1v5H9zM8 7h1v1H8z");
  const IKON_OFF = ikon(
    "M6 2h1v1H6zM10 2h1v1h-1zM7 3h1v1H7zM9 3h1v1H9zM8 4h1v1H8zM7 5h1v1H7zM9 5h1v1H9zM6 6h1v1H6zM10 6h1v1h-1z",
  );
  const btn = document.getElementById("sndBtn");
  function gambar() {
    if (!btn) return;
    btn.innerHTML = on ? IKON_ON : IKON_OFF;
    btn.setAttribute(
      "aria-label",
      on ? "Suara menyala. Ketuk untuk mematikan" : "Suara mati. Ketuk untuk menyalakan",
    );
    btn.classList.toggle("off", !on);
  }
  if (btn) {
    if (!AC) btn.hidden = true;
    else {
      gambar();
      btn.addEventListener("click", () => {
        on = !on;
        try {
          localStorage.setItem(KEY, on ? "1" : "0");
        } catch (e) {}
        gambar();
        if (on) {
          buka();
          main("klik");
        }
      });
    }
  }

  /* Klik untuk tombol biasa. Tombol kirim (Tendang) dan pilihan ganda
     punya suara tendangan sendiri dari permainan.js. */
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest(".pbtn, .ib, .lbtn, .ghost");
    if (!b || b === btn || b.type === "submit" || b.disabled) return;
    main("klik");
  });

  return { main, nyala: () => on };
})();
