-- Supabase's default table grants also include TRUNCATE, REFERENCES and TRIGGER.
revoke all privileges on public.time_entries from anon, authenticated;
