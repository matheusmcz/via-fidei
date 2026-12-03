import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { updateEditorChurches } from "./actions";
import { EditorChurchManager } from "./editor-church-manager";

/**
 * A tela de vínculos usa o mesmo `ChurchCheckboxList` do formulário de novo
 * editor, mas com outro contrato: a seleção vai no argumento da action, não no
 * `FormData` — por isso os checkboxes aqui não têm `name`.
 */

vi.mock("./actions", () => ({ updateEditorChurches: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const EDITOR_ID = "5d2e8f1a-3c4b-4a6d-8e9f-7b1c2d3e4f5a";
const CATEDRAL = "3f1c2b7e-8d4a-4f6b-9a2c-1e5d7f8a9b0c";
const SAO_PAULO = "a7e9d1c3-5b2f-4e8a-b6d4-0c9f8e7d6a5b";

const CHURCHES = [
  { id: CATEDRAL, name: "Catedral" },
  { id: SAO_PAULO, name: "São Paulo Apóstolo" },
];

const SAVE_LABEL = "Salvar vínculos";

function renderManager(
  props: Partial<React.ComponentProps<typeof EditorChurchManager>> = {},
) {
  return render(
    <EditorChurchManager
      editorId={EDITOR_ID}
      allChurches={CHURCHES}
      linkedChurchIds={[CATEDRAL]}
      {...props}
    />,
  );
}

describe("EditorChurchManager", () => {
  beforeEach(() => {
    vi.mocked(updateEditorChurches).mockReset();
    vi.mocked(updateEditorChurches).mockResolvedValue({ success: true });
  });

  it("marca as igrejas vinculadas e não envia a seleção por FormData", () => {
    renderManager();

    expect(screen.getByLabelText("Catedral")).toBeChecked();
    expect(screen.getByLabelText("São Paulo Apóstolo")).not.toBeChecked();
    for (const checkbox of screen.getAllByRole("checkbox")) {
      expect(checkbox).not.toHaveAttribute("name");
    }
  });

  it("só mostra o botão de salvar depois de mudar a seleção", async () => {
    const user = userEvent.setup();
    renderManager();

    expect(screen.queryByRole("button", { name: SAVE_LABEL })).toBeNull();

    await user.click(screen.getByLabelText("São Paulo Apóstolo"));

    await user.click(screen.getByRole("button", { name: SAVE_LABEL }));
    expect(updateEditorChurches).toHaveBeenCalledWith(EDITOR_ID, [
      CATEDRAL,
      SAO_PAULO,
    ]);
  });

  it("mostra o erro da action na tela", async () => {
    vi.mocked(updateEditorChurches).mockResolvedValue({
      error: "Editor não encontrado",
    });
    const user = userEvent.setup();
    renderManager();

    await user.click(screen.getByLabelText("São Paulo Apóstolo"));
    await user.click(screen.getByRole("button", { name: SAVE_LABEL }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Editor não encontrado",
    );
  });

  it("avisa quando não há igreja cadastrada", () => {
    renderManager({ allChurches: [], linkedChurchIds: [] });

    expect(screen.getByText("Nenhuma igreja cadastrada ainda.")).toBeVisible();
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
  });
});
