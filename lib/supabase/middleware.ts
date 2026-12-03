import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { getSupabasePublishableKey, getSupabaseUrl } from "./env";

/**
 * Renova a sessão do Supabase e devolve a resposta com os cookies atualizados.
 *
 * Roda só nas rotas do `matcher` em [`middleware.ts`](../../middleware.ts) —
 * as que leem a sessão no servidor (`/admin/*` e `/login`).
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    getSupabaseUrl(),
    getSupabasePublishableKey(),
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Renova a sessão — **não** remover esta chamada.
  const problem = await refreshSession(supabase);

  // A renovação falhou: sessão encerrada, refresh token recusado, Auth fora do
  // ar, relógio dessincronizado. A requisição segue, e a rota decide o que
  // fazer com um usuário sem sessão; o motivo fica no log do servidor.
  if (problem) {
    console.error(
      `Via Fidei: sessão não renovada em ${request.nextUrl.pathname}. ${problem}`
    );
  }

  return supabaseResponse;
}

type SupabaseServerClient = ReturnType<typeof createServerClient>;

/**
 * Renova a sessão guardada nos cookies. Devolve o motivo quando não dá, ou
 * `null` quando deu certo — inclusive para visitante anônimo, que não tem
 * sessão a renovar (`data` e `error` nulos).
 *
 * Usa `getClaims()` no lugar de `getUser()` (VF-086): ele lê a sessão do cookie
 * (renovando o token pelo refresh token quando está perto de expirar, o que
 * dispara o `setAll` de quem chamou) e confere a assinatura do JWT
 * **localmente**, com a chave pública do `/.well-known/jwks.json`. O projeto
 * assina com chave assimétrica (ES256, conferido em 03/12/2026), então não há
 * ida ao Auth a cada navegação; o JWKS fica em cache por 10 min (`JWKS_TTL` do
 * `auth-js`, global por `storageKey` dentro de cada processo ou isolate). Com
 * chave simétrica o `auth-js` volta sozinho a chamar `getUser()` — mais lento,
 * nunca incorreto.
 *
 * O `try` não é decoração: o `getClaims()` embrulha em `error` só o que é
 * `AuthError` e **relança** o resto — `Error("JWT has expired")` do
 * `validateExp` (acontece com o relógio do aparelho adiantado, porque o
 * `expires_at` do cookie é calculado por quem renovou), `Error("Invalid alg
 * claim")` de uma chave de outro tipo e a `DOMException` do WebCrypto. Nenhum
 * deles pode virar 500 em `/admin` ou `/login`: o middleware não decide acesso.
 *
 * A **permissão** continua sendo decidida com `getUser()` em
 * `app/admin/layout.tsx` e nas Server Actions: só o Auth sabe que a sessão foi
 * encerrada ou o usuário desativado antes de o JWT expirar. O middleware apenas
 * mantém o cookie fresco e não barra ninguém.
 */
async function refreshSession(
  supabase: SupabaseServerClient
): Promise<string | null> {
  try {
    const { error } = await supabase.auth.getClaims();
    return error?.message ?? null;
  } catch (cause) {
    return cause instanceof Error ? cause.message : String(cause);
  }
}
