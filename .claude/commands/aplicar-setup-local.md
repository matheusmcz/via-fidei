---
description: Aplica as configurações pessoais do Claude Code (settings, statusline, skill /adr e memórias) em uma máquina nova
---

Leia `.claude/setup/APLICAR.md` e execute os passos 1 a 8 na ordem, respeitando
as regras da seção "Regras que não podem ser quebradas".

Antes de gravar qualquer arquivo em `~/.claude/`, mostre o que vai mudar: para
arquivo novo, o caminho; para arquivo existente, o diff da mesclagem. Nunca
sobrescreva `~/.claude/settings.json` nem `MEMORY.md` sem mesclar.

Não leia nem imprima o `.env.local`, e não commite nada: esta branch é só
transporte.

Feche com o relatório do passo 8.
