import "server-only";
import type {
  AdminCounts,
  ChurchOption,
  EditorDetail,
  EditorSummary,
} from "@/types";
import { createClient, type ServerSupabaseClient } from "../server";

/**
 * Leituras do painel `/admin` (VF-091). Diferente das queries públicas, usam o
 * cliente **da sessão** (`lib/supabase/server.ts`): as políticas de RLS de
 * `profiles` e `editor_churches` só liberam as linhas para o admin logado.
 *
 * Como nas queries públicas, vale a regra do VF-030: **erro do Supabase lança,
 * ausência de linha é `null` (ou lista vazia)**. Projeto pausado ou falta de
 * permissão não pode virar contagem zero, lista de editores vazia nem 404 —
 * isso esconderia a falha e sugeriria que os dados foram apagados.
 */

/** Resposta de uma consulta de contagem (`count: "exact"`, `head: true`). */
interface CountResponse {
  count: number | null;
  error: { message: string } | null;
}

/** Linha de `profiles` de um editor (colunas usadas pelas telas do admin). */
interface DbEditor {
  id: string;
  name: string;
  email: string;
  is_active: boolean;
}

/** Linha de `profiles` com os vínculos e o nome de cada igreja. */
interface DbEditorWithChurches extends DbEditor {
  editor_churches: Array<{ churches: { name: string } | null }> | null;
}

/** Linha de `churches` das listas de seleção. */
interface DbChurchOption {
  id: string;
  name: string;
}

/** Linha de `profiles` da página de detalhe, com a data de criação. */
interface DbEditorDetail extends DbEditor {
  created_at: string;
}

const EDITOR_LIST_SELECT =
  "id, name, email, is_active, editor_churches(churches(name))";
const EDITOR_DETAIL_SELECT = "id, name, email, is_active, created_at";

function toEditorSummary(db: DbEditorWithChurches): EditorSummary {
  return {
    id: db.id,
    name: db.name,
    email: db.email,
    isActive: db.is_active,
    // A igreja pode faltar se o RLS filtrar a linha: o vínculo fica sem nome
    // para mostrar, e a tela conta só as igrejas que ela pode exibir. A ordem
    // dos vínculos embutidos não é garantida pelo Postgres, então o nome é
    // ordenado aqui, para a tela não trocar de ordem entre dois carregamentos.
    churchNames: (db.editor_churches ?? [])
      .map((link) => link.churches?.name)
      .filter((name): name is string => Boolean(name))
      .sort((a, b) => a.localeCompare(b, "pt-BR")),
  };
}

function toChurchOption(db: DbChurchOption): ChurchOption {
  return { id: db.id, name: db.name };
}

function toEditorDetail(db: DbEditorDetail): EditorDetail {
  return {
    id: db.id,
    name: db.name,
    email: db.email,
    isActive: db.is_active,
    createdAt: db.created_at,
  };
}

/**
 * Total de uma contagem. Erro lança; resposta sem o total também, porque
 * mostrar zero seria afirmar que a tabela está vazia.
 */
async function readCount(
  table: string,
  query: PromiseLike<CountResponse>,
): Promise<number> {
  const { count, error } = await query;

  if (error) throw error;
  if (typeof count !== "number") {
    throw new Error(`Supabase não devolveu a contagem de "${table}".`);
  }

  return count;
}

function countAll(
  supabase: ServerSupabaseClient,
  table: string,
): Promise<number> {
  return readCount(
    table,
    supabase.from(table).select("*", { count: "exact", head: true }),
  );
}

/** Totais do dashboard: igrejas, editores e clérigos. */
export async function getAdminCounts(): Promise<AdminCounts> {
  const supabase = await createClient();

  const [churches, editors, clergy] = await Promise.all([
    countAll(supabase, "churches"),
    readCount(
      "profiles",
      supabase
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "editor"),
    ),
    countAll(supabase, "clergy"),
  ]);

  return { churches, editors, clergy };
}

/** Editores em ordem alfabética, com os nomes das igrejas vinculadas. */
export async function getEditors(): Promise<EditorSummary[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("profiles")
    .select(EDITOR_LIST_SELECT)
    .eq("role", "editor")
    .order("name");

  if (error) throw error;

  return ((data ?? []) as unknown as DbEditorWithChurches[]).map(
    toEditorSummary,
  );
}

/** Editor pelo id, ou `null` se não existe ou não é editor. */
export async function getEditorById(
  editorId: string,
): Promise<EditorDetail | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("profiles")
    .select(EDITOR_DETAIL_SELECT)
    .eq("id", editorId)
    .eq("role", "editor")
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return toEditorDetail(data as unknown as DbEditorDetail);
}

/** Ids das igrejas vinculadas ao editor. */
export async function getEditorChurchIds(editorId: string): Promise<string[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("editor_churches")
    .select("church_id")
    .eq("editor_id", editorId);

  if (error) throw error;

  return ((data ?? []) as Array<{ church_id: string }>).map(
    (link) => link.church_id,
  );
}

/** Igrejas (id e nome) em ordem alfabética, para escolher os vínculos. */
export async function getChurchOptions(): Promise<ChurchOption[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("churches")
    .select("id, name")
    .order("name");

  if (error) throw error;

  return ((data ?? []) as DbChurchOption[]).map(toChurchOption);
}
