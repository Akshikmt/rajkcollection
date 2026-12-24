import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import {
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
  assertPublicSupabaseEnv,
} from "./config";

/**
 * Request-scoped SSR Supabase client wired to Next.js cookies.
 */
export async function createSupabaseServerClient() {
  assertPublicSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot mutate cookies during render; proxy.ts handles refresh.
        }
      },
    },
  });
}

/**
 * Cookie-free public Supabase client safe inside unstable_cache / SSG / ISR.
 */
export function createPublicSupabaseClient() {
  assertPublicSupabaseEnv();
  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
