# Kuis Bola Harian

Kuis sepak bola harian bergaya game piksel, dibuat untuk layar HP dalam posisi potret.

- Pemain masuk dengan username sendiri atau sebagai tamu (nama legenda + angka acak, misalnya `adriano2015`), lalu memilih posisi favorit: CF, AM, CM, DM, WG, WB, CB, atau GK.
- Setiap hari ada 6 soal yang sama untuk semua pemain: **2 tebak tepat, 2 statistik, dan 2 pilihan ganda**. Soal berganti pukul 00.00 WIB.
- **Tebak tepat** (25 detik): jawaban benar bernilai 100 poin, salah 0.
- **Tebak statistik** (25 detik): pemain menyebut satu nama dari lima besar. Peringkat 1 = 100, 2 = 80, 3 = 60, 4 = 40, 5 = 20.
- **Pilihan ganda** (15 detik): pemain mengetuk satu dari empat pilihan. Benar 100 poin, salah 0.
- Poin menjadi jarak lari si Nomor 10. Jawaban 100 poin dibayar dengan **Roulette**, 60–80 poin dengan **Elastico**, dan 20–40 poin dengan **Nutmeg** melewati bek lawan.
- Suasana stadion makin meriah setiap skor melewati 101, 201, 301, 401, dan 501: dari tribun sepi, bendera dan spanduk, flare, tifo, sampai kembang api dan konfeti.
- Tempat si Nomor 10 berhenti menentukan akhir lari dan gelar harian pemain. Begitu skor menembus 500 (**The Professor**), muncul layar perayaan trofi dan si Nomor 10 memakai topi toga serta kacamata profesor. Saat bola masuk gawang, stadion berpesta: kembang api beruntun, konfeti emas, ombak penonton, dan kilatan kamera.
- **Efek suara 8-bit**, dibuat langsung oleh kode tanpa file rekaman: tendangan saat menekan **Tendang** atau mengetuk pilihan ganda, sorakan penonton saat jawaban dapat poin (makin besar poinnya makin ramai), bunyi dribble saat tulisan ROULETTE!/ELASTICO!/NUTMEG! muncul, detak 5 detik terakhir, sorakan saat suasana stadion naik, fanfare The Professor, dan suara akhir lari (gol, kena tiang, ke tribun, kartu merah). Suara menyala dari awal; tombol speaker di header mematikan atau menyalakannya, dan pilihannya diingat.

| Skor | Gelar | Akhir lari |
|---|---|---|
| 500–600 | The Professor | Gol |
| 400–499 | The Manager | Bola kena tiang |
| 300–399 | The Regular Fans | Bola melambung ke tribun |
| 200–299 | Not Enough Shoot | Tertahan di lingkaran tengah |
| 100–199 | Throw Out Player | Kartu merah |
| 0–99 | Know Nothing | Belum keluar terowongan |

## Menayangkan lewat GitHub Pages

1. Buka **Settings → Pages** di repo ini.
2. Di bagian **Build and deployment**, pilih **Source: Deploy from a branch**.
3. Pilih branch **main**, folder **/ (root)**, lalu klik **Save**.
4. Tunggu 1–2 menit. Kuis bisa dibuka di **https://midnightconvo.github.io/kuisbolaharian/**

## Soal: jadwal harian dan bank soal

Soal disimpan di dua file:

| File | Isi | Kapan dipakai |
|---|---|---|
| `soal.json` | **Jadwal harian**: soal yang punya tanggal tayang (`tgl`) | Pada tanggal yang tertulis |
| `bank-soal.json` | **Bank soal**: cadangan tanpa tanggal, dikelompokkan per tipe | Hari yang jadwalnya kosong atau kurang dari 6 soal |

Untuk mengubah file, buka di GitHub, klik ikon pensil, edit, lalu klik **Commit changes**. Halaman memakai isi terbaru setelah dimuat ulang.

### Jadwal harian (`soal.json`)

Setiap soal menuliskan tipenya di kolom `t`: `"e"` tebak tepat, `"s"` statistik, `"m"` pilihan ganda.

