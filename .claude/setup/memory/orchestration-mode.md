---
name: orchestration-mode
description: Modo orquestrador (desde 30/10/2026) — sessões paralelas commitam e abrem PR sozinhas; usuário mergeia; board centralizado no orquestrador
metadata:
  node_type: memory
  type: feedback
  originSessionId: b3100cd1-33ed-4633-a44e-2eeeb09a357c
  modified: 2026-10-30T18:47:43.387Z
---

Em 30/10/2026 o usuário pediu que a sessão principal atue como **orquestradora**, abrindo sessões paralelas (worktrees) por fases de prioridade: críticos → altos → médios → baixos → funcionalidades. Combinado:

- As sessões seguem o `dev-workflow.md` completo e, com reviewer aprovado e tester passando, **commitam, fazem push e abrem PR para `develop`** sem perguntar. O **merge é sempre do usuário**.
- **Board centralizado:** as sessões não editam `docs/board.md`; o orquestrador atualiza em um PR `docs/` por leva (exceção registrada no `git-workflow.md`).
- Dúvidas de produto ou questões críticas: perguntar ao usuário. Decisões técnicas seguem os princípios já documentados, sem perguntar.

**Why:** paralelizar as entregas da avaliação técnica sem conflitos de Git e sem travar o usuário em cada commit.

**How to apply:** ao delegar, dar a cada sessão branch própria a partir de `origin/develop`, arquivos sem sobreposição, numeração de migration reservada e porta própria. Relaciona-se com [[ask-before-assuming]] e [[no-pr-attribution]].

Lições da Fase 1 (30/10/2026), para os próximos prompts de sessão:
- Node 24 nas worktrees: `export PATH="$HOME/.nvm/versions/node/v24.14.0/bin:$PATH"` (o `source ~/.nvm/nvm.sh` é bloqueado no isolamento).
- `.claude/rules/data-management.md` proíbe ler ou imprimir o `.env.local`: só copiar com `cp` para o build; nada de script que leia os valores.
- Antes de pedir merge, simular a mesclagem de todos os PRs abertos num clone no scratchpad e rodar `tsc`, lint e testes no resultado.

Lições da leva 3 (07–09/11/2026):
- **Limite de uso:** mesmo com o teto de 2 sessões por vez, as duas pararam juntas com HTTP 429. Em demandas longas, considerar 1 por vez e instruir a sessão a commitar cedo (WIP), para a retomada por `SendMessage` não depender do que está em stage.
- **Estado da orquestração mora no scratchpad da sessão**, que é temporário: ao assumir uma leva, copiar o `estado-leva-N.md` da sessão anterior para o scratchpad atual antes de qualquer coisa.
- A conta ativa do `gh` troca sozinha para a conta de trabalho e quebra `gh pr create`. Conferir com `gh auth status` antes de abrir PR (a skill pessoal `gh-account` cobre a troca).
