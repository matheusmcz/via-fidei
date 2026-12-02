#!/usr/bin/env bash
# Barra de status do Claude Code: modelo · effort · uso do plano · branch
input=$(cat)

j() { printf '%s' "$input" | jq -r "$1 // empty" 2>/dev/null; }

model=$(j '.model.display_name')
model_id=$(j '.model.id')
dir=$(j '.workspace.current_dir')
[ -z "$dir" ] && dir=$(j '.cwd')

# Effort: usa o campo do JSON se existir; senão, lê do settings.json
effort=$(j '.effort.level // .effort // .model.effort')
if [ -z "$effort" ] && [ -f "$HOME/.claude/settings.json" ]; then
  effort=$(jq -r --arg id "$model_id" \
    '.modelSettings[$id].effortLevel // .effortLevel // empty' \
    "$HOME/.claude/settings.json" 2>/dev/null)
fi

five=$(j '.rate_limits.five_hour.used_percentage')
week=$(j '.rate_limits.seven_day.used_percentage')
ctx=$(j '.context_window.used_percentage')
cost=$(j '.cost.total_cost_usd')

branch=""
if [ -n "$dir" ]; then
  branch=$(git -C "$dir" --no-optional-locks branch --show-current 2>/dev/null)
fi

dim=$'\033[2m'; reset=$'\033[0m'
cyan=$'\033[36m'; magenta=$'\033[35m'; yellow=$'\033[33m'; green=$'\033[32m'
blue=$'\033[34m'; red=$'\033[31m'
sep=" ${dim}│${reset} "

parts=()
[ -n "$model" ] && parts+=("${cyan}${model}${reset}")
[ -n "$effort" ] && parts+=("${magenta}effort: ${effort}${reset}")
usage=""
[ -n "$five" ] && usage="5h $(printf '%.0f' "$five")%"
[ -n "$week" ] && usage="${usage:+$usage · }7d $(printf '%.0f' "$week")%"
[ -n "$usage" ] && parts+=("${yellow}plano: ${usage}${reset}")
[ -n "$ctx" ] && parts+=("${blue}contexto: $(printf '%.0f' "$ctx")%${reset}")
[ -n "$cost" ] && parts+=("${red}custo: \$$(LC_NUMERIC=C printf '%.2f' "$cost")${reset}")
[ -n "$branch" ] && parts+=("${green} ${branch}${reset}")

out=""
for p in "${parts[@]}"; do out="${out:+$out$sep}$p"; done
printf '%s' "$out"
