# Aplicar o setup local do Via Fidei em uma máquina nova

Prompt estruturado para o Claude Code executar. Na máquina nova, depois do
`git checkout` desta branch, basta rodar `/aplicar-setup-local` ou dizer
"leia `.claude/setup/APLICAR.md` e aplique".

O que este diretório traz são **configurações pessoais do Claude Code** que não
nascem do clone (ficam na home, não no repositório): modelo e tema, barra de
status, skill `/adr` e as memórias do projeto.

## Regras que não podem ser quebradas

1. **Nunca ler, imprimir ou commitar o `.env.local`** (regra de
   `.claude/rules/data-management.md`). Este setup não inclui segredos e não
   deve tentar obtê-los.
2. **Não sobrescrever arquivo existente na home sem mesclar.** Se já houver
   `~/.claude/settings.json` ou `~/.claude/projects/<slug>/memory/MEMORY.md`,
   mesclar e mostrar o diff ao usuário antes de gravar.
3. **Não commitar nada** durante a aplicação. Esta branch é só transporte.
4. Nada aqui é copiado para dentro do repositório — tudo vai para `~/.claude/`.

## Passo 1 — descobrir o slug do projeto

O Claude Code guarda memórias e transcritos em uma pasta por projeto, cujo nome
é o caminho absoluto do repositório com todo caractere não alfanumérico virando
`-`. Calcular na máquina atual, nunca reaproveitar o slug da máquina antiga:

```bash
SLUG=$(pwd | sed 's/[^a-zA-Z0-9]/-/g')
echo "$SLUG"
```

## Passo 2 — settings do Claude Code

Aplicar as chaves `model`, `modelSettings`, `theme` e `statusLine` de
`.claude/setup/claude-settings.json` em `~/.claude/settings.json`.

- Arquivo inexistente: copiar inteiro.
- Arquivo existente: mesclar só essas quatro chaves, preservando o resto
  (em especial `autoMode`, que é levantamento da máquina local e **não** vem
  neste pacote de propósito).

## Passo 3 — barra de status

```bash
cp .claude/setup/statusline.sh ~/.claude/statusline.sh
chmod +x ~/.claude/statusline.sh
command -v jq || echo "instalar jq: brew install jq"
```

O script depende de `jq`; sem ele a barra fica vazia, sem quebrar a sessão.

## Passo 4 — skill pessoal

```bash
mkdir -p ~/.claude/skills
cp -R .claude/setup/skills/adr ~/.claude/skills/
```

Habilita `/adr` (criar e consultar ADRs). Confirmar que
`~/.claude/skills/adr/SKILL.md` e `template.md` existem.

## Passo 5 — memórias do projeto

```bash
DEST="$HOME/.claude/projects/$SLUG/memory"
mkdir -p "$DEST"
cp .claude/setup/memory/*.md "$DEST/"
```

Se `$DEST/MEMORY.md` já existir, **mesclar as linhas** em vez de sobrescrever:
o índice é uma linha por memória e pode já ter entradas criadas naquela máquina.

## Passo 6 — checklist da máquina

Verificar e reportar o que falta, sem instalar nada sem avisar:

```bash
node -v                 # precisa ser 24.x (.nvmrc); se não, nvm install 24 && nvm use
ls node_modules >/dev/null 2>&1 || echo "falta npm ci"
gh auth status          # conta pessoal matheusmcz, para abrir PRs
ls .env.local >/dev/null 2>&1 || echo "falta .env.local"
```

Só se o usuário for rodar e2e: `npx playwright install chromium`.
Só se for rodar `npm run test:db`: Docker no ar, `npx supabase start` e
`npm run test:db:env` (gera o `.env.test`, que não é versionado e não deve ser
copiado entre máquinas).

## Passo 7 — o que este pacote não resolve

Reportar ao usuário, sem tentar contornar:

| Item | Por que ficou fora | Como resolver |
|------|--------------------|---------------|
| `.env.local` | segredos; o repositório é público | copiar por canal seguro (gerenciador de senhas, AirDrop, `scp`) ou recriar a partir do `.env.example` com as chaves do Dashboard do Supabase |
| Skill `gh-account` | cita contas e repos do trabalho | copiar à mão da máquina antiga (`~/.claude/skills/gh-account`) |
| Memórias de outros projetos (as que citam repos de terceiros) | o repositório é público | copiar à mão de `~/.claude/projects/<slug>/memory/` na máquina antiga |
| Histórico de sessões | é local, fica na home | copiar os `.jsonl` de `~/.claude/projects/<slug>/` (contêm saída crua de comandos: tratar como material sensível) |

## Passo 8 — relatório

Fechar listando: o que foi aplicado, o que foi mesclado (com o diff), o que
falta por depender do usuário e os comandos sugeridos para o que falta.
