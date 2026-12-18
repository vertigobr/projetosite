# 0008. Datas do frontmatter em horário de Brasília sem fuso

- **Status:** Aceito
- **Data:** 2026-12-18
- **Decisores:** sessão de migração (corrigido após revisão independente)

## Contexto
As datas dos posts vieram do WordPress como horário local, sem fuso (`2026-11-25T11:53:40`). O Zod (`z.coerce.date()`) lê esse texto como UTC, então o valor interno é 3 horas diferente do instante real. Entre 2015 e fevereiro de 2019 o Brasil teve horário de verão, com -02:00 em parte do ano (118 dos 1592 carimbos do conteúdo).

## Decisão
O frontmatter continua com a hora de parede de Brasília, sem fuso. `src/lib/dates.ts` (`brtInstant`) converte para o instante real usando o fuso `America/Sao_Paulo`, inclusive no horário de verão, e é usado nos metadados (`article:published_time`, `datePublished`, `dateModified`).
A data visível ao leitor (`formatDate`) lê a hora de parede em UTC, para mostrar o dia escrito no frontmatter.

## Motivação
Reescrever 1592 carimbos criaria um diff enorme e sem valor. O erro inicial (somar 3 horas fixas) mostrava o dia anterior em 26 posts na data visível e errava 1 hora em 118 metadados; o cálculo por fuso real elimina os dois, e confere com o site atual (14:53:40Z no post de 25/11/2026).

## Alternativas consideradas
- **Gravar o offset no frontmatter (`-03:00`):** correto, mas exige migrar todos os arquivos e ensinar quem edita.
- **Somar 3 horas fixas:** descartada, errada no horário de verão.

## Consequências
- Todo código que precisar do instante real deve passar por `brtInstant`; usar `entry.data.date` direto dá hora errada.
- Ordenação por data continua válida (mesma distorção em todos os itens).
- Pode haver 1 hora de ambiguidade nas transições de verão; irrelevante para este uso.
