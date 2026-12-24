-- Run once in Supabase: SQL Editor > New query > paste > Run.
create table if not exists public.memories (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,40}$'),
  puppy text not null default '' check (length(puppy) <= 40),
  title text not null default '' check (length(title) <= 80),
  note text not null default '' check (length(note) <= 240),
  taken_on date,
  path text not null,
  consented_at timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (owner, id),
  check (path = owner::text || '/' || id || '.jpg')
);
create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.memories enable row level security;
alter table public.admins enable row level security; -- no policies: nobody can read or change it from the app

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;
revoke all on public.memories, public.admins from anon, authenticated;
grant select, insert, update, delete on public.memories to authenticated;

drop policy if exists "read own or admin" on public.memories;
drop policy if exists "add own" on public.memories;
drop policy if exists "change own" on public.memories;
drop policy if exists "delete own or admin" on public.memories;
create policy "read own or admin" on public.memories for select to authenticated using (owner = auth.uid() or public.is_admin());
create policy "add own" on public.memories for insert to authenticated with check (owner = auth.uid());
create policy "change own" on public.memories for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy "delete own or admin" on public.memories for delete to authenticated using (owner = auth.uid() or public.is_admin());

-- Private photo bucket: 3 MB JPEGs only
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('memories', 'memories', false, 3145728, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg'];
drop policy if exists "photos read" on storage.objects;
drop policy if exists "photos add" on storage.objects;
drop policy if exists "photos change" on storage.objects;
drop policy if exists "photos delete" on storage.objects;
create policy "photos read" on storage.objects for select to authenticated using (bucket_id = 'memories' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "photos add" on storage.objects for insert to authenticated with check (bucket_id = 'memories' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos change" on storage.objects for update to authenticated using (bucket_id = 'memories' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'memories' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos delete" on storage.objects for delete to authenticated using (bucket_id = 'memories' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- LAST STEP, after you create your own login in Authentication > Users:
-- insert into public.admins select id from auth.users where email = 'YOUR-EMAIL';
