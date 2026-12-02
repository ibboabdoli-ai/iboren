create function public.admin_search_bookings(term text, before_time timestamptz, before_id uuid)
returns setof public.bookings
language sql stable security invoker set search_path = '' as $$
  select r.* from public.bookings r
  where (before_id is null
    or (r.created_at is null and (before_time is not null or r.id < before_id))
    or (r.created_at, r.id) < (before_time, before_id))
    and length(btrim(term)) > 0
    and strpos(lower(concat_ws(' ', r.booking_number, r.id, r.service, r.area, r.address,
      r.customer_name, r.customer_email, r.customer_phone, r.preferred_date, r.frequency,
      r.time_window, r.notes, r.admin_notes, case r.status when 'cancelled' then 'Avbokad' when 'confirmed' then 'Bekräftad' when 'completed' then 'Klar' else 'Ny' end)),
      lower(btrim(term))) > 0
  order by r.created_at desc nulls last, r.id desc
  limit 201;
$$;

revoke all on function public.admin_search_bookings(text, timestamptz, uuid) from public, anon, authenticated;
grant execute on function public.admin_search_bookings(text, timestamptz, uuid) to service_role;

create function public.admin_search_public_booking_requests(term text, before_time timestamptz, before_id uuid)
returns setof public.public_booking_requests
language sql stable security invoker set search_path = '' as $$
  select r.* from public.public_booking_requests r
  where (before_time is null or (r.created_at, r.id) < (before_time, before_id))
    and length(btrim(term)) > 0
    and strpos(lower(concat_ws(' ', r.booking_number, r.id, r.external_id, r.converted_booking_id, r.service, r.area, r.address,
      r.customer_name, r.customer_email, r.customer_phone, r.preferred_date, r.frequency,
      r.time_window, r.notes, r.admin_notes, case r.status when 'reviewed' then 'Granskad' when 'rejected' then 'Avvisad' when 'converted' then 'Konverterad' else 'Ny' end)),
      lower(btrim(term))) > 0
  order by r.created_at desc, r.id desc
  limit 201;
$$;

revoke all on function public.admin_search_public_booking_requests(text, timestamptz, uuid) from public, anon, authenticated;
grant execute on function public.admin_search_public_booking_requests(text, timestamptz, uuid) to service_role;
