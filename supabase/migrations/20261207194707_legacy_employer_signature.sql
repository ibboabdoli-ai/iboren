-- Record employer signatures on existing employee-signed contracts using the decision timestamp.
-- Contracts with a planned start retain their existing signing deadline.
create or replace function public.employee_onboarding_decide_contract(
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
    if not signed
      or (candidate.planned_start_at is not null and candidate.planned_start_at <= clock_timestamp())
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
