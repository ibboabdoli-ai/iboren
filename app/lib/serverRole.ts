import type { SupabaseClient } from "@supabase/supabase-js";

/** Use only after auth.getUser(token) has verified the caller. */
export async function isActiveAdmin(client: SupabaseClient, userId: string): Promise<boolean> {
  if (!userId) return false;
  const { data, error } = await client
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("role", "admin")
    .eq("active", true)
    .maybeSingle();
  if (error) return false;
  return Boolean(data);
}
