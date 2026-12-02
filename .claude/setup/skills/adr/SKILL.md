---
name: adr
description: Implementa, consulta e atualiza ADRs (Architecture Decision Records) locais e pessoais em qualquer repositório. Use quando o usuário pedir para criar/implementar ADR num repo, registrar uma nova decisão de arquitetura, revisar se uma decisão contraria uma ADR existente, ou quando uma demanda for mudar algo estrutural (auth, cliente HTTP, estado, contrato de API, lib de UI, estratégia de teste, build, fluxo de release) e for preciso saber o que já foi decidido.
---

# ADR — registro de decisões de arquitetura

ADR é o registro do **porquê** de uma decisão estrutural: o contexto da época, a alternativa
descartada, e a consequência que o próximo a mexer vai herdar. Serve para não re-decidir por
acidente e para não "consertar" de propósito algo que foi escolhido.

Aqui as ADRs são **locais e pessoais**: ficam em `.claude/adr/`, que não vai para o repositório do
time (confirmar com `git check-ignore -v .claude/adr`; se não estiver ignorado, acrescentar
`.claude/adr/` ao `.git/info/exclude`, nunca ao `.gitignore`).

## Três modos de uso

Escolha pelo que o usuário pediu:

| Pedido | Modo |
| --- | --- |
| "implementar ADR neste repo", "criar as ADRs" | **A. Bootstrap** |
| "registrar essa decisão", "isso virou decisão" | **B. Nova ADR** |
| uma demanda vai mexer em algo estrutural | **C. Consulta** |

---

## Modo A — Bootstrap num repo novo

### A1. Minerar a branch mais atualizada, não a árvore local

A árvore de trabalho pode ter WIP que não representa o projeto. Descubra a branch viva e leia **dela**:

```bash
git fetch origin
git branch -r | head -20
for b in main master develop; do
  echo "$b: $(git log -1 --format='%ad %s' --date=short origin/$b 2>/dev/null | cut -c1-70)"
done
```

A branch viva é a de commit mais recente — **não presuma que é `main` nem `master`**. Depois leia
sempre com `git show origin/<branch>:<arquivo>` e `git grep <padrão> origin/<branch> -- src/`, para
que o WIP local não contamine a leitura.

### A2. Procurar as decisões, com evidência numérica

Uma ADR só vale se for verificável. Para cada candidata, levante a **contagem** que a sustenta
(`git grep -l ... | wc -l`), porque é ela que distingue "o padrão do projeto" de "o que alguém fez
uma vez". Varrer, no mínimo:

- **Build e módulos**: bundler, aliases, de onde vêm os pacotes internos (registry privado?).
- **Autenticação e sessão**: provedor, onde o token mora, quem pode lê-lo.
- **Acesso a dados**: há camada dedicada? Componente chama API direto? Onde ficam headers/interceptors.
- **Estado**: quais bibliotecas coexistem, qual é legado e qual é a direção sancionada.
- **Erro e loading**: convenção única ou cada tela faz o seu.
- **Contratos frágeis**: enum numérico, código de erro, shape de payload — o que quebra o backend.
- **Texto e i18n**: literal em JSX é permitido?
- **UI e estilo**: quantas libs coexistem, qual é o alvo, qual técnica de CSS.
- **Organização de código**: pasta por tipo ou por feature? Há um padrão novo convivendo com o antigo?
- **Roteamento**: versão, guardas, lazy loading.
- **Configuração e ambiente**: white-label, flags, build time vs runtime.
- **Testes**: ferramenta, onde moram, o que é obrigatório.
- **Release e versionamento**: fluxo de branches, quem decide a versão.

Decisões **em transição** são as mais valiosas de registrar: duas abordagens coexistindo, e a ADR diz
qual vale para código novo. Sem isso, cada demanda reabre a discussão.

### A3. Escrever

Alvo: **10 a 15 ADRs** no bootstrap. Menos que isso deixa lacuna; mais que isso vira ruído e ninguém
mantém. Decisão pequena e localizada não é ADR — é regra de estilo, e vai para as regras do projeto.

Numerar `0001` em diante, em ordem de camada (build → auth → dados → estado → UI → organização →
processo), não de importância. Um arquivo por ADR: `.claude/adr/0007-enums-como-contrato.md`.

Use o template de `template.md` (ao lado deste arquivo). Duas seções nele não são decorativas:

- **Como verificar no código** — os comandos/caminhos que provam que a ADR descreve a realidade. É o
  que permite detectar que uma ADR apodreceu.
- **Quando esta ADR é tocada** — o gatilho concreto que obriga a reabrir a decisão. É isso que faz a
  ADR ser consultada no momento certo em vez de só existir.

### A4. Índice e carregamento automático

Escrever `.claude/adr/README.md`: uma tabela com id, título, status e **a restrição em uma linha** —
nada de contexto nem de justificativa. Esse índice é a única parte carregada em toda sessão; as ADRs
completas são lidas sob demanda.

Referenciar o índice no `CLAUDE.md` do projeto (`@.claude/adr/README.md`) e **não** as ADRs
individuais. Carregar 15 ADRs inteiras em toda sessão gasta contexto e afoga o resto do `CLAUDE.md`.

Se o repo tiver fluxo de trabalho definido (`.claude/rules/`), ligar a ADR a ele: consultar o índice
antes de implementar, e registrar nova decisão no fechamento da demanda.

### A5. Fechar

Relatar ao usuário: quantas ADRs, o que cada uma restringe em uma linha, e quais estão **em
transição** — essas são as que vão gerar dúvida na próxima demanda.

---

## Modo B — Registrar uma nova decisão

Gatilho: o usuário decidiu algo estrutural, ou uma demanda tomou um rumo que contraria/estende uma
ADR vigente. Perguntar ao usuário só o que não se deduz do código: a **motivação** e as alternativas
que ele descartou.

1. Ler `.claude/adr/README.md` e verificar se já existe ADR sobre o assunto.
2. **Se existe e a decisão nova a contradiz**: não editar a antiga apagando história. Criar uma ADR
   nova, e na antiga trocar o status para `substituída por ADR-XXXX`, mantendo o texto. O valor do
   ADR está em poder ler a decisão velha e entender por que mudou.
3. **Se existe e a decisão nova a refina**: acrescentar à ADR existente, na seção de consequências ou
   numa seção "Refinamentos", com data.
4. **Se não existe**: nova ADR com o próximo número livre.
5. Atualizar o índice.
6. Dizer ao usuário o número e o título criados, e o que mudou de status.

Nunca registrar como ADR: preferência de estilo, nome de variável, escolha sem consequência
duradoura, ou algo que o código já diz sozinho. ADR é para o que **custa caro reverter**.

---

## Modo C — Consultar antes de decidir

Antes de implementar algo que mexa em camada estrutural:

1. Ler `.claude/adr/README.md` (a tabela basta para saber se há ADR relevante).
2. Ler **só** a ADR tocada, inteira.
3. Três desfechos:
   - **A mudança está dentro da ADR** → seguir, sem cerimônia.
   - **A mudança contraria a ADR** → *parar e falar com o usuário.* Apresentar: o que a ADR decidiu,
     por quê, e o que a demanda exige. A decisão de contrariar é dele; se ele contrariar, vai para o
     Modo B.
   - **A ADR não descreve mais a realidade** (o código andou e ninguém atualizou) → avisar o usuário
     e propor atualizar, antes de usá-la como argumento.

Citar a ADR por id no relatório da demanda (`segue ADR-0005`, `contraria ADR-0007, autorizado em
<data>`) — é o que torna o registro vivo em vez de arqueológico.
