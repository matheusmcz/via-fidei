// @vitest-environment node
import { PROFILE_UNAVAILABLE_MESSAGE } from "@/features/auth/access";
import { createClient } from "@/lib/supabase/server";
import {
  createFakeSupabaseClient,
  ok,
  type FakeSupabaseOptions,
} from "@/tests/fixtures/supabase";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ACCESS_DENIED_MESSAGE,
  checkAdminRouteAccess,
  NOT_AUTHENTICATED_MESSAGE,
  requireAdmin,
} from "./admin-access";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const USER_ID = "0b9a8c7d-6e5f-4a3b-9c2d-1e0f9a8b7c6d";

/** Erro do `getUser()` quando a rede ou o Auth falha (não é "sem sessão"). */
const AUTH_UNREACHABLE = {
  name: "AuthRetryableFetchError",
  message: "fetch failed",
};
const PROFILE_UNREADABLE = { message: "projeto pausado" };

function mockServerClient(options: FakeSupabaseOptions) {
  const client = createFakeSupabaseClient(options);
  vi.mocked(createClient).mockResolvedValue(
    client as unknown as Awaited<ReturnType<typeof createClient>>,
  );
  return client;
}

function signedInAs(role: "admin" | "editor", isActive: boolean) {
  return mockServerClient({
    user: { id: USER_ID },
    responses: { profiles: ok({ role, is_active: isActive }) },
  });
}

describe("checkAdminRouteAccess", () => {
  beforeEach(() => {
    vi.mocked(createClient).mockReset();
  });

  it("manda visitante para o login", async () => {
    mockServerClient({ user: null });

    await expect(checkAdminRouteAccess()).resolves.toBe("anonymous");
  });

  it("libera admin ativo", async () => {
    signedInAs("admin", true);

    await expect(checkAdminRouteAccess()).resolves.toBe("granted");
  });

  it("recusa editor ativo", async () => {
    signedInAs("editor", true);

    await expect(checkAdminRouteAccess()).resolves.toBe("denied");
  });

  it("recusa admin desativado", async () => {
    signedInAs("admin", false);

    await expect(checkAdminRouteAccess()).resolves.toBe("denied");
  });

  it("recusa quem está logado sem perfil", async () => {
    mockServerClient({ user: { id: USER_ID }, responses: { profiles: ok(null) } });

    await expect(checkAdminRouteAccess()).resolves.toBe("denied");
  });

  it("lança quando não consegue ler o perfil, em vez de recusar", async () => {
    mockServerClient({
      user: { id: USER_ID },
      responses: { profiles: { data: null, error: PROFILE_UNREADABLE } },
    });

    await expect(checkAdminRouteAccess()).rejects.toMatchObject(
      PROFILE_UNREADABLE,
    );
  });

  it("lança quando o Auth não responde, em vez de tratar como visitante", async () => {
    mockServerClient({ user: null, userError: AUTH_UNREACHABLE });

    await expect(checkAdminRouteAccess()).rejects.toMatchObject(
      AUTH_UNREACHABLE,
    );
  });

  it("trata sessão ausente ou inválida como visitante", async () => {
    mockServerClient({
      user: null,
      userError: { name: "AuthSessionMissingError", message: "Auth session missing!" },
    });

    await expect(checkAdminRouteAccess()).resolves.toBe("anonymous");
  });
});

describe("requireAdmin", () => {
  beforeEach(() => {
    vi.mocked(createClient).mockReset();
  });

  it("devolve o cliente da sessão para admin ativo", async () => {
    signedInAs("admin", true);

    await expect(requireAdmin()).resolves.toHaveProperty("supabase");
  });

  it("recusa quem não está logado", async () => {
    mockServerClient({ user: null });

    await expect(requireAdmin()).resolves.toEqual({
      error: NOT_AUTHENTICATED_MESSAGE,
    });
  });

  it("recusa editor ativo e admin desativado", async () => {
    signedInAs("editor", true);
    await expect(requireAdmin()).resolves.toEqual({
      error: ACCESS_DENIED_MESSAGE,
    });

    signedInAs("admin", false);
    await expect(requireAdmin()).resolves.toEqual({
      error: ACCESS_DENIED_MESSAGE,
    });
  });

  it("avisa que o perfil não carregou, em vez de dizer que o acesso foi negado", async () => {
    mockServerClient({
      user: { id: USER_ID },
      responses: { profiles: { data: null, error: PROFILE_UNREADABLE } },
    });

    await expect(requireAdmin()).resolves.toEqual({
      error: PROFILE_UNAVAILABLE_MESSAGE,
    });
  });

  it("avisa que o perfil não carregou quando o Auth não responde", async () => {
    mockServerClient({ user: null, userError: AUTH_UNREACHABLE });

    await expect(requireAdmin()).resolves.toEqual({
      error: PROFILE_UNAVAILABLE_MESSAGE,
    });
  });
});
