# Plano: migrar o site da Vertigo para o Vertigo Design System, sem resíduo de WordPress

Resultado: um projeto Astro de verdade, sobre o Design System (DS) padrão da Vertigo, com o Markdown do repo como fonte da verdade e sem WordPress/Elementor no runtime. Quem é afetado: visitantes (novo visual, mesmas URLs), time de conteúdo (edita Markdown com schema estrito) e quem mantém o repo (sem scraping, sem plugins WP). Método: playbook `plan-phases` do vtgstack, com `foundations-first`, `verify-each-step` e `prove-it-works`.

Branch de trabalho: `claude/sharp-carson-ja6pou`. Sem PR e sem merge até pedido explícito.

## Decisões (fechadas)

1. Redesign completo sobre o DS, com o kit `Website` (`project/components/Website/Site.jsx`) como referência. Sem paridade pixel a pixel com o WordPress.
2. Todas as rotas atuais ficam: 1872 páginas, incluindo as 388 URLs de `data/url-map.json`.
3. Imagens otimizadas e mantidas no repo (`astro:assets`). CDN fica fora do escopo.
4. O Markdown do repo é a fonte da verdade. O scraping do WordPress está encerrado.

## Regras do DS (fonte: artifact "Vertigo Design System", lido em 17/12/2026)

- Tokens de `tokens.css` e `components/bundle.css`; nenhum hex escrito à mão.
- Fonte Google Sans Flex, **self-hosted** (`fonts/GoogleSansFlex-Variable.ttf`). O `bundle.css` importa do Google Fonts: o import é removido na cópia local.
- Container 1200px, grid de 12 colunas (gutter 24px), raios 8/12px, tema claro.
- Logo e asa só pelos SVGs do DS (`assets/logo/`, `assets/shapes/vertigo-wing.svg`). Nunca redesenhar.
- Ícones Material Symbols Rounded. Sem emoji. Texto novo sem metáforas aeronáuticas, sem jargão vazio, sentence case.
- Texto de destaque em fundo escuro usa `text-accent`. Seções escuras de marca (hero, footer) usam `surface-inverse`/`surface-brand`.
- Componentes do DS são React. Aqui são portados para `.astro` a partir dos `.jsx`, usando as classes do `bundle.css`, sem carregar React.
- O DS não tem footer, carousel, hero de página interna, paginação nem card de post. Esses são compostos com tokens e listados como pedido ao DS no relatório final.
- Checklist "Before delivering" do README do DS roda antes de entregar cada fase.

## Fases

| Fase | Escopo | Critério de saída |
|---|---|---|
| 0 | Linha de base, `tools/snapshot-dist.mjs`, inventário do resíduo WP, este plano | tabela medida abaixo, `--diff` limpo contra si mesmo |
| 1 | Fundação (serial): modelo de conteúdo (`url`, `lang`, schema estrito), Markdown sem Elementor, DS importado, componentes `.astro`, `/_ds`, layout base, header, footer | build verde e `--diff` sem rota removida a cada passo |
| 2 | Piloto: home, um post, uma página institucional | capturas Playwright (desktop e mobile), contraste 4.5:1, `--diff` |
| 3 | Fan-out em worktrees, arquivos disjuntos: (1) blog, (2) institucionais e tiers, (3) cases e materiais, (4) carreiras, parceiros, AI Journey, contato, (5) inglês via rota `[lang]` | por unidade: build, `--diff`, capturas, revisão independente |
| 4 | Remover WordPress: plugins, CSS Elementor, imagens em `src/assets` via `astro:assets`, redirects estáticos, `?p=`/`?page_id=` estático, tag que preserva `raw-html/` e scripts de dump | `grep -ri "wp-content\|elementor\|wpId\|originalUrl"` vazio no runtime |
| 5 | Endurecimento: Lighthouse, acessibilidade, `tools/check-links.mjs`, CI, Docker, limpeza, `adversarial-review` da branch | relatório final |

Arquivos compartilhados (CSS global, layouts) pertencem à fase 1; as unidades da fase 3 não os editam. Mudança necessária neles volta para a fase 1 como pedido.

Verificação a cada passo: `npm run build`, `node tools/snapshot-dist.mjs --diff docs/baseline/dist-snapshot.json`, `npm run check:routes`.

## `tools/snapshot-dist.mjs`

- `node tools/snapshot-dist.mjs <saida.json>`: por rota do `dist/`, grava title, canonical, description, robots, `lang`, nº de `<h1>`, nº de palavras do `<main>`, imagens e links internos, mais a lista de links internos já quebrados na base.
- `node tools/snapshot-dist.mjs --diff <base.json>`: sai com 1 em rota removida, mudança de title/canonical/description/robots/lang, queda de texto maior que 10%, ou link interno quebrado **novo**. A contagem de `<h1>` só falha se mudar e não for 1 (hoje há páginas com 2).
- Desvio do pedido: a base já tem 1435 links internos quebrados (medido). O `--diff` falha só nos quebrados novos e lista quantos herdados ainda existem; a fase 5 zera os herdados.
- Ao mudar um title ou texto de propósito (redesign), o snapshot é regravado no mesmo commit, com a razão no corpo da mensagem.

