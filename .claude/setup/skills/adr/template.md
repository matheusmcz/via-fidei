# ADR-NNNN — <título em uma linha, no indicativo: "Token de sessão em localStorage">

- **Status:** vigente | vigente com exceção | em transição | substituída por ADR-NNNN | descontinuada
- **Registrada em:** AAAA-MM-DD <(retroativa: a decisão é anterior ao registro)>
- **Decidida em:** <data ou período aproximado, se der para inferir do git; senão "desconhecida">
- **Escopo:** <pastas/arquivos que esta decisão governa>

## Contexto

O que era verdade quando a decisão foi tomada, e qual pressão a forçou. Sem isso a ADR não serve:
uma decisão sem contexto parece arbitrária e é descartada pelo próximo.

## Decisão

O que vale, em voz ativa e no presente. Uma frase se possível, e depois o detalhe operacional: o que
se faz, o que não se faz.

## Consequências

- **Boas:** <o que isso compra>
- **Ruins:** <o custo que já se sabe que se paga; dívida assumida de propósito>

## Alternativas descartadas

- **<alternativa>** — por que não. Se foi descartada por circunstância (prazo, versão de lib, time),
  dizer — é o que permite reabrir a decisão quando a circunstância muda.

## Como verificar no código

Comandos ou caminhos que provam que a ADR ainda descreve a realidade. Se isto falhar, a ADR apodreceu
e precisa ser atualizada antes de ser citada como argumento.

```bash
<grep/contagem/caminho>
```

## Quando esta ADR é tocada

O gatilho concreto que obriga a reabrir a decisão antes de implementar. Escrever como condição
observável ("a demanda vai mudar valor de enum", "a demanda vai ler o token fora do StorageService"),
não como princípio abstrato.
