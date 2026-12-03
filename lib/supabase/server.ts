import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabasePublishableKey, getSupabaseUrl } from "./env";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    getSupabaseUrl(),
    getSupabasePublishableKey(),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component não pode gravar cookies. Ignorar só é seguro nas
            // rotas do `matcher` de `middleware.ts` (`/admin/:path*`, `/login`),
            // onde o middleware já renovou a sessão antes da renderização —
            // ver a regra em `.claude/rules/architecture.md` (VF-086).
          }
        },
      },
    }
  );
}