```json
{
  "soal": [
    { "id": "q101", "t": "e", "q": "Siapa pemain bernomor punggung 7 di Real Madrid pada musim 2017/2018?", "a": "Cristiano Ronaldo", "al": ["ronaldo", "cr7"], "tgl": "2026-12-25" },
    { "id": "q102", "t": "m", "q": "Di negara mana Piala Dunia 2014 digelar?", "a": "Brasil", "o": ["Afrika Selatan", "Rusia", "Jerman"], "tgl": "2026-12-25" },
    {
      "id": "q103", "t": "s", "q": "Siapa pencetak gol terbanyak sepanjang masa Real Madrid?", "u": "gol", "tgl": "2026-12-25",
      "l": [
        { "n": "Cristiano Ronaldo", "al": ["cr7"], "v": 450 },
        { "n": "Karim Benzema", "v": 354 },
        { "n": "Raúl", "v": 323 },
        { "n": "Alfredo Di Stéfano", "v": 308 },
        { "n": "Santillana", "v": 290 }
      ]
    }
  ]
}
```

- Kalau ada 6 soal atau lebih untuk satu tanggal, 6 soal pertama dipakai apa adanya sesuai urutan di file, berapa pun campuran tipenya.
- Kalau kurang dari 6, sisanya diambil dari bank soal supaya komposisinya mendekati 2 tebak tepat, 2 statistik, dan 2 pilihan ganda.

### Bank soal (`bank-soal.json`)

Isinya sama dengan format jadwal, tapi tanpa `t` dan `tgl`, karena tipenya ditentukan oleh kelompoknya:

```json
{
  "tepat": [ { "id": "t001", "q": "...", "a": "...", "al": ["..."] } ],
  "statistik": [ { "id": "s001", "q": "...", "u": "gol", "l": [ { "n": "...", "v": 0 } ] } ],
  "pilihan_ganda": [ { "id": "m001", "q": "...", "a": "jawaban benar", "o": ["pengecoh 1", "pengecoh 2", "pengecoh 3"] } ]
}
```

Hari tanpa jadwal mengambil 2 soal acak dari setiap kelompok, dan hasil acakannya sama untuk semua pemain. Soal yang sama bisa muncul lagi di hari lain, jadi makin banyak isi bank, makin jarang soal berulang. Saat ini bank berisi 30 tebak tepat, 9 statistik, dan 22 pilihan ganda.

### Arti setiap kolom

| Kolom | Isi |
|---|---|
| `id` | Kode unik soal, misalnya `q101` atau `t031`. Sebaiknya diisi supaya pengacakan tidak bergeser saat teks soal diperbaiki. |
| `t` | Khusus `soal.json`: tipe soal, yaitu `"e"`, `"s"`, atau `"m"`. |
| `q` | Teks pertanyaan. |
| `a` | Tebak tepat dan pilihan ganda: jawaban benar. |
| `al` | Opsional, tebak tepat dan statistik: jawaban lain yang juga diterima. Huruf besar, tanda aksen, dan nama belakang (minimal 4 huruf) sudah otomatis diterima. |
| `o` | Khusus pilihan ganda: 3 pengecoh. Urutan keempat pilihan diacak otomatis, tapi sama untuk semua pemain pada hari yang sama. |
| `u` | Khusus statistik: satuan angka, misalnya `"gol"`, `"laga"`, atau `"gelar"`. |
| `l` | Khusus statistik: tepat 5 baris, urut dari peringkat 1. Setiap baris berisi `n` (nama), `al` (opsional), dan `v` (angka, opsional). Nama depan atau nama belakang saja (minimal 3 huruf) otomatis diterima. Nilai `v` yang sama dihitung sebagai peringkat yang sama dan mendapat poin yang sama. |
| `tgl` | Khusus `soal.json`: tanggal tayang `"YYYY-MM-DD"`. |

Hal yang perlu diperhatikan:

- Pemain yang sudah mulai bermain hari itu tetap memakai soal saat mereka mulai. Perubahan file hanya berlaku untuk pemain yang belum mulai.
- Satu koma atau tanda kutip yang salah membuat seluruh file tidak terbaca. Kalau `bank-soal.json` rusak, halaman memakai soal contoh cadangan yang tertanam di kode (tanpa pilihan ganda). Cek format dengan validator JSON sebelum commit.

## Klasemen mingguan (Supabase)

