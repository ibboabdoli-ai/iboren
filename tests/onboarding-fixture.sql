-- Minimal local equivalents of the pre-existing Supabase tables. No production data.
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema storage;
create table public.user_roles (user_id uuid unique, email text not null unique, role text not null, active boolean not null);
create table public.employees (id uuid primary key, user_id uuid unique, email text not null unique, role text not null, active boolean not null, name text not null default '');
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (bucket_id text, name text);
alter table storage.objects enable row level security;
grant usage on schema public, storage to anon, authenticated, service_role;
grant select on public.user_roles, public.employees to service_role;
grant select, insert, update, delete on storage.objects to anon, authenticated, service_role;
-- Deliberately broad policy verifies that the migration's restrictive policy still wins.
create policy fixture_permissive on storage.objects for all to authenticated using (true) with check (true);
