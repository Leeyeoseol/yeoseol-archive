create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_archive_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_archive_admin() from public;
grant execute on function public.is_archive_admin() to authenticated;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  category text not null,
  date date not null,
  excerpt text not null default '',
  content text not null default '',
  thumbnail text,
  tags text[] not null default '{}',
  tech_stack text[] not null default '{}',
  role text,
  period text,
  overview text,
  development_process text,
  result text,
  links jsonb not null default '[]'::jsonb check (jsonb_typeof(links) = 'array'),
  files jsonb not null default '[]'::jsonb check (jsonb_typeof(files) = 'array'),
  gallery jsonb not null default '[]'::jsonb check (jsonb_typeof(gallery) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select on public.posts to anon, authenticated;
grant insert, update, delete on public.posts to authenticated;
grant select on public.admin_users to authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists posts_set_updated_at on public.posts;
create trigger posts_set_updated_at
before update on public.posts
for each row execute function public.set_updated_at();

alter table public.admin_users enable row level security;
alter table public.posts enable row level security;

drop policy if exists "Admins can read their own membership" on public.admin_users;
create policy "Admins can read their own membership"
on public.admin_users for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Posts are public to read" on public.posts;
create policy "Posts are public to read"
on public.posts for select to anon, authenticated
using (true);

drop policy if exists "Admins can manage posts" on public.posts;
create policy "Admins can manage posts"
on public.posts for all to authenticated
using (public.is_archive_admin())
with check (public.is_archive_admin());

insert into storage.buckets (id, name, public)
values ('archive-images', 'archive-images', true), ('archive-files', 'archive-files', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Admins can upload archive assets" on storage.objects;
create policy "Admins can upload archive assets"
on storage.objects for insert to authenticated
with check (
  bucket_id in ('archive-images', 'archive-files')
  and public.is_archive_admin()
);

drop policy if exists "Admins can update archive assets" on storage.objects;
create policy "Admins can update archive assets"
on storage.objects for update to authenticated
using (
  bucket_id in ('archive-images', 'archive-files')
  and public.is_archive_admin()
)
with check (
  bucket_id in ('archive-images', 'archive-files')
  and public.is_archive_admin()
);

drop policy if exists "Admins can delete archive assets" on storage.objects;
create policy "Admins can delete archive assets"
on storage.objects for delete to authenticated
using (
  bucket_id in ('archive-images', 'archive-files')
  and public.is_archive_admin()
);
