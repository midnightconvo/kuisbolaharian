-- =====================================================================
-- Kuis Bola Harian: skema database Supabase
-- Cara pakai: Supabase > SQL Editor > New query > tempel seluruh isi
-- file ini > Run. Aman dijalankan ulang.
-- =====================================================================

-- 1) Pemain: satu baris per akun (username pilihan sendiri atau tamu)
create table if not exists public.pemain (
  id        uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  username  text not null check (username ~ '^[A-Za-z0-9_]{3,15}$'),
  posisi    text not null check (posisi in ('CF','AM','CM','DM','WG','WB','CB','GK')),
  tamu      boolean not null default false,
  dibuat    timestamptz not null default now()
);
-- Username unik tanpa membedakan huruf besar-kecil
create unique index if not exists pemain_username_unik on public.pemain (lower(username));

-- 2) Skor: satu skor per pemain per hari (tanggal menurut WIB)
create table if not exists public.skor (
  id         bigint generated always as identity primary key,
  pemain_id  uuid not null default auth.uid() references public.pemain (id) on delete cascade,
  tanggal    date not null,
  skor       smallint not null check (skor between 0 and 600 and skor % 20 = 0),
  ringkasan  text check (ringkasan is null or char_length(ringkasan) <= 40),
  dikirim    timestamptz not null default now(),
  unique (pemain_id, tanggal)
);
create index if not exists skor_tanggal on public.skor (tanggal);

-- 3) Hak akses dasar
grant usage on schema public to anon, authenticated;
grant select on public.pemain, public.skor to anon, authenticated;
grant insert, update on public.pemain to authenticated;
grant insert on public.skor to authenticated;

-- 4) Pengamanan tingkat santai (Row Level Security)
alter table public.pemain enable row level security;
alter table public.skor   enable row level security;

drop policy if exists "pemain dibaca semua" on public.pemain;
create policy "pemain dibaca semua" on public.pemain
  for select to anon, authenticated using (true);

drop policy if exists "pemain daftar sendiri" on public.pemain;
create policy "pemain daftar sendiri" on public.pemain
  for insert to authenticated with check (id = auth.uid());

drop policy if exists "pemain ubah sendiri" on public.pemain;
create policy "pemain ubah sendiri" on public.pemain
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "skor dibaca semua" on public.skor;
create policy "skor dibaca semua" on public.skor
  for select to anon, authenticated using (true);

-- Skor hanya boleh dikirim atas nama sendiri, untuk hari ini atau kemarin (WIB).
-- "Kemarin" diizinkan supaya kuis yang selesai lewat tengah malam tetap tercatat.
drop policy if exists "skor kirim sendiri" on public.skor;
create policy "skor kirim sendiri" on public.skor
  for insert to authenticated with check (
    pemain_id = auth.uid()
    and tanggal between (now() at time zone 'Asia/Jakarta')::date - 1
                    and (now() at time zone 'Asia/Jakarta')::date
  );
-- Sengaja tidak ada izin update/delete untuk skor: skor yang sudah masuk tidak bisa diubah.

-- 5) Klasemen mingguan (Sabtu–Jumat, WIB): top 5 + baris pemain yang meminta
create or replace function public.klasemen_mingguan(p_pemain uuid default null)
returns table (
  peringkat bigint, username text, posisi text, total bigint, hari bigint,
  terbaik smallint, saya boolean, mulai date, selesai date
)
language sql stable
set search_path = public
as $$
  with minggu as (
    select d - ((extract(dow from d)::int + 1) % 7) as mulai
    from (select (now() at time zone 'Asia/Jakarta')::date as d) x
  ),
  rekap as (
    select s.pemain_id, sum(s.skor) as total, count(*) as hari,
           max(s.skor) as terbaik, max(s.dikirim) as terakhir
    from public.skor s, minggu m
    where s.tanggal between m.mulai and m.mulai + 6
    group by s.pemain_id
  ),
  urut as (
    -- Seri: skor harian tertinggi dulu, lalu yang lebih dulu mencapai totalnya
    select r.*, row_number() over (order by r.total desc, r.terbaik desc, r.terakhir asc) as peringkat
    from rekap r
  )
  select u.peringkat, p.username, p.posisi, u.total, u.hari, u.terbaik,
         coalesce(u.pemain_id = p_pemain, false) as saya,
         m.mulai, m.mulai + 6 as selesai
  from urut u
  join public.pemain p on p.id = u.pemain_id
  cross join minggu m
  where u.peringkat <= 5 or u.pemain_id = p_pemain
  order by u.peringkat;
$$;
grant execute on function public.klasemen_mingguan(uuid) to anon, authenticated;
