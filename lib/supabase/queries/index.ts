// Só as leituras públicas (cliente sem cookies). As do painel do admin ficam
// em `./admin`, com o cliente da sessão, e são importadas de lá: assim as
// páginas públicas não arrastam `next/headers` no grafo de módulos.
export { getChurches, getChurchBySlug, getChurchSlugs } from "./churches";
export { getAllClergyWithChurch } from "./clergy";
