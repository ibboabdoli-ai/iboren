-- Supabase default privileges can grant service_role direct writes on new tables.
-- Keep every application write behind the role-checked, revisioned audit function.
revoke all on public.growth_documents,public.growth_history from service_role;
revoke all on sequence public.growth_history_id_seq from service_role;
grant select on public.growth_documents,public.growth_history to service_role;
