alter table public.employee_onboarding_contracts add column planned_start_at timestamptz;

create table public.employee_onboarding_contract_decisions (
  contract_id uuid not null,
  employee_id uuid not null,
  actor_user_id uuid not null,
  kind text not null check (kind in ('approved', 'withdrawn', 'mutual_end')),
  recorded_at timestamptz not null default clock_timestamp(),
  effective_on date,
  sealed_details text not null,
  primary key (contract_id, kind),
  foreign key (contract_id, employee_id) references public.employee_onboarding_contracts(id, employee_id),
  check ((effective_on is not null) = (kind = 'mutual_end'))
);

create unique index employee_onboarding_contract_one_end
  on public.employee_onboarding_contract_decisions(contract_id) where kind in ('withdrawn', 'mutual_end');
create index employee_onboarding_contract_decisions_employee
  on public.employee_onboarding_contract_decisions(employee_id);

alter table public.employee_onboarding_contract_decisions enable row level security;
revoke all on public.employee_onboarding_contract_decisions from public, anon, authenticated, service_role;
grant select, insert on public.employee_onboarding_contract_decisions to service_role;

create function public.employee_onboarding_offer_contract(
  p_employee uuid, p_actor uuid, p_contract uuid, p_identity text, p_sealed text, p_sha text, p_local_start timestamp
)
returns integer
language plpgsql security invoker set search_path = ''
as $$
declare
  begins timestamptz := p_local_start at time zone 'Europe/Stockholm';
  issued_version integer;
begin
  if not exists (select 1 from public.employee_onboarding_actor(p_actor, null) as actor where actor.role = 'admin') then
    raise exception 'administrator required';
  end if;
  if begins is null or begins <= clock_timestamp()
    or (begins at time zone 'Europe/Stockholm') <> p_local_start then
    raise exception 'invalid planned start';
  end if;
  perform 1 from public.employee_onboarding_profiles
    where employee_id = p_employee and identity_key = p_identity and status <> 'inactive' for update;
  if not found then raise exception 'profile changed'; end if;
  select coalesce(max(version), 0) + 1 into issued_version from public.employee_onboarding_contracts where employee_id = p_employee;
  insert into public.employee_onboarding_contracts(id, employee_id, version, identity_key, sealed_contract, document_sha256, planned_start_at)
    values (p_contract, p_employee, issued_version, p_identity, p_sealed, p_sha, begins);
  insert into public.employee_onboarding_events(employee_id, actor_user_id, action, resource_id)
    values (p_employee, p_actor, 'contract_issued', p_contract);
  return issued_version;
end;
$$;

create function public.employee_onboarding_decide_contract(
  p_employee uuid, p_actor uuid, p_contract uuid, p_sha text, p_kind text, p_effective_on date, p_sealed text
)
returns timestamptz
language plpgsql security invoker set search_path = ''
as $$
declare
  candidate public.employee_onboarding_contracts%rowtype;
  profile public.employee_onboarding_profiles%rowtype;
  signed boolean;
  already_approved boolean;
  saved_at timestamptz;
begin
  if not exists (select 1 from public.employee_onboarding_actor(p_actor, null) as actor where actor.role = 'admin') then
    raise exception 'administrator required';
  end if;
  -- The employee signing RPC takes the same lock.
  select * into profile from public.employee_onboarding_profiles where employee_id = p_employee for update;
  if not found then raise exception 'profile unavailable'; end if;
  select * into candidate from public.employee_onboarding_contracts
    where id = p_contract and employee_id = p_employee and document_sha256 = p_sha;
  if not found then raise exception 'contract changed'; end if;

  select recorded_at into saved_at from public.employee_onboarding_contract_decisions
    where contract_id = p_contract and kind = p_kind;
  if found then return saved_at; end if;
  if exists (select 1 from public.employee_onboarding_contract_decisions
    where contract_id = p_contract and kind in ('withdrawn', 'mutual_end')) then
    raise exception 'contract closed';
  end if;

  signed := exists (select 1 from public.employee_onboarding_acceptances where contract_id = p_contract);
  already_approved := exists (select 1 from public.employee_onboarding_contract_decisions
    where contract_id = p_contract and kind = 'approved');
  if p_kind = 'approved' then
    if not signed or candidate.planned_start_at is null or candidate.planned_start_at <= clock_timestamp()
      or candidate.identity_key <> profile.identity_key or profile.status = 'inactive'
      or exists (select 1 from public.employee_onboarding_contracts
        where employee_id = p_employee and version > candidate.version) then
      raise exception 'contract cannot be approved';
    end if;
  elsif p_kind = 'withdrawn' then
    if already_approved or (signed and candidate.planned_start_at is null) then
      raise exception 'a mutual agreement is required';
    end if;
  elsif p_kind = 'mutual_end' then
    if not signed or p_effective_on is null
      or p_effective_on < (candidate.created_at at time zone 'Europe/Stockholm')::date
      or p_effective_on > (clock_timestamp() at time zone 'Europe/Stockholm')::date then
      raise exception 'mutual agreement is missing';
    end if;
  else
    raise exception 'invalid decision';
  end if;

  insert into public.employee_onboarding_contract_decisions
    (contract_id, employee_id, actor_user_id, kind, effective_on, sealed_details)
    values (p_contract, p_employee, p_actor, p_kind, p_effective_on, p_sealed)
    returning recorded_at into saved_at;
  return saved_at;
end;
$$;

create function public.employee_onboarding_check_signature_window()
returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  if exists (select 1 from public.employee_onboarding_contracts
    where id = new.contract_id and planned_start_at <= clock_timestamp())
    or exists (select 1 from public.employee_onboarding_contract_decisions
      where contract_id = new.contract_id and kind in ('withdrawn', 'mutual_end')) then
    raise exception 'contract closed';
  end if;
  return new;
end;
$$;

create trigger employee_onboarding_check_signature_window
  before insert on public.employee_onboarding_acceptances
  for each row execute function public.employee_onboarding_check_signature_window();

revoke execute on function
  public.employee_onboarding_offer_contract(uuid, uuid, uuid, text, text, text, timestamp),
  public.employee_onboarding_decide_contract(uuid, uuid, uuid, text, text, date, text),
  public.employee_onboarding_check_signature_window()
from public, anon, authenticated;
grant execute on function
  public.employee_onboarding_offer_contract(uuid, uuid, uuid, text, text, text, timestamp),
  public.employee_onboarding_decide_contract(uuid, uuid, uuid, text, text, date, text),
  public.employee_onboarding_check_signature_window()
to service_role;
