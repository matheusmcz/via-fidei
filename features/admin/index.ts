export { AdminHeader } from "./admin-header";
export { EditorChurchManager } from "./editor-church-manager";
export { NewEditorForm } from "./new-editor-form";
export { ToggleActiveButton } from "./toggle-active-button";
export { summarizeLinkedChurches } from "./linked-churches-summary";
// `admin-access.ts` fica fora do barrel: ele importa `next/headers` pelo
// cliente da sessão, e o barrel também serve a Client Components.
export {
  createEditor,
  toggleEditorActive,
  updateEditorChurches,
} from "./actions";
