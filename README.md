# site-vertigo

Site institucional da Vertigo (vertigo.com.br): [Astro](https://astro.build) 7, saída 100% estática, no
Vertigo Design System (DS). O Markdown do repositório é a fonte do conteúdo. Publica no **Cloudflare Pages**.

```bash
npm install
npm run dev              # http://localhost:4321 (inclui o catálogo /_ds/)
npm run build            # gera dist/ (ver "Build")
npm run check:routes     # toda URL de data/url-map.json existe em dist/
npm run check:links      # nenhum link/asset interno quebrado em dist/ (falha se houver)
npm run check:tokens     # todo var(--x) usado nos estilos está definido nos tokens
```

Node 22 (`.node-version`). O CI (`.github/workflows/ci.yml`) roda `npm test`, o build e os três checks a cada push e PR.

## Publicação (Cloudflare Pages)

- Build command `npm run build`, output `dist`, variável `NODE_VERSION=22` (ou o `.node-version`).
- O build termina gerando `dist/_redirects` e `dist/_headers` (`tools/cloudflare.mjs`) e `dist/404.html`.
- `_redirects`: as URLs antigas de imagem (`/wp-content/uploads/…` → versão otimizada em `/_astro/`, PDFs → `/files/`),
  `/feed/` e `/author/*` → `/`. Limites do Pages: 2000 regras estáticas, 100 dinâmicas; o script falha se estourar.
- `functions/index.js` (Pages Function, só para `/`): `/?p=ID` e `/?page_id=ID` → 301 para a URL do conteúdo
  (`data/url-map.json`, campo `legacyId`). `_redirects` não casa query string, por isso é uma Function.
- `functions/api/manifestacao.js` (`POST /api/manifestacao`): recebe os formulários da Ouvidoria e do Canal de Denúncias, confere o Turnstile e envia por e-mail (Resend). Regras compartilhadas com o navegador em `src/lib/manifestacao.js`; testes em `test/` (`npm test`). Configuração no Pages:
  - variável de build `PUBLIC_TURNSTILE_SITE_KEY` (chave pública do site Turnstile). Sem ela as páginas não mostram o formulário e exibem o aviso com o e-mail do canal. Para testar, a Cloudflare publica a chave `1x00000000000000000000AA` (sempre passa);
  - secrets `RESEND_API_KEY` e `TURNSTILE_SECRET`, e variável `MAIL_FROM` (por exemplo `Site Vertigo <nao-responder@avisos.vertigo.com.br>`, domínio já verificado no Resend, região São Paulo). Sem elas o endpoint responde 503 e o formulário mostra o e-mail do canal;
  - regra de rate limit do Cloudflare para `POST /api/manifestacao` (por exemplo 5 por minuto por IP), configurada no painel.
- `_headers`: cache imutável em `/_astro/*` e cabeçalhos básicos de segurança.
- `/robots.txt` e `sitemap-index.xml` (`@astrojs/sitemap`).
- O catálogo `/_ds/` só entra no build com `SITE_DS=1`.

## Conteúdo

| Caminho | O que é |
|---|---|
| `src/content/{pages,blog,cases}` | Markdown em português; `src/content/en/…` o mesmo em inglês |
| `src/content.config.ts` | Schemas (estritos): `url` (caminho público completo), `lang`, `status`, `seo`, `featuredImage`… |
| `src/data/home.json`, `materiais-*.json`, `site.ts` | Dados da home, dos materiais e globais (menu, HubSpot, GTM) |
| `data/url-map.json`, `categories.json`, `tags.json`, `case-categorias.json` | URLs que precisam existir e taxonomias |

- A rota de cada conteúdo vem do campo `url`, não do nome do arquivo (`src/lib/routes.ts`). Entradas com `status` ≠ `publish` são ignoradas e duas entradas na mesma URL derrubam o build.
- Português na raiz, inglês em `/en/…`. Uma rota só serve os dois (`src/pages/[...lang]/…`, helpers em `src/lib/paths.ts`); o idioma vem da URL (`src/lib/i18n.ts`).
- `trailingSlash: "always"`, `build.format: "directory"`. Posts ficam na raiz (`/slug/`).

## Imagens

Ficam em `src/assets/img/` e passam pelo `astro:assets` (WebP, srcset).
- No Markdown: caminho relativo (`![alt](../../assets/img/2024/05/foo.png)`).
- Frontmatter, JSON e páginas: a **chave** da imagem, o caminho relativo a `src/assets/img` (`2024/05/foo.png`).
  `src/lib/img.ts` resolve a chave e falha o build se ela não existir; o componente `ds/Img.astro` renderiza.
- `og:image` sai em JPEG 1200px. O Astro emite também os originais; `tools/prune-originals.mjs` (parte do `build`) apaga os que nenhum arquivo referencia.

## Design system

- Tokens em `src/styles/ds/tokens.css`, estilos do site em `src/styles/site.css`; só tokens, nunca valor de cor direto.
- Componentes do DS em `src/components/ds/`, de blog em `components/blog/`, da home em `components/home/`. Ícones: `ds/Icon.astro` (Material Symbols Rounded). Logo e asa só dos SVGs do DS (`src/assets/ds/`).
- A tagline "Digital Intelligence For Business" aparece sempre junto do logo (`<Logo tagline />`), nunca como texto solto.
- `npm run dev` e `/_ds/` mostram o catálogo de componentes.
- Origem, decisões e pedidos ao DS: `docs/PLANO-MIGRACAO-DS.md`. Estado, backlog e pendências da migração: `docs/ROADMAP.md`. Decisões de arquitetura e a motivação de cada uma: `docs/adr/`.

## Verificação

- `node tools/verify-pages.mjs --base http://localhost:PORT --out <dir> /rota/ …`: Playwright em desktop e mobile, axe (contraste, alt, label, nome de link e botão), um `<h1>`, fonte carregada, overflow, requisições externas e capturas de tela.
- `node tools/snapshot-dist.mjs <saida.json>` e `--diff <base.json>`: compara rotas, título, canonical, description, robots, h1 e volume de texto entre dois builds (`docs/baseline/` tem o da fase 0).

## Histórico

O site veio de um dump estático do WordPress/Elementor. Os scripts do dump, o HTML capturado, os plugins e o Elementor foram removidos na fase 4; o estado anterior está no commit `4bdbe5d` (tag `wp-archive-2026-12-17`).

## Pendências de conteúdo

- `/sobre/` em português é texto de exemplo (lorem ipsum) e precisa de conteúdo real.
- `/canal-de-denuncias/` e `/ouvidoria/`: o formulário só aparece depois de configurar o Turnstile e o Resend no Pages (ver Publicação) e de o Comitê aprovar o destino (ADR 0009).
- Os formulários HubSpot continuam em português, exceto o do WhatsApp em `/en/`.
- Texto alternativo de muitas imagens deriva do nome do arquivo.
