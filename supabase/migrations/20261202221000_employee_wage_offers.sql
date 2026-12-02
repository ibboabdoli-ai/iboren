-- Append-only approved employee-specific schedules and the exact rate accepted for each offer.
create table public.employee_wage_versions (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id),
  effective_from date not null,
  weekday numeric(10,2) not null check (weekday > 0),
  saturday numeric(10,2) not null check (saturday > 0),
  sunday numeric(10,2) not null check (sunday > 0),
  holiday numeric(10,2) not null check (holiday > 0),
  holiday_percent numeric(5,2) not null check (holiday_percent between 12 and 100),
  pay_frequency text not null check (pay_frequency in ('weekly','monthly')),
  pay_terms text not null check (length(trim(pay_terms)) between 4 and 250),
  approved_by uuid not null,
  approved_at timestamptz not null default clock_timestamp()
);
create index employee_wage_effective on public.employee_wage_versions(employee_id,effective_from desc,approved_at desc,id desc);

create table public.assignment_wage_acceptances (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.booking_assignments(id),
  employee_id uuid not null references public.employees(id),
  wage_id uuid not null references public.employee_wage_versions(id),
  offer_updated_at timestamptz not null,
  work_date date not null,
  tier text not null check (tier in ('weekday','saturday','sunday','holiday')),
  hourly numeric(10,2) not null,
  accepted_at timestamptz not null default clock_timestamp(),
  unique (assignment_id,offer_updated_at)
);
alter table public.employee_wage_versions enable row level security;
alter table public.assignment_wage_acceptances enable row level security;
revoke all on public.employee_wage_versions, public.assignment_wage_acceptances from public, anon, authenticated, service_role;
grant select,insert on public.employee_wage_versions, public.assignment_wage_acceptances to service_role;

create function public.accept_waged_offer(p_assignment uuid,p_employee uuid,p_updated timestamptz,p_version uuid,p_date date,p_tier text,p_note text)
returns setof public.booking_assignments language plpgsql security invoker set search_path='' as $$
declare offer public.booking_assignments; wage public.employee_wage_versions; rate numeric;
begin
  select * into offer from public.booking_assignments
    where id=p_assignment and employee_id=p_employee and status='assigned' and updated_at=p_updated for update;
  if not found then raise exception 'Offer changed'; end if;
  perform 1 from public.bookings where id=offer.booking_id and preferred_date=p_date
    and coalesce(status,'new') not in ('cancelled','completed') for share;
  if not found then raise exception 'Booking changed'; end if;
  select * into wage from public.employee_wage_versions where employee_id=p_employee and effective_from<=p_date
    order by effective_from desc,approved_at desc,id desc limit 1;
  if wage.id is null or wage.id is distinct from p_version then raise exception 'Wage terms changed'; end if;
  rate := case p_tier when 'weekday' then wage.weekday when 'saturday' then wage.saturday when 'sunday' then wage.sunday when 'holiday' then wage.holiday end;
  insert into public.assignment_wage_acceptances(assignment_id,employee_id,wage_id,offer_updated_at,work_date,tier,hourly)
    values (offer.id,p_employee,wage.id,offer.updated_at,p_date,p_tier,rate);
  return query update public.booking_assignments set status='accepted',note=coalesce(p_note,note),updated_at=clock_timestamp()
    where id=offer.id returning *;
end;
$$;
revoke all on function public.accept_waged_offer(uuid,uuid,timestamptz,uuid,date,text,text) from public, anon, authenticated;
grant execute on function public.accept_waged_offer(uuid,uuid,timestamptz,uuid,date,text,text) to service_role;
