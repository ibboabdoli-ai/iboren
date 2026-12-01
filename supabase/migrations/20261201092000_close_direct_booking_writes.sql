-- Apply only after the server-side booking writer is deployed. The API route
-- validates the request and inserts with its service-role client.
revoke all privileges on public.bookings from anon, authenticated;
grant select on public.bookings to authenticated;

drop policy if exists "Users can insert own bookings" on public.bookings;