- Skor setiap pemain dikirim ke database Supabase saat kuis selesai. Kalau koneksi gagal, skor disimpan dulu di HP dan dikirim otomatis saat koneksi pulih.
- Klasemen menjumlahkan skor Sabtu–Jumat (WIB) dan mulai dari nol lagi setiap Sabtu 00.00 WIB. Tombol **Klasemen minggu ini** di layar hasil menampilkan top 5 dan peringkat pemain sendiri.
- Kalau skor total sama, yang di atas adalah pemain dengan skor harian tertinggi, lalu yang lebih dulu mencapai totalnya.
- Skema database ada di `supabase/setup.sql`. Jalankan sekali di Supabase SQL Editor.
- Akun tersimpan di browser HP masing-masing. Kalau data browser dihapus atau berganti HP, akun lama tidak bisa dipakai lagi.

## Catatan

- Statistik pribadi (riwayat dan sebaran gelar) tetap tersimpan di browser masing-masing pemain.
- Versi GitHub tidak punya panel admin. Soal dikelola lewat `soal.json` dan `bank-soal.json`.

## Struktur kode

```
kuisbolaharian/
├── index.html            ← kerangka halaman (HTML) + urutan memuat css & js
├── css/
│   ├── dasar.css         ← warna, font, tata letak, header, lapangan, tombol, dialog
│   ├── permainan.css     ← layar soal, pilihan ganda, umpan balik, hasil, perayaan Professor
│   └── akun.css          ← login, chip profil, klasemen
├── js/                   ← dimuat berurutan 1 → 7
│   ├── cadangan.js       ← 1. soal cadangan (dipakai kalau bank-soal.json gagal dimuat)
│   ├── aturan.js         ← 2. poin, gelar, waktu WIB, pencocokan jawaban, pemilihan 6 soal harian
│   ├── lapangan.js       ← 3. animasi piksel: pemain, skill, suasana stadion, pesta & topi Professor
│   ├── suara.js          ← 4. efek suara 8-bit (Web Audio) + tombol speaker di header
│   ├── permainan.js      ← 5. alur layar: awal → soal → umpan balik → hasil, timer, dialog
│   ├── online.js         ← 6. koneksi Supabase: login, kirim skor, klasemen
│   └── mulai.js          ← 7. memuat soal.json & bank-soal.json lalu menyalakan semuanya
├── soal.json             ← jadwal harian
├── bank-soal.json        ← bank soal
└── supabase/setup.sql    ← backend: tabel, aturan akses, fungsi klasemen
```

**Cara membaca konektor antarfile**

- Setiap file diawali kotak keterangan berisi **isi** file, **KONEKTOR — memakai dari file lain**, dan **KONEKTOR — dipakai oleh file lain**.
- Di dalam kode, titik sambungan penting ditandai komentar `/* ⇄ KONEKTOR: ... */`, misalnya fungsi yang dipanggil dari file lain.
- Di `index.html`, setiap elemen ber-`id` diberi keterangan file js mana yang memakainya. Jangan ganti `id` tanpa mengganti juga di file js tersebut.
- Semua nama tingkat atas di `js/` bersifat global, jadi urutan `<script>` di `index.html` penting: file di bawah memakai nama yang dibuat file di atasnya.

**Alur singkat saat halaman dibuka**

1. `mulai.js` memanggil `init()` di `permainan.js`, yang menaruh si Nomor 10 lewat `scene.place()` di `lapangan.js`.
2. `mulai.js` memuat `soal.json` dan `bank-soal.json`, mengisi `bank` di `aturan.js`, lalu memanggil `setReady()`.
3. `onlineInit()` di `online.js` memeriksa akun Supabase. Kalau pemain belum masuk, `permainan.js` menampilkan kotak login dari `online.js`.
4. Setiap jawaban diproses `answer()` di `permainan.js`: skor dihitung dengan `aturan.js`, pemain berlari lewat `scene.runTo()`, dan pada soal keenam skor dikirim lewat `queueScore()` di `online.js`.
5. Suara dimainkan `permainan.js` lewat `suara.main("nama")` di `suara.js`. Browser baru mengizinkan suara setelah pemain mengetuk layar sekali, jadi sebelum itu panggilan diabaikan tanpa error. Untuk mengubah bunyi, cari nama momennya (misalnya `benar` atau `dribble`) di bagian **Daftar suara per momen** di `suara.js`.

**Ingat:** setiap kali mengubah file di `css/` atau `js/`, naikkan nomor versi `?v=…` di `index.html` (misalnya dari `?v=9` ke `?v=10`) supaya HP pemain memuat versi terbaru, bukan versi lama yang tersimpan di browser.

