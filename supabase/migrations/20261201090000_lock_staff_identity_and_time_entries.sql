-- Restrict staff data to immutable auth IDs and close direct time entry access.
-- All existing active staff and role rows were linked to verified auth users before applying.
revoke select, insert, update, delete on public.time_entries from anon, authenticated;
drop policy if exists "time_entries_select_own_or_staff" on public.time_entries;
drop policy if exists "time_entries_insert_service" on public.time_entries;
drop policy if exists "time_entries_update_service" on public.time_entries;

create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select ur.role
  from public.user_roles ur
  where ur.active = true
    and ur.user_id = auth.uid()
  limit 1
$$;

-- user_roles policies
drop policy if exists "Users can read their own role" on public.user_roles;
create policy "Users can read their own role"
  on public.user_roles for select
  using (
    user_id = auth.uid()
    or public.has_internal_role(array['admin', 'supervisor'])
  );

drop policy if exists "Admins can manage roles" on public.user_roles;
create policy "Admins can manage roles"
  on public.user_roles for all
  using (public.has_internal_role(array['admin']))
  with check (public.has_internal_role(array['admin']));

-- employees policies
drop policy if exists "Employees can read own employee row and managers can read all" on public.employees;
create policy "Employees can read own employee row and managers can read all"
  on public.employees for select
  using (
    user_id = auth.uid()
    or public.has_internal_role(array['admin', 'supervisor'])
  );

drop policy if exists "Admins and supervisors can manage employees" on public.employees;
create policy "Admins and supervisors can manage employees"
  on public.employees for all
  using (public.has_internal_role(array['admin', 'supervisor']))
  with check (public.has_internal_role(array['admin', 'supervisor']));
-- employee_availability policies
drop policy if exists "Employees and managers can read availability" on public.employee_availability;
create policy "Employees and managers can read availability"
  on public.employee_availability for select
  using (
    public.has_internal_role(array['admin', 'supervisor'])
    or employee_id in (
      select e.id from public.employees e
      where e.user_id = auth.uid()
    )
  );

drop policy if exists "Employees can manage own availability and managers can manage all" on public.employee_availability;
create policy "Employees can manage own availability and managers can manage all"
  on public.employee_availability for all
  using (
    public.has_internal_role(array['admin', 'supervisor'])
    or employee_id in (
      select e.id from public.employees e
      where e.user_id = auth.uid()
    )
  )
  with check (
    public.has_internal_role(array['admin', 'supervisor'])
    or employee_id in (
      select e.id from public.employees e
      where e.user_id = auth.uid()
    )
  );

-- employee_skills policies
drop policy if exists "Employees and managers can read skills" on public.employee_skills;
create policy "Employees and managers can read skills"
  on public.employee_skills for select
  using (
    public.has_internal_role(array['admin', 'supervisor'])
    or employee_id in (
      select e.id from public.employees e
      where e.user_id = auth.uid()
    )
  );

drop policy if exists "Employees can manage own skills and managers can manage all" on public.employee_skills;
create policy "Employees can manage own skills and managers can manage all"
  on public.employee_skills for all
  using (
    public.has_internal_role(array['admin', 'supervisor'])
    or employee_id in (
      select e.id from public.employees e
      where e.user_id = auth.uid()
    )
  )
  with check (
    public.has_internal_role(array['admin', 'supervisor'])
    or employee_id in (
      select e.id from public.employees e
      where e.user_id = auth.uid()
    )
  );

-- employee_areas policies
drop policy if exists "Employees and managers can read areas" on public.employee_areas;
create policy "Employees and managers can read areas"
  on public.employee_areas for select
  using (
    public.has_internal_role(array['admin', 'supervisor'])
    or employee_id in (
      select e.id from public.employees e
      where e.user_id = auth.uid()
    )
  );

drop policy if exists "Employees can manage own areas and managers can manage all" on public.employee_areas;
create policy "Employees can manage own areas and managers can manage all"
  on public.employee_areas for all
  using (
    public.has_internal_role(array['admin', 'supervisor'])
    or employee_id in (
      select e.id from public.employees e
      where e.user_id = auth.uid()
    )
  )
  with check (
    public.has_internal_role(array['admin', 'supervisor'])
    or employee_id in (
      select e.id from public.employees e
      where e.user_id = auth.uid()
    )
  );

-- booking_assignments policies
drop policy if exists "Managers can read all assignments and employees can read own assignments" on public.booking_assignments;
create policy "Managers can read all assignments and employees can read own assignments"
  on public.booking_assignments for select
  using (
    public.has_internal_role(array['admin', 'supervisor'])
    or employee_id in (
      select e.id from public.employees e
      where e.user_id = auth.uid()
    )
  );

drop policy if exists "Managers can create and update assignments" on public.booking_assignments;
create policy "Managers can create and update assignments"
  on public.booking_assignments for all
  using (public.has_internal_role(array['admin', 'supervisor']))
  with check (public.has_internal_role(array['admin', 'supervisor']));
