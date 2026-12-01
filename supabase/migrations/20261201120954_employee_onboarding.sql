-- The browser never queries these tables. Every application request validates the
-- Supabase user and resolves the employee or admin role before using the server client.
create table public.employee_onboarding_profiles (
  employee_id uuid primary key references public.employees(id) on delete restrict,
  owner_user_id uuid not null unique,
  sealed_profile text not null,
  identity_key text not null check (length(identity_key) = 64),
  status text not null default 'onboarding' check (status in ('onboarding', 'active', 'inactive')),
  identity_verified_at timestamptz,
  identity_method text check (identity_method in ('in_person', 'document')),
  updated_at timestamptz not null default clock_timestamp(),
  check ((identity_verified_at is null) = (identity_method is null))
);

create table public.employee_onboarding_contracts (
  id uuid primary key,
  employee_id uuid not null references public.employee_onboarding_profiles(employee_id),
  version integer not null check (version > 0),
  identity_key text not null,
  sealed_contract text not null,
  document_sha256 text not null check (length(document_sha256) = 64),
  created_at timestamptz not null default clock_timestamp(),
  unique (employee_id, version),
  unique (id, employee_id)
);

create table public.employee_onboarding_acceptances (
  contract_id uuid primary key,
  employee_id uuid not null,
  actor_user_id uuid not null,
  sealed_signer text not null,
  accepted_at timestamptz not null default clock_timestamp(),
  foreign key (contract_id, employee_id) references public.employee_onboarding_contracts(id, employee_id)
);

create table public.employee_onboarding_documents (
  id uuid primary key,
  employee_id uuid not null references public.employee_onboarding_profiles(employee_id),
  side text not null check (side in ('front', 'back')),
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'application/pdf')),
  size_bytes integer not null check (size_bytes between 1 and 5242880),
  state text not null default 'pending' check (state in ('pending', 'active', 'purge')),
  created_at timestamptz not null default clock_timestamp(),
  upload_valid_until timestamptz not null default (clock_timestamp() + interval '130 minutes'),
  expires_at timestamptz not null default (clock_timestamp() + interval '7 days')
);

create unique index employee_onboarding_document_slot
  on public.employee_onboarding_documents(employee_id, side, state) where state in ('active', 'pending');
create index employee_onboarding_document_expiry
  on public.employee_onboarding_documents(state, expires_at);

create table public.employee_onboarding_events (
  id bigint generated always as identity primary key,
  employee_id uuid not null references public.employee_onboarding_profiles(employee_id),
  actor_user_id uuid not null,
  action text not null check (action in ('profile_saved', 'status_changed', 'identity_verified', 'contract_issued', 'contract_signed', 'document_deleted')),
  resource_id uuid,
  occurred_at timestamptz not null default clock_timestamp()
);

create table public.employee_onboarding_retention (
  singleton boolean primary key default true check (singleton),
  completed_at timestamptz not null
);

alter table public.employee_onboarding_profiles enable row level security;
alter table public.employee_onboarding_contracts enable row level security;
alter table public.employee_onboarding_acceptances enable row level security;
alter table public.employee_onboarding_documents enable row level security;
alter table public.employee_onboarding_events enable row level security;
alter table public.employee_onboarding_retention enable row level security;

revoke all on public.employee_onboarding_profiles, public.employee_onboarding_contracts,
  public.employee_onboarding_acceptances, public.employee_onboarding_documents,
  public.employee_onboarding_events, public.employee_onboarding_retention from public, anon, authenticated, service_role;
grant select, insert, update on public.employee_onboarding_profiles, public.employee_onboarding_retention to service_role;
grant select, insert on public.employee_onboarding_contracts, public.employee_onboarding_acceptances, public.employee_onboarding_events to service_role;
grant select, insert, update, delete on public.employee_onboarding_documents to service_role;
grant usage on sequence public.employee_onboarding_events_id_seq to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('employee-onboarding-id', 'employee-onboarding-id', false, 5242880, array['image/jpeg', 'image/png', 'application/pdf']);

-- Restrictive even if another storage policy later grants broad access.
create policy "Employee ID objects require server mediation"
  on storage.objects as restrictive for all to anon, authenticated
  using (bucket_id <> 'employee-onboarding-id')
  with check (bucket_id <> 'employee-onboarding-id');

create function public.employee_onboarding_actor(p_user uuid, p_verified_email text)
returns table (role text, employee_id uuid)
language sql stable security invoker set search_path = ''
as $$
  select case when r.active then r.role end,
    case when e.active and e.role = 'cleaner' then e.id end
  from (select 1) as seed
  left join lateral (
    select u.role, u.active
    from public.user_roles u
    where u.user_id = p_user
      or (u.user_id is null and u.role = 'cleaner' and lower(u.email) = lower(p_verified_email))
    order by (u.user_id is not null) desc
    limit 1
  ) r on true
  left join lateral (
    select x.id, x.active, x.role
    from public.employees x
    where x.user_id = p_user
      or (x.user_id is null and lower(x.email) = lower(p_verified_email))
    order by (x.user_id is not null) desc
    limit 1
  ) e on true;
$$;

