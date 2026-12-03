"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ChurchOption } from "@/types";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { createEditor } from "./actions";
import { ChurchCheckboxList } from "./church-checkbox-list";
import {
  EDITOR_NAME_MAX_LENGTH,
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "./validation";

type CreateEditorState = {
  error?: string;
  success?: boolean;
  userId?: string;
} | null;

function createEditorAction(_prevState: CreateEditorState, formData: FormData) {
  return createEditor(formData);
}

interface NewEditorFormProps {
  /** Igrejas que o novo editor pode gerenciar, já em ordem alfabética. */
  churches: ChurchOption[];
}

/**
 * Formulário de criação de editor. Os limites de tamanho repetem os do
 * `validation.ts`: aqui são conveniência (o navegador nem deixa digitar além),
 * e quem recusa de fato é o zod na Server Action (VF-083).
 */
export function NewEditorForm({ churches }: NewEditorFormProps) {
  const [state, formAction, isPending] = useActionState(
    createEditorAction,
    null,
  );
  const [selectedChurches, setSelectedChurches] = useState<Set<string>>(
    new Set(),
  );
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      router.push("/admin/usuarios");
    }
  }, [state, router]);

  function toggleChurch(churchId: string) {
    setSelectedChurches((prev) => {
      const next = new Set(prev);
      if (next.has(churchId)) {
        next.delete(churchId);
      } else {
        next.add(churchId);
      }
      return next;
    });
  }

  return (
    <form action={formAction} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="name">Nome</Label>
        <Input
          id="name"
          name="name"
          required
          maxLength={EDITOR_NAME_MAX_LENGTH}
          placeholder="Nome do editor"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          maxLength={EMAIL_MAX_LENGTH}
          placeholder="editor@email.com"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Senha temporária</Label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          placeholder={`Mínimo ${PASSWORD_MIN_LENGTH} caracteres`}
          minLength={PASSWORD_MIN_LENGTH}
          maxLength={PASSWORD_MAX_LENGTH}
        />
      </div>

      <div className="space-y-2">
        <Label>Igrejas vinculadas</Label>
        <p className="text-sm text-muted-foreground">
          Selecione as igrejas que este editor poderá gerenciar
        </p>
        <ChurchCheckboxList
          churches={churches}
          selected={selectedChurches}
          onToggle={toggleChurch}
          name="churchIds"
        />
        {selectedChurches.size > 0 && (
          <p className="text-xs text-muted-foreground">
            {selectedChurches.size} igreja(s) selecionada(s)
          </p>
        )}
      </div>

      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={isPending} className="w-full sm:w-auto">
        {isPending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Criando...
          </>
        ) : (
          "Criar editor"
        )}
      </Button>
    </form>
  );
}
