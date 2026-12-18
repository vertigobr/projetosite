# 0006. Internacionalização: rotas únicas em `[...lang]`, inglês estático e seletor desabilitado sem tradução

- **Status:** Aceito
- **Data:** 2026-12-17
- **Decisores:** André (Vertigo)

## Contexto
O inglês no site atual vinha do GTranslate no host `en.vertigo.com.br`: tradução gerada, com os mesmos slugs do português. O novo site não tem runtime de tradução.

## Decisão
- Português na raiz e inglês sob `/en/`, com um único arquivo de rota por tipo de página em `src/pages/[...lang]/`, e helpers em `src/lib/paths.ts` e `src/lib/i18n.ts`.
- O inglês é texto estático em `src/content/en/`, mesmos arquivos e frontmatter, com os textos copiados do `en.vertigo.com.br`.
- A página sem tradução (hoje, os 4 posts novos de IA) não emite `hreflang` e mostra o botão do outro idioma desabilitado, em vez de apontar para uma URL que não existe (`counterpart()` em `src/lib/routes.ts`).
- `en.vertigo.com.br/<caminho>` vira 301 para `vertigo.com.br/en/<caminho>` no corte de DNS.

## Motivação
Um template por tipo de página evita que PT e EN divirjam no layout. Texto estático dispensa serviço de tradução em produção e é indexável. Link para tradução inexistente é erro 404 e `hreflang` inválido; o estado desabilitado deixa isso claro ao visitante antes do clique (pedido do André).

## Alternativas consideradas
- **Duplicar templates por idioma:** divergência garantida.
- **Redirecionar o idioma sem tradução para a lista (`/en/blog/`):** foi a primeira implementação; trocada pelo botão desabilitado por ser menos enganosa.

## Consequências
- Todo conteúdo novo em português fica sem inglês até alguém traduzir (roadmap). O inglês atual veio de tradução automática e precisa de revisão.
- Um post novo exige criar o par em `src/content/en/` para ter o seletor ativo.
