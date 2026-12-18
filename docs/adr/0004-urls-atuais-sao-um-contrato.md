# 0004. Todas as URLs atuais são um contrato verificado no CI

- **Status:** Aceito
- **Data:** 2026-12-17
- **Decisores:** André (Vertigo)

## Contexto
O site atual tem posições em buscadores e links externos acumulados em anos. O redesenho (ADR 0005) mudaria qualquer URL que dependesse do tema ou do plugin.

## Decisão
Todas as URLs existentes continuam respondendo: 388 no mapa original, 405 hoje, em `data/url-map.json`.
Cada entrada é uma página no `dist/` ou, com `redirectTo`, um 301 para o destino. O `npm run check:routes` roda no CI e falha se faltar página, destino ou regra em `_redirects`.
Também são verificados `check:links` (nenhum link interno quebrado) e a comparação com o site atual (`cmp2.mjs`, a virar ferramenta em `tools/`).

## Motivação
Preservar SEO e links de terceiros. Uma URL perdida só aparece semanas depois, na queda de tráfego, e é cara de reverter. O contrato torna a perda visível no PR.
A comparação direta com o site em produção achou o que o dump não tinha: 17 URLs novas e dois redirects que o WordPress fazia (`/sobre/`, `/o-que-sao-microsservicos/`).

## Alternativas consideradas
- **Reescrever URLs para um padrão novo e redirecionar:** mais limpo, mas arrisca perda de ranking sem benefício que o justificasse (mudança de URL ficou fora do escopo).

## Consequências
- Quem renomeia ou remove uma página registra o redirect em `data/url-map.json`; o CI exige.
- O mapa não é detectado automaticamente: conteúdo publicado no WordPress depois do dump precisa ser reimportado até o corte.
- URLs em `en.vertigo.com.br`, `www` e `blog.` são outro conjunto, tratado no corte de DNS.
