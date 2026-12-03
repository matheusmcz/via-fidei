// @vitest-environment node
import { createServerClient } from "@supabase/ssr";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { updateSession } from "./middleware";

vi.mock("@supabase/ssr", () => ({ createServerClient: vi.fn() }));

const SUPABASE_URL = "https://projeto-de-teste.supabase.co";
const AUTH_COOKIE = "sb-projeto-de-teste-auth-token";
const USER_ID = "5d2e8f1a-3c4b-4a6d-8e9f-7b1c2d3e4f5a";

/** Cookie que o `auth-js` manda gravar ao renovar o token. */
interface CookieToSet {
  name: string;
  value: string;
  options?: Record<string, unknown>;
}

/** O que o middleware entrega ao `createServerClient` em `cookies`. */
interface CookieHandlers {
  getAll(): { name: string; value: string }[];
  setAll(cookies: CookieToSet[]): void;
}

/** Os três resultados possíveis de `auth.getClaims()`. */
type ClaimsResult =
  | { data: { claims: { sub: string } }; error: null }
  | { data: null; error: { message: string } }
  | { data: null; error: null };

/** Logado, JWT conferido pela chave pública (nenhuma ida ao Auth). */
const SIGNED_IN: ClaimsResult = {
  data: { claims: { sub: USER_ID } },
  error: null,
};
/** Sem cookie de sessão: `data` e `error` nulos, sem chamada de rede. */
const ANONYMOUS: ClaimsResult = { data: null, error: null };
/**
 * Refresh token recusado pelo Auth (sessão encerrada ou expirada). É o mesmo
 * caminho de um `AuthRetryableFetchError` (projeto pausado, Auth fora do ar).
 */
const REFRESH_FAILED: ClaimsResult = {
  data: null,
  error: { message: "Invalid Refresh Token" },
};

/** Simula o `getClaims()` **lançando**, como o `auth-js` faz fora do AuthError. */
interface ClaimsRejection {
  reject: unknown;
}

let cookieHandlers: CookieHandlers | undefined;

/** Os handlers do middleware; ausentes, o cliente nem foi criado. */
function handlers(): CookieHandlers {
  if (!cookieHandlers) throw new Error("createServerClient não foi chamado");
  return cookieHandlers;
}

/**
 * Cliente simulado: só o `auth` que o middleware usa. `getClaims()` grava os
 * cookies recebidos antes de responder, como o `auth-js` faz quando a chamada
 * renova o token; `getUser()` existe apenas para provar que **não** é chamado.
 */
function mockServerClient(
  result: ClaimsResult | ClaimsRejection,
  refreshedCookies: CookieToSet[] = [],
) {
  const auth = {
    getClaims: vi.fn(async () => {
      if (refreshedCookies.length > 0) handlers().setAll(refreshedCookies);
      if ("reject" in result) throw result.reject;
      return result;
    }),
    getUser: vi.fn(async () => ({ data: { user: null }, error: null })),
  };

  vi.mocked(createServerClient).mockImplementation((_url, _key, options) => {
    cookieHandlers = options.cookies as unknown as CookieHandlers;
    return { auth } as unknown as ReturnType<typeof createServerClient>;
  });

  return auth;
}

function requestTo(path: string, cookie?: string) {
  return new NextRequest(`http://localhost:3215${path}`, {
    headers: cookie ? { cookie } : undefined,
  });
}

describe("updateSession (VF-086)", () => {
  let consoleError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE_URL);
    vi.stubEnv(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      "chave-publica-de-teste",
    );
    cookieHandlers = undefined;
    consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("confere o JWT com getClaims, sem consultar o Auth com getUser", async () => {
    const auth = mockServerClient(SIGNED_IN);

    await updateSession(requestTo("/admin", `${AUTH_COOKIE}=jwt-valido`));

    expect(auth.getClaims).toHaveBeenCalledTimes(1);
    expect(auth.getUser).not.toHaveBeenCalled();
  });

  it("entrega ao cliente os cookies da requisição", async () => {
    mockServerClient(SIGNED_IN);

    await updateSession(requestTo("/admin", `${AUTH_COOKIE}=jwt-valido`));

    expect(handlers().getAll()).toEqual(
      expect.arrayContaining([{ name: AUTH_COOKIE, value: "jwt-valido" }]),
    );
  });

  it("repassa à resposta e à requisição os cookies do token renovado", async () => {
    mockServerClient(SIGNED_IN, [
      { name: AUTH_COOKIE, value: "jwt-novo", options: { path: "/" } },
    ]);

    const request = requestTo("/admin", `${AUTH_COOKIE}=jwt-antigo`);
    const response = await updateSession(request);

    // Resposta: o navegador recebe o token novo.
    expect(response.cookies.get(AUTH_COOKIE)?.value).toBe("jwt-novo");
    // Requisição: a rota adiante já lê o token novo, não o que expirou.
    expect(request.cookies.get(AUTH_COOKIE)?.value).toBe("jwt-novo");
  });

  it("não registra erro nem consulta o Auth para visitante anônimo", async () => {
    const auth = mockServerClient(ANONYMOUS);

    await updateSession(requestTo("/admin"));

    expect(auth.getUser).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("registra o motivo quando a sessão não pode ser renovada", async () => {
    mockServerClient(REFRESH_FAILED);

    const response = await updateSession(
      requestTo("/admin", `${AUTH_COOKIE}=jwt-expirado`),
    );

    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(String(consoleError.mock.calls[0]?.[0])).toContain(
      "Invalid Refresh Token",
    );
    // A requisição segue: quem barra o acesso é a rota, não o middleware.
    expect(response.status).toBe(200);
  });

  // `getClaims()` embrulha em `error` só o que é `AuthError` e relança o resto:
  // `Error("JWT has expired")` do `validateExp` (relógio do aparelho
  // adiantado), `Error("Invalid alg claim")` e a `DOMException` do WebCrypto.
  // Nada disso pode virar 500 em `/admin` nem em `/login`.
  it("não derruba a requisição quando getClaims lança", async () => {
    mockServerClient({ reject: new Error("JWT has expired") });

    const response = await updateSession(
      requestTo("/admin", `${AUTH_COOKIE}=jwt-do-futuro`),
    );

    expect(response.status).toBe(200);
    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(String(consoleError.mock.calls[0]?.[0])).toContain(
      "JWT has expired",
    );
  });

  it("registra o motivo mesmo quando o que é lançado não é um Error", async () => {
    mockServerClient({ reject: "falha sem Error" });

    const response = await updateSession(
      requestTo("/login", `${AUTH_COOKIE}=jwt-estranho`),
    );

    expect(response.status).toBe(200);
    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(String(consoleError.mock.calls[0]?.[0])).toContain(
      "falha sem Error",
    );
  });
});