## Linha de base medida (fase 0, 17/12/2026)

| Medida | Valor |
|---|---|
| Páginas geradas (`index.html` em `dist/`) | 1872 (936 em `/en/`) |
| Tempo de build | 21,9 s de render; 31,7 s com `npm ci` |
| `dist/` | 296 MB |
| `public/wp-content/uploads` | 206 MB, 1164 arquivos (746 png, 276 jpg, 24 jpeg, 18 webp, 25 svg; 96 não são imagem: css, fontes) |
| `public/wp-content/plugins` | 16 MB (11 plugins, 41 arquivos citam elementor) |
| `public/wp-content/cache` e `themes` | 892 KB e 20 KB |
| `public/theme` | 5,5 MB |
| `raw-html/` | 82 MB |
| `npm run check:routes` | 388/388 URLs do WP presentes |
| Arquivos Markdown de conteúdo | 776 (360 blog, 7 cases, 21 pages; mesmo número em `en/`) |
| Com `wpId`, `originalUrl` e `contentSource` | 776 (todos) |
| Com `elementor` no Markdown | 40 |
| Com `wp-content` no Markdown | 776 |
| `src` fora do conteúdo: wpId / originalUrl / contentSource / wp-content / elementor | 3 / 2 / 1 / 8 / 16 arquivos |
| `public` (texto, fora de uploads/plugins): wp-content / elementor | 0 / 3 arquivos |
| `<h1>` por página | 1 em 1149; 2 em 721; 3 em 1; 5 em 1 |
| Páginas sem meta description | 14 |
| Uploads com mais de 500 KB | 141 arquivos |
| Cópias redimensionadas pelo WP (`-NNNxNNN`) | 429 arquivos, 27 MB |
| Links internos quebrados herdados | 1435 (maioria em `/en/`: links para slugs que não existem na versão inglesa) |

Os números batem com a referência da sessão anterior, exceto a contagem de imagens (a referência diz 1093; medi 1068 por extensão png/jpg/jpeg/webp, 1093 incluindo svg).

## Riscos

| Risco | Fase | Sinal | Resposta |
|---|---|---|---|
| Rota muda ao trocar `originalUrl` por `url` | 1 | `--diff` com rota removida; `check:routes` | migração por script idempotente; a rota vem do `originalUrl` antigo, byte a byte |
| Redesign derruba texto ou SEO | 2–3 | `--diff` (title, description, queda de texto) | snapshot só regravado com justificativa |
| DS não cobre footer, carousel, hero, paginação, card de post | 1 | `/_ds` | compor com tokens; listar como pedido ao DS |
| `bundle.css` importa Google Fonts | 1 | requisição externa no navegador | remover o import, self-host da variável |
| Tabs, carrosséis e contadores do Elementor perdidos no Markdown | 1–3 | comparar com `raw-html/` | ler `raw-html/` antes da fase 4; recriar em `.astro` |
| 721 páginas com `<h1>` duplicado | 3 | contagem de `<h1>` | corrigir no layout do post (fase 3.1) |
| Imagens: 1164 arquivos, caminhos nos Markdown e redirects | 4 | `check:routes`, links quebrados | script de reescrita idempotente, redirects estáticos, tag de preservação antes de apagar |
| Worktrees tocam arquivo compartilhado | 3 | `git diff --stat` por unidade | contrato de arquivos disjuntos; compartilhados só na fase 1 |
| Build de ~1900 páginas com otimização de imagem fica lento | 4 | tempo de build | cache de `astro:assets`, medir antes e depois |
| Links `/en/` quebrados herdados | 3.5 | `snapshot --diff` | rota `[lang]` com fallback explícito; decisão de produto se faltar tradução |

## Fora do escopo

CDN de imagens; novas funcionalidades; mudança de URL; conteúdo novo além do necessário para o DS.

## Fase 2 (piloto): resultado e ajustes para os briefs da fase 3

Migrados para `Layout.astro` e componentes do DS: home (PT e EN), `PostLayout` (todos os posts), `PageLayout` (todas as páginas do catch-all, com ou sem formulário HubSpot). Verificado com `tools/verify-pages.mjs` (desktop 1280 e mobile 390, axe com contraste 4.5:1, uma `<h1>`, sem overflow, sem requisição externa além de GTM/HubSpot) e `snapshot-dist --diff` limpo.

Ajustes que os briefs da fase 3 devem herdar:

