-- Community choice backgrounds: listed paths are readable by every signed-in user.
create table if not exists public.community_bgs (path text primary key, sort int not null default 0, added_at timestamptz not null default now());
alter table public.community_bgs enable row level security;
create policy "community bgs readable" on public.community_bgs for select to anon, authenticated using (true);
create policy "community bgs read files" on storage.objects for select to authenticated
  using (bucket_id = 'screenshots' and exists (select 1 from public.community_bgs c where c.path = storage.objects.name));