create function public.employee_onboarding_save_profile(p_employee uuid, p_actor uuid, p_sealed text, p_identity text)
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  insert into public.employee_onboarding_profiles as current_profile
    (employee_id, owner_user_id, sealed_profile, identity_key)
    values (p_employee, p_actor, p_sealed, p_identity)
  on conflict (employee_id) do update
    set sealed_profile = excluded.sealed_profile,
        identity_verified_at = case when current_profile.identity_key = excluded.identity_key then current_profile.identity_verified_at end,
        identity_method = case when current_profile.identity_key = excluded.identity_key then current_profile.identity_method end,
        identity_key = excluded.identity_key,
        updated_at = clock_timestamp()
    where current_profile.owner_user_id = p_actor and current_profile.status <> 'inactive';
  if not found then raise exception 'profile unavailable'; end if;
  insert into public.employee_onboarding_events(employee_id, actor_user_id, action)
    values (p_employee, p_actor, 'profile_saved');
end;
$$;

create function public.employee_onboarding_issue_contract(p_employee uuid, p_actor uuid, p_contract uuid, p_identity text, p_sealed text, p_sha text)
returns integer
language plpgsql security invoker set search_path = ''
as $$
declare next_version integer;
begin
  perform 1 from public.employee_onboarding_profiles
    where employee_id = p_employee and identity_key = p_identity and status <> 'inactive' for update;
  if not found then raise exception 'profile changed'; end if;
  select coalesce(max(version), 0) + 1 into next_version from public.employee_onboarding_contracts where employee_id = p_employee;
  insert into public.employee_onboarding_contracts(id, employee_id, version, identity_key, sealed_contract, document_sha256)
    values (p_contract, p_employee, next_version, p_identity, p_sealed, p_sha);
  insert into public.employee_onboarding_events(employee_id, actor_user_id, action, resource_id)
    values (p_employee, p_actor, 'contract_issued', p_contract);
  return next_version;
end;
$$;

create function public.employee_onboarding_sign_contract(p_employee uuid, p_actor uuid, p_contract uuid, p_sha text, p_sealed_signer text)
returns timestamptz
language plpgsql security invoker set search_path = ''
as $$
declare profile public.employee_onboarding_profiles%rowtype;
declare latest public.employee_onboarding_contracts%rowtype;
declare time_signed timestamptz;
begin
  select * into profile from public.employee_onboarding_profiles where employee_id = p_employee for update;
  if not found or profile.owner_user_id <> p_actor then raise exception 'profile unavailable'; end if;
  select accepted_at into time_signed from public.employee_onboarding_acceptances
    where contract_id = p_contract and employee_id = p_employee and actor_user_id = p_actor;
  if found then
    perform 1 from public.employee_onboarding_contracts
      where id = p_contract and employee_id = p_employee and document_sha256 = p_sha;
    if not found then raise exception 'contract changed'; end if;
    return time_signed;
  end if;
  select * into latest from public.employee_onboarding_contracts where employee_id = p_employee order by version desc limit 1;
  if not found or profile.status = 'inactive' or latest.id <> p_contract or latest.document_sha256 <> p_sha
    or latest.identity_key <> profile.identity_key then raise exception 'contract changed'; end if;
  insert into public.employee_onboarding_acceptances(contract_id, employee_id, actor_user_id, sealed_signer)
    values (p_contract, p_employee, p_actor, p_sealed_signer) returning accepted_at into time_signed;
  insert into public.employee_onboarding_events(employee_id, actor_user_id, action, resource_id)
    values (p_employee, p_actor, 'contract_signed', p_contract);
  return time_signed;
end;
$$;

create function public.employee_onboarding_document_upload(p_employee uuid, p_actor uuid, p_id uuid, p_side text, p_mime text, p_size integer)
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  perform 1 from public.employee_onboarding_profiles
    where employee_id = p_employee and owner_user_id = p_actor and status <> 'inactive' and identity_verified_at is null for update;
  if not found then raise exception 'profile unavailable'; end if;
  if (select count(*) from public.employee_onboarding_documents where employee_id = p_employee and upload_valid_until > clock_timestamp()) >= 8
  then raise exception 'too many upload attempts'; end if;
  update public.employee_onboarding_documents set state = 'purge'
    where employee_id = p_employee and side = p_side and state = 'pending';
  insert into public.employee_onboarding_documents(id, employee_id, side, mime_type, size_bytes)
    values (p_id, p_employee, p_side, p_mime, p_size);
end;
$$;

create function public.employee_onboarding_document_publish(p_employee uuid, p_actor uuid, p_id uuid)
returns uuid[]
language plpgsql security invoker set search_path = ''
as $$
declare current_side text;
declare replaced uuid[];
begin
  perform 1 from public.employee_onboarding_profiles
    where employee_id = p_employee and owner_user_id = p_actor and status <> 'inactive' and identity_verified_at is null for update;
  if not found then raise exception 'profile unavailable'; end if;
  select side into current_side from public.employee_onboarding_documents
    where employee_id = p_employee and id = p_id and state = 'pending'
      and created_at > clock_timestamp() - interval '30 minutes' for update;
  if not found then raise exception 'upload unavailable'; end if;
  with retired as (
    update public.employee_onboarding_documents set state = 'purge'
      where employee_id = p_employee and side = current_side and state = 'active' returning id
  ) select coalesce(array_agg(id), '{}') into replaced from retired;
  update public.employee_onboarding_documents set state = 'active' where id = p_id;
  return replaced;
