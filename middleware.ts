import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

/**
 * Só as rotas cujo código de servidor usa o cliente com cookies (VF-086):
 *
 * - `/admin/:path*` — o layout lê a sessão (`getUser()`) e as Server Actions do
 *   admin são enviadas para a própria URL da página. O padrão cobre `/admin`
 *   em si (`:path*` aceita zero segmentos) e as variantes de prefetch
 *   (`.rsc`, `_next/data`), como mostra o `middleware-manifest.json` do build;
 * - `/login` — a Server Action de login e o `signOut` de perfil recusado.
 *
 * As páginas públicas (`/`, `/clero`, `/igreja/*`) leem o Supabase com o
 * cliente sem cookies (`createPublicClient()`), então não precisam de sessão
 * renovada no servidor. Para quem está logado nelas, quem mantém o cookie
 * fresco é o `supabase-js` do navegador (`autoRefreshToken`, carregado pelo
 * `AuthProvider` quando o cookie existe); uma Server Action futura nessas
 * rotas também renova a sessão por conta própria, porque Server Action pode
 * gravar cookies — o que um Server Component não pode, e é justamente por isso
 * que o middleware segue cobrindo as rotas acima.
 *
 * Os cabeçalhos de segurança não dependem daqui: são fixos por build, em
 * `headers()` do `next.config.ts` (VF-081).
 */
export const config = {
  matcher: ["/admin/:path*", "/login"],
};
