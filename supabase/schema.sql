-- KOH Speakers — Supabase schema
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Then add yourself as an admin (see bottom of file).

-- ───────────────────────── Admins ─────────────────────────
-- Only users listed here can manage content and read bookings.
-- (Any signed-up user is "authenticated", so we never trust that role alone.)
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

drop policy if exists "admins read self" on public.admins;
create policy "admins read self" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- ───────────────────────── Content (games + resources) ─────────────────────────
create table if not exists public.content_items (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  section       text not null check (section in ('games', 'resources')),
  title         text not null,
  description   text,
  level         text not null default 'All Levels',
  resource_type text not null,
  file_url      text,          -- public URL of the uploaded file, or a bundle's entry file (Storage)
  file_path     text,          -- path inside the "materials" bucket (for deletes)
  bundle_prefix text,          -- "bundles/<uuid>" folder for multi-file projects (for deletes)
  repo_url      text,          -- GitHub source repository, if any
  external_url  text,          -- pasted link, used when no file is uploaded
  cover_url     text,
  cover_path    text,
  published     boolean not null default true
);
alter table public.content_items enable row level security;

-- Migration for databases created before bundles/zip/GitHub support (safe to re-run).
alter table public.content_items add column if not exists bundle_prefix text;
alter table public.content_items add column if not exists repo_url text;
alter table public.content_items drop constraint if exists content_items_resource_type_check;
alter table public.content_items add constraint content_items_resource_type_check
  check (resource_type in ('html', 'bundle', 'zip', 'pdf', 'audio', 'video', 'link'));

drop policy if exists "public reads published content" on public.content_items;
create policy "public reads published content" on public.content_items
  for select using (published or public.is_admin());

drop policy if exists "admins manage content" on public.content_items;
create policy "admins manage content" on public.content_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ───────────────────────── Bookings ─────────────────────────
create table if not exists public.bookings (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  tutor       text not null,
  name        text not null,
  email       text not null,
  lesson_time timestamptz,
  level       text,
  goal        text,
  status      text not null default 'new' check (status in ('new', 'contacted', 'scheduled'))
);
alter table public.bookings enable row level security;

drop policy if exists "anyone can request a lesson" on public.bookings;
create policy "anyone can request a lesson" on public.bookings
  for insert to anon, authenticated with check (status = 'new');

drop policy if exists "admins read bookings" on public.bookings;
create policy "admins read bookings" on public.bookings
  for select to authenticated using (public.is_admin());

drop policy if exists "admins update bookings" on public.bookings;
create policy "admins update bookings" on public.bookings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete bookings" on public.bookings;
create policy "admins delete bookings" on public.bookings
  for delete to authenticated using (public.is_admin());

-- ───────────────────────── Storage bucket ─────────────────────────
insert into storage.buckets (id, name, public)
values ('materials', 'materials', true)
on conflict (id) do update set public = true;

drop policy if exists "public read materials" on storage.objects;
create policy "public read materials" on storage.objects
  for select using (bucket_id = 'materials');

drop policy if exists "admins write materials" on storage.objects;
create policy "admins write materials" on storage.objects
  for insert to authenticated with check (bucket_id = 'materials' and public.is_admin());

drop policy if exists "admins update materials" on storage.objects;
create policy "admins update materials" on storage.objects
  for update to authenticated using (bucket_id = 'materials' and public.is_admin());

drop policy if exists "admins delete materials" on storage.objects;
create policy "admins delete materials" on storage.objects
  for delete to authenticated using (bucket_id = 'materials' and public.is_admin());

-- ───────────────────────── Make yourself an admin ─────────────────────────
-- 1. Authentication → Users → "Add user" (email + password, auto-confirm).
-- 2. Run (replace the email):
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'you@example.com';
