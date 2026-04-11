import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import type { SupabaseClient, User } from "@supabase/supabase-js";

export async function getSupabaseUserInRouteHandler(): Promise<{
  supabase: SupabaseClient;
  user: User | null;
}> {
  const cookieStore = cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        },
      },
    },
  );
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}
