-- This maintenance function is called by the database scheduler, not browsers.
revoke all on function public.cleanup_expired_rate_limits() from public, anon, authenticated;
