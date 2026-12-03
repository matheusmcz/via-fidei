/**
 * Tipos do painel do admin (`/admin`): o que as páginas recebem das queries de
 * [`lib/supabase/queries/admin.ts`](../lib/supabase/queries/admin.ts), já em
 * camelCase e sem as colunas que a tela não usa.
 */

/** Totais do dashboard `/admin`. */
export interface AdminCounts {
  churches: number;
  editors: number;
  clergy: number;
}

/** Igreja nas listas de seleção do admin (vínculos do editor). */
export interface ChurchOption {
  id: string;
  name: string;
}

/** Editor na listagem `/admin/usuarios`, com os nomes das igrejas vinculadas. */
export interface EditorSummary {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  churchNames: string[];
}

/** Editor na página `/admin/usuarios/[id]`. */
export interface EditorDetail {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  createdAt: string;
}
