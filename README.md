# Kuis Bola Harian

Kuis sepak bola harian bergaya game piksel, dibuat untuk layar HP dalam posisi potret.

- Pemain masuk dengan username sendiri atau sebagai tamu (nama legenda + angka acak, misalnya `adriano2015`), lalu memilih posisi favorit: CF, AM, CM, DM, WG, WB, CB, atau GK.
- Setiap hari ada 6 soal yang sama untuk semua pemain, dengan waktu 25 detik per soal. Soal berganti pukul 00.00 WIB.
- **Tebak tepat:** jawaban benar bernilai 100 poin, salah 0.
- **Tebak statistik:** pemain menyebut satu nama dari lima besar. Peringkat 1 = 100, 2 = 80, 3 = 60, 4 = 40, 5 = 20.
- Poin menjadi jarak lari si Nomor 10. Jawaban 100 poin dibayar dengan **Roulette**, 60–80 poin dengan **Elastico**, dan 20–40 poin dengan **Nutmeg** melewati bek lawan.
- Suasana stadion makin meriah setiap skor melewati 101, 201, 301, 401, dan 501: dari tribun sepi, bendera dan spanduk, flare, tifo, sampai kembang api dan konfeti.
- Tempat si Nomor 10 berhenti menentukan akhir lari dan gelar harian pemain.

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

## Menambah soal (`soal.json`)

Semua soal buatan sendiri disimpan di file `soal.json`. Untuk mengubahnya, buka file itu di GitHub, klik ikon pensil, edit, lalu klik **Commit changes**. Halaman akan memakai isi terbaru setelah dimuat ulang.

```json
{
  "contoh": true,
  "soal": [
    {
      "t": "e",
      "q": "Siapa pemain bernomor punggung 7 di Real Madrid pada musim 2017/2018?",
      "a": "Cristiano Ronaldo",
      "al": ["ronaldo", "cr7"],
      "tgl": "2026-12-25"
    },
    {
      "t": "s",
      "q": "Siapa pencetak gol terbanyak sepanjang masa Real Madrid?",
      "u": "gol",
      "l": [
        { "n": "Cristiano Ronaldo", "al": ["ronaldo", "cr7"], "v": 450 },
        { "n": "Karim Benzema", "v": 354 },
        { "n": "Raúl", "al": ["raul"], "v": 323 },
        { "n": "Alfredo Di Stéfano", "al": ["di stefano"], "v": 308 },
        { "n": "Santillana", "v": 290 }
      ]
    }
  ]
}
```

Arti setiap kolom:

| Kolom | Isi |
|---|---|
| `contoh` | `true` agar 39 soal contoh bawaan ikut diacak, `false` untuk memakai soal Anda saja. Kalau soal Anda kurang dari 4 tebak tepat dan 2 tebak statistik untuk satu hari, soal contoh tetap dipakai untuk melengkapi. |
| `t` | Tipe soal: `"e"` untuk tebak tepat, `"s"` untuk tebak statistik. |
| `q` | Teks pertanyaan. |
| `a` | Khusus tebak tepat: jawaban benar. |
| `al` | Opsional: jawaban lain yang juga diterima. Huruf besar, tanda aksen, dan nama belakang (minimal 4 huruf) sudah otomatis diterima. |
| `u` | Khusus tebak statistik: satuan angka, misalnya `"gol"`, `"laga"`, atau `"gelar"`. |
| `l` | Khusus tebak statistik: tepat 5 baris, urut dari peringkat 1. Setiap baris berisi `n` (nama), `al` (opsional), dan `v` (angka, opsional). Nama depan atau nama belakang saja (minimal 3 huruf) otomatis diterima. Nilai `v` yang sama dihitung sebagai peringkat yang sama dan mendapat poin yang sama. |
| `tgl` | Opsional: tanggal tayang `"YYYY-MM-DD"`. Kalau dikosongkan, soal masuk bank acak. |

Hal yang perlu diperhatikan:

- Kalau ada 6 soal atau lebih yang dijadwalkan untuk satu tanggal, 6 soal pertama dipakai apa adanya sesuai urutan di file, berapa pun campuran tipenya. Kalau kurang dari 6, sisanya diisi soal acak.
- Pemain yang sudah mulai bermain hari itu tetap memakai soal saat mereka mulai. Perubahan `soal.json` hanya berlaku untuk pemain yang belum mulai.
- Kalau format `soal.json` rusak (misalnya ada koma yang hilang), halaman memakai soal contoh bawaan. Cek formatnya dengan validator JSON sebelum commit.

## Klasemen mingguan (Supabase)

- Skor setiap pemain dikirim ke database Supabase saat kuis selesai. Kalau koneksi gagal, skor disimpan dulu di HP dan dikirim otomatis saat koneksi pulih.
- Klasemen menjumlahkan skor Sabtu–Jumat (WIB) dan mulai dari nol lagi setiap Sabtu 00.00 WIB. Tombol **Klasemen minggu ini** di layar hasil menampilkan top 5 dan peringkat pemain sendiri.
- Kalau skor total sama, yang di atas adalah pemain dengan skor harian tertinggi, lalu yang lebih dulu mencapai totalnya.
- Skema database ada di `supabase/setup.sql`. Jalankan sekali di Supabase SQL Editor.
- Akun tersimpan di browser HP masing-masing. Kalau data browser dihapus atau berganti HP, akun lama tidak bisa dipakai lagi.

## Catatan

- Statistik pribadi (riwayat dan sebaran gelar) tetap tersimpan di browser masing-masing pemain.
- Panel admin dan bank soal bersama hanya berfungsi di versi yang dibuka di Claude. Di GitHub Pages, soal diatur lewat `soal.json`.
