"use client";

import type { ChurchOption } from "@/types";

interface ChurchCheckboxListProps {
  /** Igrejas que podem ser vinculadas, já em ordem alfabética. */
  churches: ChurchOption[];
  /** Ids marcados. */
  selected: ReadonlySet<string>;
  onToggle: (churchId: string) => void;
  /**
   * `name` dos checkboxes, quando a seleção vai no `FormData` (formulário de
   * novo editor). Sem ele, a seleção é lida do estado de quem chama.
   */
  name?: string;
}

/**
 * Caixa de seleção das igrejas do editor, compartilhada pelo formulário de
 * novo editor e pela edição de vínculos. O resumo do que está marcado fica com
 * quem chama, porque cada tela o posiciona de um jeito.
 */
export function ChurchCheckboxList({
  churches,
  selected,
  onToggle,
  name,
}: ChurchCheckboxListProps) {
  return (
    <div className="max-h-60 overflow-y-auto border rounded-md p-2 space-y-1">
      {churches.length === 0 ? (
        <p className="px-2 py-1.5 text-sm text-muted-foreground">
          Nenhuma igreja cadastrada ainda.
        </p>
      ) : (
        churches.map((church) => (
          <label
            key={church.id}
            className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-accent/50 cursor-pointer text-sm"
          >
            <input
              type="checkbox"
              name={name}
              value={church.id}
              checked={selected.has(church.id)}
              onChange={() => onToggle(church.id)}
              className="rounded"
            />
            {church.name}
          </label>
        ))
      )}
    </div>
  );
}
