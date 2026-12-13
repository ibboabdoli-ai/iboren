-- Additive, isolated pilot. No booking schema, RUT, permissions or data are changed.
create table public.growth_documents (
  kind text not null check (kind in ('company','platform','search','draft','metrics')),
  key text not null check (length(key) between 1 and 150),
  value jsonb not null check (jsonb_typeof(value) = 'object' and octet_length(value::text) <= 32768),
  revision integer not null default 1 check (revision > 0),
  updated_at timestamptz not null default now(),
  primary key (kind,key)
);
create table public.growth_history (
  id bigint generated always as identity primary key,
  kind text not null, key text not null, revision integer not null,
  actor_id uuid not null, created_at timestamptz not null default now(),
  before_value jsonb, after_value jsonb not null,
  unique(kind,key,revision)
);
alter table public.growth_documents enable row level security;
alter table public.growth_history enable row level security;
revoke all on public.growth_documents, public.growth_history from public, anon, authenticated;
revoke all on sequence public.growth_history_id_seq from public, anon, authenticated;
grant select on public.growth_documents, public.growth_history to service_role;

create function public.save_growth_document(p_actor uuid, p_kind text, p_key text, p_value jsonb, p_revision integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare old_row public.growth_documents; next_revision integer; recent integer;
begin
  if not exists(select 1 from public.user_roles where user_id=p_actor and active and role='admin') then
    raise exception 'admin_required' using errcode='42501';
  end if;
  if p_kind not in ('company','platform','search','draft','metrics') or p_revision < 0 or p_revision is null then raise exception 'invalid_document'; end if;
  perform pg_advisory_xact_lock(hashtextextended('iboren-growth-write',0));
  select * into old_row from public.growth_documents where kind=p_kind and key=p_key for update;
  if old_row.value = p_value then return jsonb_build_object('duplicate',true,'revision',old_row.revision); end if;
  if coalesce(old_row.revision,0) <> p_revision then raise exception 'revision_conflict' using errcode='40001'; end if;
  select count(*) into recent from public.growth_history where actor_id=p_actor and created_at > now()-interval '1 hour';
  if recent >= 20 then raise exception 'write_limit' using errcode='54000'; end if;
  if old_row.revision is null and (select count(*) from public.growth_documents) >= 200 then raise exception 'document_limit' using errcode='54000'; end if;
  next_revision := coalesce(old_row.revision,0)+1;
  insert into public.growth_documents(kind,key,value,revision) values(p_kind,p_key,p_value,next_revision)
    on conflict(kind,key) do update set value=excluded.value, revision=excluded.revision, updated_at=now();
  insert into public.growth_history(kind,key,revision,actor_id,before_value,after_value)
    values(p_kind,p_key,next_revision,p_actor,old_row.value,p_value);
  return jsonb_build_object('duplicate',false,'revision',next_revision);
end $$;
revoke all on function public.save_growth_document(uuid,text,text,jsonb,integer) from public,anon,authenticated;
grant execute on function public.save_growth_document(uuid,text,text,jsonb,integer) to service_role;

-- Aggregate only: personal contact information is never returned to the dashboard.
create function public.growth_funnel(p_start date, p_end date)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  if p_end - p_start <> 27 then raise exception '28_days_required'; end if;
  with requests as (
    select customer_email from public.public_booking_requests
      where created_at >= (p_start::timestamp at time zone 'Europe/Stockholm') and created_at < ((p_end+1)::timestamp at time zone 'Europe/Stockholm')
  ), bookings_in_period as (
    select customer_email,status from public.bookings
      where created_at >= (p_start::timestamp at time zone 'Europe/Stockholm') and created_at < ((p_end+1)::timestamp at time zone 'Europe/Stockholm')
  ), contacts as (
    select nullif(lower(trim(customer_email)),'') contact from requests
    union select nullif(lower(trim(customer_email)),'') from bookings_in_period
  ), events as (
    select event_name from public.site_events
      where created_at >= (p_start::timestamp at time zone 'Europe/Stockholm') and created_at < ((p_end+1)::timestamp at time zone 'Europe/Stockholm')
  )
  select jsonb_build_object(
    'start',p_start,'end',p_end,'timezone','Europe/Stockholm','source','Iboren database',
    'formStarts',(select count(*) from events where event_name='booking_form_started'),
    'submittedRequests',(select count(*) from requests),
    'uniqueContacts',(select count(contact) from contacts),
    'createdBookings',(select count(*) from bookings_in_period),
    'cohortConfirmed',(select count(*) from bookings_in_period where status='confirmed'),
    'cohortCompleted',(select count(*) from bookings_in_period where status='completed'),
    'completedInPeriod',null,'attributedRevenue',null,'profit',null,'actualCalls',null
  ) into result;
  return result;
end $$;
revoke all on function public.growth_funnel(date,date) from public,anon,authenticated;
grant execute on function public.growth_funnel(date,date) to service_role;
