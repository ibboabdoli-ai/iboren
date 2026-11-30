-- Apply in Supabase before enabling admin SMS. No customer data is copied.
create table if not exists public.admin_sms_alerts (
  reference text primary key,
  reserved_at timestamptz not null default now(),
  status text not null default 'reserved'
    check (status in ('reserved', 'accepted', 'failed', 'unknown'))
);

create index if not exists admin_sms_alerts_reserved_at_idx
  on public.admin_sms_alerts (reserved_at);

alter table public.admin_sms_alerts enable row level security;
revoke all on public.admin_sms_alerts from public, anon, authenticated;
grant select, insert, update on public.admin_sms_alerts to service_role;

-- Serialize reservations across the two booking routes, deduplicate by reference,
-- and allow at most 20 SMS attempts in any rolling 24-hour window.
create or replace function public.reserve_iboren_admin_sms(p_reference text)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_reference is null or p_reference !~ '^[A-Za-z0-9:_-]{1,120}$' then
    return 'invalid';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(714923061::bigint);
  if exists (select 1 from public.admin_sms_alerts where reference = p_reference) then
    return 'duplicate';
  end if;
  if (select count(*) from public.admin_sms_alerts
      where reserved_at > now() - interval '24 hours') >= 20 then
    return 'limited';
  end if;
  insert into public.admin_sms_alerts(reference) values (p_reference);
  return 'reserved';
end;
$$;

revoke all on function public.reserve_iboren_admin_sms(text) from public, anon, authenticated;
grant execute on function public.reserve_iboren_admin_sms(text) to service_role;
