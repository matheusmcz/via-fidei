import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NewEditorForm } from "./new-editor-form";
import {
  EDITOR_NAME_MAX_LENGTH,
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "./validation";

/**
 * O formulário recebe as igrejas por prop (VF-091): ele não consulta mais o
 * Supabase pelo cliente do browser. Os `maxLength` repetem as constantes da
 * validação do servidor, que continua sendo a que vale.
 */

vi.mock("./actions", () => ({ createEditor: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const CHURCHES = [
  { id: "3f1c2b7e-8d4a-4f6b-9a2c-1e5d7f8a9b0c", name: "Catedral" },
  { id: "a7e9d1c3-5b2f-4e8a-b6d4-0c9f8e7d6a5b", name: "São Paulo Apóstolo" },
];

describe("NewEditorForm", () => {
  it("lista as igrejas recebidas por prop, nenhuma marcada", () => {
    render(<NewEditorForm churches={CHURCHES} />);

    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes).toHaveLength(CHURCHES.length);
    expect(screen.getByLabelText("Catedral")).not.toBeChecked();
    expect(
      checkboxes.every((checkbox) => checkbox.getAttribute("name") === "churchIds"),
    ).toBe(true);
  });

  it("limita o tamanho de nome, email e senha com os limites do servidor", () => {
    render(<NewEditorForm churches={CHURCHES} />);

    expect(screen.getByLabelText("Nome")).toHaveAttribute(
      "maxLength",
      String(EDITOR_NAME_MAX_LENGTH),
    );
    expect(screen.getByLabelText("Email")).toHaveAttribute(
      "maxLength",
      String(EMAIL_MAX_LENGTH),
    );
    const password = screen.getByLabelText("Senha temporária");
    expect(password).toHaveAttribute("maxLength", String(PASSWORD_MAX_LENGTH));
    expect(password).toHaveAttribute("minLength", String(PASSWORD_MIN_LENGTH));
  });

  it("avisa quando não há igreja cadastrada, em vez de mostrar uma caixa vazia", () => {
    render(<NewEditorForm churches={[]} />);

    expect(screen.getByText("Nenhuma igreja cadastrada ainda.")).toBeVisible();
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
  });
});