- **Arquivos compartilhados continuam com a fase 1:** `Layout.astro`, `site.css`, `src/components/ds/*`. Quem precisar de um componente novo cria `src/components/ds/<Nome>.astro` (nome novo, sem editar os existentes) e avisa.
- **Páginas que ainda usam `BaseLayout` e componentes legados** (`BlogIndex`, `TaxonomyIndex`, cases, ai-journey, carreiras, contato, materiais, parceiros, solucoes): cada unidade troca para `Layout` + DS e, ao terminar, nenhum arquivo da sua unidade importa `BaseLayout`, `components/*.astro` legados nem `global.css`.
- **Componentes novos do piloto para reutilizar:** `TierColumns` (DS), `MaterialCard`, `PostCard`, `Carousel` (scroll-snap e marquee), `Tabs`.
- **Contraste:** `text-accent` só sobre `surface-page` e `surface-card`; sobre `surface-subtle` use `--blue-700` (regra em `site.css`). Verde e âmbar do DS não servem como texto: use `--success-text`, `--warning-text`, `--error-text`.
- **Markdown:** corpo sem `#` (a `<h1>` é do hero) e sem linhas `====` (viram cabeçalho setext). `snapshot-dist --diff` pega regressão de `<h1>`.
- **Animações do Elementor** (`data-anim`, motion de Tier) foram removidas, não portadas. Se quiserem de volta, é decisão de produto.
- **Imagens** continuam em `/wp-content/uploads` até a fase 4. Nada novo deve apontar para lá sem necessidade.
- Marca (decidido): "Digital Intelligence For Business" é a tagline principal e **só existe junto da logo** (a logo pode existir sem tagline; a tagline, nunca sem logo). Nunca como texto solto: use `<Logo tagline />` (lockups oficiais do DS). Hero da home e rodapé usam o lockup; o cabeçalho usa a logo sem tagline. "Fly your business" é slogan de campanha e fica como título do hero. Texto novo continua sem metáfora aeronáutica.

## Fase 3: resultado

Quatro unidades em worktrees separados, integradas por merge sem conflito, mais a unidade do inglês em série:

1. **Blog**: índice, categorias, tags, busca (`/blog/busca.json` por idioma), `PostLayout`. Componentes em `src/components/blog/`.
2. **Institucionais e Tiers**: `/solucoes/`, 18 páginas de Tier (PT e EN), política, denúncias, ouvidoria. `TierSections`, `TierOthers`, `DocToc`.
3. **Cases e materiais**: `/materiais/` com filtro por categoria, `CaseLayout`.
4. **Carreiras, parceiros, AI Journey, contato.**
5. **Inglês**: o espelho `src/pages/en/*` foi removido. Cada rota fixa vive uma vez em `src/pages/[...lang]/` (parâmetro opcional: `lang` indefinido gera a rota em português na raiz, `lang: "en"` gera `/en/...`), com `getStaticPaths` por `langPaths`/`bothLangs` (`src/lib/paths.ts`). O catch-all `[...slug].astro` serve os dois idiomas (`contentAllPaths`). O idioma continua vindo da URL (`langOf`).

Legados removidos: `BaseLayout`, `global.css`, `motion.ts` e os componentes antigos de `src/components/*.astro`.

Checagens novas: `npm run check:tokens` falha quando um `var(--x)` não está definido (token inexistente não quebra o build, só o layout).

## Fase 4: resultado

- Tag local `wp-archive-2026-12-17` aponta para o commit `4bdbe5d` (último estado com `raw-html/`, `scripts/`, `tools/extract_*.py`, plugins e Elementor). O push do tag foi recusado pelo proxy da sessão; o conteúdo continua em `4bdbe5d` na branch remota.
- Imagens: `public/wp-content/uploads` e `public/theme` foram para `src/assets/img/` (chave = caminho relativo, ex. `2024/05/foo.png`, `site/bg/x.jpg`). `src/lib/img.ts` resolve a chave (falha o build se não existir), `ds/Img.astro` gera WebP com srcset, og:image sai em JPEG 1200px. No Markdown o caminho é relativo e o Astro otimiza.
- 163 imagens referenciadas nunca existiram no dump (404 no WordPress): as marcações foram removidas.
- `tools/prune-originals.mjs` roda após o build: o Astro emite o original de toda imagem importada por glob, e o script remove os não referenciados.
- Redirects (nginx): `?p=`/`?page_id=` (`docker/legacy-ids.mjs`), `/wp-content/uploads/*` → versão otimizada (mapa gerado no build) ou 410, PDFs → `/files/`.
- Removidos: `raw-html/`, `scripts/`, extratores Python, `public/wp-content`, `public/theme`, `src/data/pages.json`, manifestos do dump, `data/site-chrome.json`, serviço `tools` do compose.

## Fase 5: resultado

- Links internos quebrados: de 1433 para 0 (`npm run check:links` falha se houver). Links para posts em inglês que apontavam para slugs do site antigo foram religados ao conteúdo equivalente por similaridade de título (revisado); páginas que não existem mais (landing pages, categorias antigas) viraram texto sem link; `/parcerias/*` → `/parceiros/`, produtos (mulesoft, kong…) → arquivo de tag.
- Hospedagem: Cloudflare Pages. Docker/nginx removidos; `_redirects`, `_headers` e a Function de `?p=` testados com `wrangler pages dev` (workerd).
- `robots.txt`, sitemap, página 404 própria, meta description nos 14 cases que não tinham.
- `/_ds/` fora da produção (`SITE_DS=1` inclui).
- Lighthouse (mobile, servidor local): desempenho 99–100, acessibilidade 100, SEO 100, boas práticas 96 (a perda é só o erro de console por GTM/HubSpot bloqueados no sandbox).
