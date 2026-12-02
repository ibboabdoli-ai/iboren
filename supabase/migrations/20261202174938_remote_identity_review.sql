alter table public.employee_onboarding_profiles add column remote_id_requested boolean not null default false;

create function public.employee_onboarding_remote_id(p_employee uuid, p_requested boolean)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  update public.employee_onboarding_profiles set remote_id_requested = p_requested, updated_at = clock_timestamp()
    where employee_id = p_employee and status <> 'inactive' and identity_verified_at is null;
  if not found then raise exception 'profile unavailable'; end if;
end;
$$;
revoke all on function public.employee_onboarding_remote_id(uuid, boolean) from public, anon, authenticated;
grant execute on function public.employee_onboarding_remote_id(uuid, boolean) to service_role;

create or replace function public.employee_onboarding_document_upload(p_employee uuid, p_actor uuid, p_id uuid, p_side text, p_mime text, p_size integer)
returns void
language plpgsql security invoker set search_path = ''
as $$
begin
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

create or replace function public.employee_onboarding_document_publish(p_employee uuid, p_actor uuid, p_id uuid)
returns uuid[]
language plpgsql security invoker set search_path = ''
as $$
declare current_side text;
declare replaced uuid[];
begin
  perform 1 from public.employee_onboarding_profiles
    where employee_id = p_employee and owner_user_id = p_actor and status <> 'inactive' and identity_verified_at is null and remote_id_requested for update;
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
