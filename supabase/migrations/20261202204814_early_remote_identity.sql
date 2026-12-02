-- A case can be opened for remote review before the employee submits personal details.
alter table public.employee_onboarding_profiles
  alter column sealed_profile drop not null,
  alter column identity_key drop not null,
  alter column owner_user_id drop not null,
  add constraint employee_onboarding_profile_completeness check (
    (sealed_profile is not null and identity_key is not null and owner_user_id is not null)
    or (sealed_profile is null and identity_key is null and status = 'onboarding' and identity_verified_at is null)
  );

create or replace function public.employee_onboarding_remote_id(p_employee uuid, p_requested boolean)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_requested then
    insert into public.employee_onboarding_profiles as p (employee_id, owner_user_id, remote_id_requested)
      select e.id, e.user_id, true from public.employees e
      where e.id = p_employee and e.role = 'cleaner' and e.active
    on conflict (employee_id) do update
      set remote_id_requested = true, owner_user_id = coalesce(p.owner_user_id, excluded.owner_user_id),
          updated_at = clock_timestamp()
      where p.status <> 'inactive' and p.identity_verified_at is null
        and (excluded.owner_user_id is null or p.owner_user_id is null or p.owner_user_id = excluded.owner_user_id);
    if not found then raise exception 'employee unavailable'; end if;
  else
    update public.employee_onboarding_profiles set remote_id_requested = false, updated_at = clock_timestamp()
      where employee_id = p_employee;
  end if;
end;
$$;

create or replace function public.employee_onboarding_save_profile(p_employee uuid, p_actor uuid, p_sealed text, p_identity text)
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  if p_actor is null or p_sealed is null or p_identity is null then raise exception 'profile unavailable'; end if;
  insert into public.employee_onboarding_profiles as current_profile
    (employee_id, owner_user_id, sealed_profile, identity_key)
    values (p_employee, p_actor, p_sealed, p_identity)
  on conflict (employee_id) do update
    set owner_user_id = excluded.owner_user_id, sealed_profile = excluded.sealed_profile,
        identity_verified_at = case when current_profile.identity_key = excluded.identity_key then current_profile.identity_verified_at end,
        identity_method = case when current_profile.identity_key = excluded.identity_key then current_profile.identity_method end,
        identity_key = excluded.identity_key,
        updated_at = clock_timestamp()
    where (current_profile.owner_user_id is null or current_profile.owner_user_id = p_actor) and current_profile.status <> 'inactive';
  if not found then raise exception 'profile unavailable'; end if;
  insert into public.employee_onboarding_events(employee_id, actor_user_id, action)
    values (p_employee, p_actor, 'profile_saved');
end;
$$;

create or replace function public.employee_onboarding_document_upload(p_employee uuid, p_actor uuid, p_id uuid, p_side text, p_mime text, p_size integer)
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  -- Legacy employees can still have an unbound employee record on their first authenticated visit.
  update public.employee_onboarding_profiles set owner_user_id = p_actor
    where employee_id = p_employee and owner_user_id is null and remote_id_requested;
  perform 1 from public.employee_onboarding_profiles
    where employee_id = p_employee and owner_user_id = p_actor and status <> 'inactive' and identity_verified_at is null and remote_id_requested for update;
  if not found then raise exception 'profile unavailable'; end if;
  if (select count(*) from public.employee_onboarding_documents where employee_id = p_employee and upload_valid_until > clock_timestamp()) >= 8
  then raise exception 'too many upload attempts'; end if;
  update public.employee_onboarding_documents set state = 'purge'
    where employee_id = p_employee and side = p_side and state = 'pending';
  insert into public.employee_onboarding_documents(id, employee_id, side, mime_type, size_bytes)
    values (p_id, p_employee, p_side, p_mime, p_size);
end;
$$;
