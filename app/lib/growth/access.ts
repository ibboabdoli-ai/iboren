import type { SupabaseClient } from '@supabase/supabase-js';
// Every request verifies the token remotely, then reads roles by immutable user ID.
export async function verifyGrowthAdmin(client: SupabaseClient | null, authorization: string | null) {
  if (!client) return { status: 503 as const, userId: null };
  const token = authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token || token.length > 8000) return { status: 401 as const, userId: null };
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user?.id) return { status: 401 as const, userId: null };
  const roles = await client.from('user_roles').select('id').eq('user_id', data.user.id).eq('role', 'admin').eq('active', true).maybeSingle();
  if (roles.error || !roles.data) return { status: 403 as const, userId: null };
  return { status: 200 as const, userId: data.user.id };
}
