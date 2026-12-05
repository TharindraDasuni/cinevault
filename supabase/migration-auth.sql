alter table public.media_entries
  add column if not exists user_id uuid
  references auth.users (id) on delete cascade
  default auth.uid();

create index if not exists media_entries_user_idx
  on public.media_entries (user_id);

alter table public.media_entries enable row level security;

revoke all on table public.media_entries from anon;

drop policy if exists "media_entries_select" on public.media_entries;
drop policy if exists "media_entries_insert" on public.media_entries;
drop policy if exists "media_entries_update" on public.media_entries;
drop policy if exists "media_entries_delete" on public.media_entries;
drop policy if exists "media_entries_select_own" on public.media_entries;
drop policy if exists "media_entries_insert_own" on public.media_entries;
drop policy if exists "media_entries_update_own" on public.media_entries;
drop policy if exists "media_entries_delete_own" on public.media_entries;

create policy "media_entries_select_own" on public.media_entries
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "media_entries_insert_own" on public.media_entries
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "media_entries_update_own" on public.media_entries
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "media_entries_delete_own" on public.media_entries
  for delete to authenticated
  using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'memory-photos',
  'memory-photos',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
)
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "memory_photos_insert" on storage.objects;
drop policy if exists "memory_photos_delete" on storage.objects;
drop policy if exists "memory_photos_select_own" on storage.objects;
drop policy if exists "memory_photos_insert_own" on storage.objects;
drop policy if exists "memory_photos_update_own" on storage.objects;
drop policy if exists "memory_photos_delete_own" on storage.objects;

create policy "memory_photos_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'memory-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "memory_photos_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'memory-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "memory_photos_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'memory-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'memory-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "memory_photos_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'memory-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
