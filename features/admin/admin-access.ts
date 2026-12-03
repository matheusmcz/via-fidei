import "server-only";
import {
  isActiveAdmin,
  PROFILE_UNAVAILABLE_MESSAGE,
  type ProfileAccess,
} from "@/features/auth/access";
import { createClient, type ServerSupabaseClient } from "@/lib/supabase/server";

/**
 * Checagem de admin no servidor, única para as rotas `/admin/*` e para as
 * Server Actions de gestão de editores. A regra em si é a função pura
 * `isActiveAdmin` (`features/auth/access.ts`); aqui fica só a leitura da
 * sessão e do perfil. A permissão real continua no RLS.
 */

/** Acesso de uma Server Action: o cliente da sessão, ou a mensagem da recusa. */
export type AdminAccess = { supabase: ServerSupabaseClient } | { error: string };

/** Destino de quem abre uma rota `/admin/*`. */
export type AdminRouteAccess = "anonymous" | "denied" | "granted";

export const NOT_AUTHENTICATED_MESSAGE = "Não autenticado";
export const ACCESS_DENIED_MESSAGE = "Acesso negado";

/** Erro do Supabase, no mínimo que estas funções precisam saber dele. */
interface SupabaseErrorLike {
  message: string;
  name?: string;
  status?: number;
}

interface SignedInProfile {
  /** `false` quando não há sessão utilizável. */
  signedIn: boolean;
  profile: ProfileAccess | null;
  /** Falha de infraestrutura; nunca deve ser lida como "não é admin" (VF-030). */
  error: SupabaseErrorLike | null;
}

/**
 * Separa "não há sessão" de "o Auth não respondeu". Token ausente, expirado ou
 * inválido é visitante, e vai para o `/login`; rede caída ou Auth fora do ar é
 * falha de infraestrutura. O `AuthRetryableFetchError` do supabase-js é
 * reconhecido pelo nome porque a biblioteca não exporta a classe pelo
 * `@supabase/supabase-js`. Se um dia o nome mudar, o erro volta a ser tratado
 * como visitante — o mesmo comportamento de antes do VF-091, que falha para o
 * lado seguro.
 */
function isInfrastructureError(error: SupabaseErrorLike | null): boolean {
  if (!error) return false;
  if (error.name === "AuthRetryableFetchError") return true;
  return typeof error.status === "number" && error.status >= 500;
}

/**
 * Sessão e perfil de quem está logado. A falha ao ler o perfil volta separada,
 * para quem chama decidir: mensagem na action, erro na página.
 */
async function readSignedInProfile(
  supabase: ServerSupabaseClient,
): Promise<SignedInProfile> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      signedIn: false,
      profile: null,
      error: isInfrastructureError(userError) ? userError : null,
    };
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle<ProfileAccess>();

  return { signedIn: true, profile: profile ?? null, error: error ?? null };
}

/**
 * Exige admin ativo em uma Server Action e devolve o cliente da sessão (as
 * gravações passam pelo RLS e ficam registradas na auditoria com o autor).
 */
export async function requireAdmin(): Promise<AdminAccess> {
  const supabase = await createClient();
  const { signedIn, profile, error } = await readSignedInProfile(supabase);

  if (error) {
    return { error: PROFILE_UNAVAILABLE_MESSAGE };
  }
  if (!signedIn) {
    return { error: NOT_AUTHENTICATED_MESSAGE };
  }
  if (!isActiveAdmin(profile)) {
    return { error: ACCESS_DENIED_MESSAGE };
  }

  return { supabase };
}

/**
 * Acesso a uma rota `/admin/*`: sem sessão vai para `/login`, quem não é admin
 * ativo vai para `/`. Falha de infraestrutura **lança**: uma indisponibilidade
 * do Supabase não pode ser apresentada como sessão encerrada nem como falta de
 * permissão.
 */
export async function checkAdminRouteAccess(): Promise<AdminRouteAccess> {
  const supabase = await createClient();
  const { signedIn, profile, error } = await readSignedInProfile(supabase);

  if (error) throw error;
  if (!signedIn) return "anonymous";

  return isActiveAdmin(profile) ? "granted" : "denied";
}
