/**
 * Resumo dos vínculos do editor no card da listagem `/admin/usuarios`.
 * Com uma igreja só, o nome dela cabe na linha e informa mais que o número.
 */
export function summarizeLinkedChurches(
  churchNames: readonly string[],
): string {
  if (churchNames.length === 0) return "Nenhuma igreja vinculada";
  if (churchNames.length === 1) return `1 igreja vinculada: ${churchNames[0]}`;
  return `${churchNames.length} igrejas vinculadas`;
}
