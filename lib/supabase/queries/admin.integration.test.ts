// @vitest-environment node
import { createClient } from "@/lib/supabase/server";
import {
  callsTo,
  createFakeSupabaseClient,
  ok,
  okCount,
  type FakeTableResponses,
} from "@/tests/fixtures/supabase";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getAdminCounts,
  getChurchOptions,
  getEditorById,
  getEditorChurchIds,
  getEditors,
} from "./admin";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

const EDITOR_ID = "5d2e8f1a-3c4b-4a6d-8e9f-7b1c2d3e4f5a";
const CHURCH_A = "3f1c2b7e-8d4a-4f6b-9a2c-1e5d7f8a9b0c";
const CHURCH_B = "a7e9d1c3-5b2f-4e8a-b6d4-0c9f8e7d6a5b";

const SUPABASE_DOWN = { message: "projeto pausado" };

function mockServerClient(responses: FakeTableResponses) {
  const client = createFakeSupabaseClient({ responses });
  vi.mocked(createClient).mockResolvedValue(
    client as unknown as Awaited<ReturnType<typeof createClient>>,
  );
  return client;
}

/** Linha de `profiles` de um editor, como a consulta a devolve. */
function editorRow(overrides: Record<string, unknown> = {}) {
  return {
    id: EDITOR_ID,
    name: "Maria das Graças",
    email: "maria@example.com",
    is_active: true,
    created_at: "2025-03-10T12:00:00.000Z",
    editor_churches: [],
    ...overrides,
  };
}

describe("getAdminCounts", () => {
  beforeEach(() => {
    vi.mocked(createClient).mockReset();
  });

  it("conta igrejas, editores e clérigos", async () => {
    const client = mockServerClient({
      churches: okCount(42),
      profiles: okCount(3),
      clergy: okCount(17),
    });

    await expect(getAdminCounts()).resolves.toEqual({
      churches: 42,
      editors: 3,
      clergy: 17,
    });
    expect(callsTo(client, "profiles", "eq")).toEqual([["role", "editor"]]);
  });

  it("lança o erro do Supabase em vez de mostrar contagem zero", async () => {
    mockServerClient({
      churches: { data: null, error: SUPABASE_DOWN },
      profiles: okCount(3),
      clergy: okCount(17),
    });

    await expect(getAdminCounts()).rejects.toMatchObject(SUPABASE_DOWN);
  });

  it("lança quando a resposta vem sem a contagem", async () => {
    mockServerClient({
      churches: okCount(42),
      profiles: okCount(null),
      clergy: okCount(17),
    });

    await expect(getAdminCounts()).rejects.toThrow(/profiles/);
  });
});

describe("getEditors", () => {
  beforeEach(() => {
    vi.mocked(createClient).mockReset();
  });

  it("lista os editores com as igrejas vinculadas, em ordem alfabética", async () => {
    const client = mockServerClient({
      profiles: ok([
        editorRow({
          // O Postgres não garante a ordem dos vínculos embutidos.
          editor_churches: [
            { churches: { name: "São Paulo Apóstolo" } },
            { churches: { name: "Catedral" } },
          ],
        }),
      ]),
    });

    await expect(getEditors()).resolves.toEqual([
      {
        id: EDITOR_ID,
        name: "Maria das Graças",
        email: "maria@example.com",
        isActive: true,
        churchNames: ["Catedral", "São Paulo Apóstolo"],
      },
    ]);
    expect(callsTo(client, "profiles", "eq")).toEqual([["role", "editor"]]);
    expect(callsTo(client, "profiles", "order")).toEqual([["name"]]);
  });

  it("devolve lista vazia quando não há editor", async () => {
    mockServerClient({ profiles: ok(null) });

    await expect(getEditors()).resolves.toEqual([]);
  });

  it("aceita editor sem vínculo, inclusive sem a relação embutida", async () => {
    mockServerClient({
      profiles: ok([editorRow({ editor_churches: null })]),
    });

    const [editor] = await getEditors();
    expect(editor.churchNames).toEqual([]);
  });

  it("lança o erro do Supabase em vez de devolver lista vazia", async () => {
    mockServerClient({ profiles: { data: null, error: SUPABASE_DOWN } });

    await expect(getEditors()).rejects.toMatchObject(SUPABASE_DOWN);
  });
});

