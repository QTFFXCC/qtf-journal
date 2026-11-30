-- Roles (student by default, mentor, admin), mentor read access, feedback comments.

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'student' check (role in ('student', 'mentor', 'admin')),
  mentor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  last_seen timestamptz
);
insert into public.profiles (user_id, email, created_at) select id, email, created_at from auth.users on conflict do nothing;
update public.profiles set role = 'admin' where email = 'formlbb52219@gmail.com';

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin insert into public.profiles (user_id, email) values (new.id, new.email) on conflict do nothing; return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- helpers (security definer so policies can read profiles without recursion)
create function public.my_role() returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select role from public.profiles where user_id = auth.uid()), 'student') $$;
create function public.my_mentor() returns uuid language sql stable security definer set search_path = '' as $$
  select mentor_id from public.profiles where user_id = auth.uid() $$;
create function public.can_view(target uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select target = auth.uid()
      or public.my_role() = 'admin'
      or (public.my_role() = 'mentor' and exists (select 1 from public.profiles s where s.user_id = target and s.mentor_id = auth.uid())) $$;
create function public.can_view_folder(f text) returns boolean language sql stable security definer set search_path = '' as $$
  select case when f ~ '^[0-9a-fA-F-]{36}$' then public.can_view(f::uuid) else false end $$;

alter table public.profiles enable row level security;
create policy "profiles read" on public.profiles for select to authenticated
  using (public.can_view(user_id) or user_id = public.my_mentor());

-- mentors/admins read students' journals (writes stay owner-only)
create policy "mentor read trades" on public.trades for select to authenticated using (public.can_view(user_id));
create policy "mentor read accounts" on public.accounts for select to authenticated using (public.can_view(user_id));
create policy "mentor read days" on public.days for select to authenticated using (public.can_view(user_id));
create policy "mentor read certs" on public.certs for select to authenticated using (public.can_view(user_id));
create policy "mentor read settings" on public.settings for select to authenticated using (public.can_view(user_id));
create policy "mentor read screenshots" on storage.objects for select to authenticated
  using (bucket_id = 'screenshots' and public.can_view_folder((storage.foldername(name))[1]));

-- admin actions
create function public.admin_set_role(target uuid, new_role text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.my_role() <> 'admin' then raise exception 'Only an admin can change roles'; end if;
  if target = auth.uid() then raise exception 'You cannot change your own role'; end if;
  if new_role not in ('student', 'mentor', 'admin') then raise exception 'Unknown role %', new_role; end if;
  update public.profiles set role = new_role where user_id = target;
  if new_role = 'student' then update public.profiles set mentor_id = null where mentor_id = target; end if;
end $$;
create function public.admin_set_mentor(target uuid, mentor uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.my_role() <> 'admin' then raise exception 'Only an admin can assign mentors'; end if;
  if mentor is not null and not exists (select 1 from public.profiles where user_id = mentor and role in ('mentor', 'admin')) then raise exception 'That user is not a mentor'; end if;
  if mentor = target then raise exception 'A user cannot mentor themselves'; end if;
  update public.profiles set mentor_id = mentor where user_id = target;
end $$;
create function public.touch() returns void language sql security definer set search_path = '' as $$
  update public.profiles set last_seen = now() where user_id = auth.uid() $$;

-- feedback threads: on a trade, a journal day, or general
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  author_email text,
  author_role text,
  target_type text not null check (target_type in ('trade', 'day', 'general')),
  target_id text not null default '',
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index comments_student_idx on public.comments (student_id, created_at);
create function public.comment_stamp() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.author_id := auth.uid(); new.created_at := now(); new.read_at := null;
  select email, role into new.author_email, new.author_role from public.profiles where user_id = auth.uid();
  return new;
end $$;
create trigger comments_stamp before insert on public.comments for each row execute function public.comment_stamp();
alter table public.comments enable row level security;
create policy "comments read" on public.comments for select to authenticated using (public.can_view(student_id));
create policy "comments write" on public.comments for insert to authenticated with check (public.can_view(student_id));
create policy "comments delete own" on public.comments for delete to authenticated using (author_id = auth.uid());
create function public.mark_read(student uuid) returns void language sql security definer set search_path = '' as $$
  update public.comments set read_at = now() where student_id = student and author_id <> auth.uid() and read_at is null and public.can_view(student) $$;

revoke execute on function public.admin_set_role(uuid, text), public.admin_set_mentor(uuid, uuid), public.touch(), public.mark_read(uuid) from anon, public;
grant execute on function public.admin_set_role(uuid, text), public.admin_set_mentor(uuid, uuid), public.touch(), public.mark_read(uuid) to authenticated;