end;
$$;

create function public.employee_onboarding_document_delete(p_employee uuid, p_actor uuid, p_id uuid, p_admin boolean)
returns uuid[]
language plpgsql security invoker set search_path = ''
as $$
begin
  perform 1 from public.employee_onboarding_profiles
    where employee_id = p_employee and (p_admin or owner_user_id = p_actor) for update;
  if not found then raise exception 'profile unavailable'; end if;
  update public.employee_onboarding_documents set state = 'purge' where employee_id = p_employee and id = p_id;
  if not found then return '{}'; end if;
  insert into public.employee_onboarding_events(employee_id, actor_user_id, action, resource_id)
    values (p_employee, p_actor, 'document_deleted', p_id);
  return array[p_id];
end;
$$;

create function public.employee_onboarding_verify_identity(p_employee uuid, p_actor uuid, p_updated_at timestamptz, p_method text, p_documents uuid[])
returns uuid[]
language plpgsql security invoker set search_path = ''
as $$
declare existing_ids uuid[];
declare removal_ids uuid[];
begin
  perform 1 from public.employee_onboarding_profiles
    where employee_id = p_employee and updated_at = p_updated_at and identity_verified_at is null for update;
  if not found then raise exception 'profile changed'; end if;
  select coalesce(array_agg(id order by id), '{}') into existing_ids from public.employee_onboarding_documents
    where employee_id = p_employee and state = 'active' and expires_at > clock_timestamp();
  if existing_ids <> coalesce(p_documents, '{}') or (p_method = 'document' and cardinality(existing_ids) = 0)
    then raise exception 'documents changed'; end if;
  with retired as (
    update public.employee_onboarding_documents set state = 'purge'
      where employee_id = p_employee and state in ('active', 'pending') returning id
  ) select coalesce(array_agg(id), '{}') into removal_ids from retired;
  update public.employee_onboarding_profiles
    set identity_verified_at = clock_timestamp(), identity_method = p_method, updated_at = clock_timestamp()
    where employee_id = p_employee;
  insert into public.employee_onboarding_events(employee_id, actor_user_id, action)
    values (p_employee, p_actor, 'identity_verified');
  return removal_ids;
end;
$$;

create function public.employee_onboarding_set_status(p_employee uuid, p_actor uuid, p_status text)
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  update public.employee_onboarding_profiles set status = p_status, updated_at = clock_timestamp()
    where employee_id = p_employee and status <> p_status;
  if found then
    insert into public.employee_onboarding_events(employee_id, actor_user_id, action)
      values (p_employee, p_actor, 'status_changed');
  end if;
end;
$$;

create function public.employee_onboarding_due_documents()
returns table (id uuid, employee_id uuid)
language plpgsql security invoker set search_path = ''
as $$
begin
  update public.employee_onboarding_documents d set state = 'purge'
    where (d.state = 'active' and d.expires_at <= clock_timestamp())
      or (d.state = 'pending' and d.created_at <= clock_timestamp() - interval '30 minutes');
  return query select d.id, d.employee_id from public.employee_onboarding_documents d
    where d.state = 'purge' and d.upload_valid_until <= clock_timestamp()
    order by d.created_at limit 100;
end;
$$;

revoke all on function
  public.employee_onboarding_actor(uuid, text),
  public.employee_onboarding_save_profile(uuid, uuid, text, text),
  public.employee_onboarding_issue_contract(uuid, uuid, uuid, text, text, text),
  public.employee_onboarding_sign_contract(uuid, uuid, uuid, text, text),
  public.employee_onboarding_document_upload(uuid, uuid, uuid, text, text, integer),
  public.employee_onboarding_document_publish(uuid, uuid, uuid),
  public.employee_onboarding_document_delete(uuid, uuid, uuid, boolean),
  public.employee_onboarding_verify_identity(uuid, uuid, timestamptz, text, uuid[]),
  public.employee_onboarding_set_status(uuid, uuid, text),
  public.employee_onboarding_due_documents()
  from public, anon, authenticated;

grant execute on function
  public.employee_onboarding_actor(uuid, text),
  public.employee_onboarding_save_profile(uuid, uuid, text, text),
  public.employee_onboarding_issue_contract(uuid, uuid, uuid, text, text, text),
  public.employee_onboarding_sign_contract(uuid, uuid, uuid, text, text),
  public.employee_onboarding_document_upload(uuid, uuid, uuid, text, text, integer),
  public.employee_onboarding_document_publish(uuid, uuid, uuid),
  public.employee_onboarding_document_delete(uuid, uuid, uuid, boolean),
  public.employee_onboarding_verify_identity(uuid, uuid, timestamptz, text, uuid[]),
  public.employee_onboarding_set_status(uuid, uuid, text),
  public.employee_onboarding_due_documents()
  to service_role;
