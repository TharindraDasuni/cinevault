create table if not exists public.media_entries (
  id uuid primary key default gen_random_uuid(),
  tmdb_id integer not null,
  title text not null,
  media_type text not null check (media_type in ('movie', 'tv')),
  poster_url text,
  description text not null default '',
  genres text[] not null default '{}',
  status text not null check (status in ('watched', 'watchlist')),
  watched_date date,
  personal_notes text not null default '',
  memory_photos text[] not null default '{}',
  rating integer check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  constraint media_entries_watched_needs_date
    check (status = 'watchlist' or watched_date is not null),
  constraint media_entries_rating_only_when_watched
    check (rating is null or status = 'watched')
);

create index if not exists media_entries_tmdb_idx
  on public.media_entries (tmdb_id, media_type);

create index if not exists media_entries_status_idx
  on public.media_entries (status, created_at desc);

alter table public.media_entries enable row level security;

drop policy if exists "media_entries_select" on public.media_entries;
drop policy if exists "media_entries_insert" on public.media_entries;
drop policy if exists "media_entries_update" on public.media_entries;
drop policy if exists "media_entries_delete" on public.media_entries;

create policy "media_entries_select" on public.media_entries
  for select to anon, authenticated using (true);

create policy "media_entries_insert" on public.media_entries
  for insert to anon, authenticated with check (true);

create policy "media_entries_update" on public.media_entries
  for update to anon, authenticated using (true) with check (true);

create policy "media_entries_delete" on public.media_entries
  for delete to anon, authenticated using (true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'memory-photos',
  'memory-photos',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "memory_photos_insert" on storage.objects;
drop policy if exists "memory_photos_delete" on storage.objects;

create policy "memory_photos_insert" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'memory-photos');

create policy "memory_photos_delete" on storage.objects
  for delete to anon, authenticated
  using (bucket_id = 'memory-photos');
