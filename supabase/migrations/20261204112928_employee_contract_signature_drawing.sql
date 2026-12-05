alter table public.employee_onboarding_acceptances
  add column sealed_signature_drawing text;

create function public.employee_onboarding_sign_contract_with_drawing(
  p_employee uuid, p_actor uuid, p_contract uuid, p_sha text, p_sealed_signer text, p_sealed_drawing text
)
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
  insert into public.employee_onboarding_acceptances(contract_id, employee_id, actor_user_id, sealed_signer, sealed_signature_drawing)
    values (p_contract, p_employee, p_actor, p_sealed_signer, p_sealed_drawing) returning accepted_at into time_signed;
  insert into public.employee_onboarding_events(employee_id, actor_user_id, action, resource_id)
    values (p_employee, p_actor, 'contract_signed', p_contract);
  return time_signed;
end;
$$;

revoke all on function public.employee_onboarding_sign_contract_with_drawing(uuid, uuid, uuid, text, text, text)
  from public, anon, authenticated;
grant execute on function public.employee_onboarding_sign_contract_with_drawing(uuid, uuid, uuid, text, text, text)
  to service_role;

-- Keep existing callers and rollback deployments on the same signing transaction.
create or replace function public.employee_onboarding_sign_contract(p_employee uuid, p_actor uuid, p_contract uuid, p_sha text, p_sealed_signer text)
returns timestamptz
language sql security invoker set search_path = ''
as $$
  select public.employee_onboarding_sign_contract_with_drawing(p_employee, p_actor, p_contract, p_sha, p_sealed_signer, null);
$$;
