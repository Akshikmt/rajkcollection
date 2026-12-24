import { createClient, type User } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./config";
import { createSupabaseServerClient } from "./server";

/**
 * Trusted server-only Supabase admin client (bypasses RLS via service_role).
 * NEVER import this file inside client components.
 */
export function createSupabaseAdminClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or server-side SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  return createClient(SUPABASE_URL, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Verifies the active session via supabase.auth.getUser() (server-verified JWT)
 * and confirms administrator authorization via app_metadata.role or public.admin_users.
 */
export async function getVerifiedAdminUser(): Promise<User | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;

    const appRole = user.app_metadata?.role;
    if (appRole === "admin") {
      return user;
    }

    const admin = createSupabaseAdminClient();
    const { data: adminRow, error: adminErr } = await admin
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!adminErr && adminRow?.user_id) {
      return user;
    }

    return null;
  } catch {
    return null;
  }
}
