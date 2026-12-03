"use client";

import { Button } from "@/components/ui/button";
import type { ChurchOption } from "@/types";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateEditorChurches } from "./actions";
import { ChurchCheckboxList } from "./church-checkbox-list";

interface EditorChurchManagerProps {
  editorId: string;
  allChurches: ChurchOption[];
  linkedChurchIds: string[];
}

export function EditorChurchManager({
  editorId,
  allChurches,
  linkedChurchIds,
}: EditorChurchManagerProps) {
  const [selected, setSelected] = useState<Set<string>>(
    new Set(linkedChurchIds)
  );
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const hasChanges =
    selected.size !== linkedChurchIds.length ||
    linkedChurchIds.some((id) => !selected.has(id));

  function toggle(churchId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(churchId)) {
        next.delete(churchId);
      } else {
        next.add(churchId);
      }
      return next;
    });
  }

  async function handleSave() {
    setIsPending(true);
    setError(null);
    const result = await updateEditorChurches(editorId, Array.from(selected));
    if (result.error) {
      setError(result.error);
    }
    router.refresh();
    setIsPending(false);
  }

  return (
    <div className="space-y-4">
      <ChurchCheckboxList
        churches={allChurches}
        selected={selected}
        onToggle={toggle}
      />

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {selected.size} igreja(s) selecionada(s)
        </p>
        {hasChanges && (
          <Button onClick={handleSave} size="sm" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Salvando...
              </>
            ) : (
              "Salvar vínculos"
            )}
          </Button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