describe("getEditorById", () => {
  beforeEach(() => {
    vi.mocked(createClient).mockReset();
  });

  it("devolve o editor filtrando por id e papel", async () => {
    const client = mockServerClient({ profiles: ok(editorRow()) });

    await expect(getEditorById(EDITOR_ID)).resolves.toEqual({
      id: EDITOR_ID,
      name: "Maria das Graças",
      email: "maria@example.com",
      isActive: true,
      createdAt: "2025-03-10T12:00:00.000Z",
    });
    expect(callsTo(client, "profiles", "eq")).toEqual([
      ["id", EDITOR_ID],
      ["role", "editor"],
    ]);
    expect(callsTo(client, "profiles", "maybeSingle")).toEqual([[]]);
  });

  it("devolve null quando o perfil não existe ou não é editor", async () => {
    mockServerClient({ profiles: ok(null) });

    await expect(getEditorById(EDITOR_ID)).resolves.toBeNull();
  });

  it("lança o erro do Supabase em vez de virar 404", async () => {
    mockServerClient({ profiles: { data: null, error: SUPABASE_DOWN } });

    await expect(getEditorById(EDITOR_ID)).rejects.toMatchObject(SUPABASE_DOWN);
  });
});

describe("getEditorChurchIds", () => {
  beforeEach(() => {
    vi.mocked(createClient).mockReset();
  });

  it("devolve os ids das igrejas vinculadas ao editor", async () => {
    const client = mockServerClient({
      editor_churches: ok([{ church_id: CHURCH_A }, { church_id: CHURCH_B }]),
    });

    await expect(getEditorChurchIds(EDITOR_ID)).resolves.toEqual([
      CHURCH_A,
      CHURCH_B,
    ]);
    expect(callsTo(client, "editor_churches", "eq")).toEqual([
      ["editor_id", EDITOR_ID],
    ]);
  });

  it("devolve lista vazia quando o editor não tem vínculo", async () => {
    mockServerClient({ editor_churches: ok(null) });

    await expect(getEditorChurchIds(EDITOR_ID)).resolves.toEqual([]);
  });

  it("lança o erro do Supabase em vez de devolver lista vazia", async () => {
    mockServerClient({ editor_churches: { data: null, error: SUPABASE_DOWN } });

    await expect(getEditorChurchIds(EDITOR_ID)).rejects.toMatchObject(
      SUPABASE_DOWN,
    );
  });
});

describe("getChurchOptions", () => {
  beforeEach(() => {
    vi.mocked(createClient).mockReset();
  });

  it("devolve id e nome das igrejas em ordem alfabética", async () => {
    const client = mockServerClient({
      churches: ok([
        { id: CHURCH_A, name: "Catedral" },
        { id: CHURCH_B, name: "São Paulo Apóstolo" },
      ]),
    });

    await expect(getChurchOptions()).resolves.toEqual([
      { id: CHURCH_A, name: "Catedral" },
      { id: CHURCH_B, name: "São Paulo Apóstolo" },
    ]);
    expect(callsTo(client, "churches", "order")).toEqual([["name"]]);
  });

  it("devolve lista vazia quando não há igreja", async () => {
    mockServerClient({ churches: ok(null) });

    await expect(getChurchOptions()).resolves.toEqual([]);
  });

  it("lança o erro do Supabase em vez de devolver lista vazia", async () => {
    mockServerClient({ churches: { data: null, error: SUPABASE_DOWN } });

    await expect(getChurchOptions()).rejects.toMatchObject(SUPABASE_DOWN);
  });
});
