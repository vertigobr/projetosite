# Roadmap da migração do site da Vertigo

Estado em 18/12/2026. Decisões e método: `docs/PLANO-MIGRACAO-DS.md`. Operação e verificação: `README.md`.
Hospedagem: Cloudflare Pages (preview em https://vertigo-site-pages.pages.dev/, ainda sem o domínio de produção).

## Já feito
- **Fases 0 a 5** (PR `vertigobr/projetosite#1`, na `main`): Astro 7 sobre o Vertigo Design System, Markdown como fonte da verdade,
  imagens otimizadas no repositório, sem WordPress, Docker ou nginx. 1898 páginas, 405 URLs do mapa antigo atendidas
  (403 páginas + 2 redirects 301), `check:routes`, `check:links` e `check:tokens` verdes, CI no GitHub.
- **Cloudflare Pages:** `_redirects` (imagens e PDFs antigos, feeds, `/author/*`, páginas movidas), `_headers` (cache imutável de `/_astro/*`),
  Function para `/?p=ID` e `/?page_id=ID`, `robots.txt`, sitemap (`sitemap-index.xml`), 404 com a marca.
- **Comparação com o site atual** (388 URLs, 18/12/2026): todas respondem 200 nos dois; 98,7% dos parágrafos presentes.
- **Importação do que o site atual tem a mais:** 4 posts de agentes de IA, 10 cases em `/cases/<slug>/`, `/cases/`,
  `/categorias/cases/`, `/categorias/ebooks/`; redirects `/sobre/` → `/carreiras/` e `/o-que-sao-microsservicos/` → `/as-vantagens-da-arquitetura-de-microsservicos/`;
  título e description de `/parceiros/`.
- **Idioma:** posts sem tradução desabilitam o botão do outro idioma e não emitem `hreflang`.
- **Lighthouse local (mobile):** performance 99–100, acessibilidade 100, SEO 100.

## Pendências que bloqueiam o corte de DNS
1. **Formulários de Ouvidoria e Canal de Denúncias.** No site atual são Elementor Pro, não HubSpot. Falta decidir o destino
   (HubSpot ou outro) e criar os formulários. Especificação e passos em `docs/FORMULARIOS-OUVIDORIA-DENUNCIAS.md`.
   Enquanto isso as páginas mostram um aviso com o e-mail de cada canal; remover o aviso ao ligar o formulário.
2. **Plano de corte de DNS** (hoje não existe): ver "Corte de DNS" abaixo.
3. **Consentimento de cookies:** definir o CMP (ver "Pesquisas e decisões abertas"). O site atual tem banner e o novo não.
4. **Confirmar em produção** (não dá para testar no sandbox): formulário HubSpot do `/contato/` renderiza, GTM `GTM-M7B49TS` dispara, redirects com o domínio real.

## Tarefa manual: tag de arquivo do WordPress
O push de tags é recusado pelo proxy das sessões do Claude. O commit `4bdbe5d` (último estado com WordPress) já está na `main`.
De uma máquina com acesso:

```bash
git fetch origin && git tag wp-archive-2026-12-17 4bdbe5d && git push origin wp-archive-2026-12-17
```

## Corte de DNS (a detalhar)
Os domínios de produção passam a apontar para o Cloudflare. Pontos a fechar:
- **Todos os hostnames do site atual, não só o apex.** `vertigo.com.br` e `www` viram domínios personalizados do projeto Pages; `www` → apex em 301.
  `en.vertigo.com.br/<caminho>` (hoje serve o inglês com os mesmos slugs) → `vertigo.com.br/en/<caminho>` em 301, por Redirect Rule ou Bulk Redirects do Cloudflare
  (não cabe no `_redirects` do Pages, que é por host único). Antes do corte, rodar o crawl da seção "Teste de paridade" também no host `en.`.
- `blog.vertigo.com.br` não resolve em DNS hoje: decidir se vira 301 para o apex. `materiais.vertigo.com.br` continua externo (decidido).
- **Não mexer em e-mail:** trocar só os registros A/CNAME do site; MX, SPF, DKIM e DMARC ficam como estão.
- Baixar o TTL dias antes. **WordPress: parar o servidor, não apagar.** Manter a máquina e o banco (snapshot) por 30 dias; rollback = reapontar o DNS e religar.
- Depois: enviar `https://vertigo.com.br/sitemap-index.xml` ao Search Console, acompanhar 404s e cobertura por 2 a 4 semanas.

## Teste de paridade antes do corte (a automatizar)
Transformar `cmp2.mjs` (hoje só no scratchpad da sessão) numa ferramenta em `tools/`: baixa os sitemaps do site atual (PT e host `en.`),
compara status, redirects, title, description, canonical e texto com o preview e lista diferenças. Rodar no dia do corte e logo depois, contra o domínio real.

## Pesquisas e decisões abertas
- **Consentimento de cookies (verificado).** O site atual usa o plugin CookieYes (`cookie-law-info` 3.5.10): banner "Aceitar todos", categorias
  Necessário, Funcional, Analíticos, Desempenho e Anúncio, todas desligadas por padrão. O GTM (`GTM-M7B49TS`) carrega sempre; não dá para ver daqui se o
  container respeita o consentimento (a configuração está no GTM, e o sandbox não o alcança). O site novo não tem banner e carrega o GTM também.
  Como a configuração do plugin mora no banco do WordPress, não há chave para reaproveitar. Pesquisar: CMP gerenciado (CookieYes cloud, Cookiebot, banner do HubSpot,
  que já temos) + Google Consent Mode v2 no GTM; revisar a Política de Privacidade. Pedir a alguém com acesso que exporte o container do GTM e a lista de tags.
- **Feed RSS.** Hoje `/feed/` e variantes redirecionam para a home. Pesquisar: `@astrojs/rss` gerando `/feed.xml` (PT) e `/en/feed.xml`, com `<link rel="alternate" type="application/rss+xml">`
  no `<head>`; manter `/feed/` com um rewrite 200 no `_redirects` para o XML (leitores de feed antigos pedem `/feed/`); decidir se o feed leva o texto completo ou só o resumo; feeds por categoria.
- **Fluxo de publicação (decisão).** Hoje é Markdown no Git. Pesquisar: (a) Cloudflare Pages com preview por branch (`<branch>.vertigo-site-pages.pages.dev`), com uma branch `staging`
  de URL estável para revisão de conteúdo e PR para a `main`; (b) fork ou repositório dedicado para quem escreve, sem acesso à produção; (c) CMS sobre Git para quem não usa Git
  (Decap CMS, Pages CMS, TinaCMS); (d) o `status: draft` do frontmatter já existe e agendamento por data pode vir de um build disparado por cron (deploy hook do Pages).
  Definir quem aprova, o checklist de publicação (descrição, imagem, categorias, link interno) e se o CI bloqueia merge com link quebrado (já bloqueia).

## Backlog de conteúdo
- **Congelar ou sincronizar o conteúdo:** o site atual continua recebendo posts (4 apareceram depois do dump). Definir a data de corte e reimportar o que sair até lá.
- Posts novos sem versão em inglês (os 4 de IA). Traduzir ou aceitar o botão desabilitado.
- `/materiais/` perdeu a paginação de 6 itens e a busca por texto (filtra só por categoria).
- `materiais-en.json`: títulos e descrições trocados em alguns itens; o case `devsecops-nativo` em EN não tem meta description.
- Alt text das imagens derivado do nome do arquivo (baixa qualidade).
- ~143 links viraram texto simples na reescrita (alguns "LEARN MORE" e "Leia também" sem destino); posts ainda têm links para o `blog.vertigo.com.br` morto.
- `/category/blog/page/N/` duplica `/blog/page/N/`.
- Imagens antigas com sufixo de tamanho (`-300x200`) não têm fallback no Cloudflare; checar nos logs após o corte.
- Meta description dos posts é gerada do resumo e às vezes sai ruim (ex.: Política de Privacidade).

## Backlog técnico e de SEO
- **Dados estruturados (JSON-LD).** Não é sitemap: é um bloco `<script type="application/ld+json">` no `<head>` com dados schema.org que o Google usa para entender a página
  e gerar resultados enriquecidos. O site atual emite (Yoast): WebPage, Article nos posts, Organization e WebSite. No Astro: um componente `JsonLd.astro` recebe um objeto e emite
  `JSON.stringify` (escapando `<`), usado em `Layout.astro` (Organization, WebSite) e `PostLayout.astro` (Article com autor, datas, imagem e `mainEntityOfPage`, mais BreadcrumbList).
  Validar com o Rich Results Test e comparar com o schema do site atual. Esforço: pequeno, sem dependência.
- Cabeçalhos de segurança além do básico (CSP, HSTS) no `_headers`, depois de inventariar os hosts de GTM, HubSpot e fontes.
- Core Web Vitals reais (Cloudflare Web Analytics ou Search Console) depois do corte; orçamento de performance no CI (Lighthouse CI).
- `hreflang` também no sitemap (hoje só no `<head>`).
- Revisar `og:image` e card de compartilhamento por tipo de página com um debugger de compartilhamento.
- Reconhecer o que o WordPress fazia sozinho e hoje não existe: reCAPTCHA v3 nos formulários do Elementor (os do HubSpot têm proteção própria), GTranslate (o inglês agora é texto estático, revisar a tradução),
  busca e filtros do JetEngine.
- O widget de WhatsApp e o formulário da newsletter do rodapé dependem do HubSpot: confirmar em produção.
- Tamanho do repositório: `.git` com ~200 MB e `src/assets` com ~158 MB (imagens originais). Aceitável hoje; avaliar Git LFS ou um bucket de originais se crescer.
- Manutenção: Dependabot ou Renovate, política de versão do Node, revisão trimestral de links externos mortos.

## Outras sugestões (a priorizar)
- **Priorizar a revisão visual por tráfego:** pegar as 20 páginas mais visitadas (Search Console ou GA) e fazer revisão humana de conteúdo e layout com os donos, antes do corte.
- **Inventário de analytics:** listar tags, gatilhos e eventos do GTM e do HubSpot (envio de formulário, clique no WhatsApp, download de material) e provar a paridade no site novo.
- **Política de redirects daqui para frente:** quem renomeia um slug registra o redirect em `data/url-map.json` (`redirectTo`); o CI já valida destino e regra.
- **Revisão do inglês:** o texto de `/en/` veio de tradução automática; revisar as páginas principais e decidir se os 4 posts novos serão traduzidos.
- **Monitoramento:** uptime com alerta, regras de WAF e de bots no Cloudflare, e alerta de pico de 404.
- **Acessibilidade:** auditoria humana (leitor de tela, teclado) além do axe, e declaração de acessibilidade se aplicável.
- **Titularidade:** registrar quem é dono da conta Cloudflare, do domínio e do repositório, e quem pode fazer o corte.

## Pedidos ao Design System
Footer, carrossel, hero de página interna, paginação, card de post, chip de filtro, breadcrumb, card com ícone, card de fase numerada;
tokens de tint por tom para Badge e Alert; cores de texto de sucesso e alerta não passam 4,5:1; `text-accent` com 4,23:1 sobre `surface-subtle`;
Navbar sem mega menu nem seletor de idioma; escala de espaçamento sem `space-5/10/14`; colisão com a classe global `.grid`;
Input sem `role=search`; Icon como SVG inline; subconjunto de fonte divergente.
