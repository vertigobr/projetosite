# Roadmap da migração do site da Vertigo

Estado em 18/12/2026. Decisões e método: `docs/PLANO-MIGRACAO-DS.md`. Operação e verificação: `README.md`.
Decisões de arquitetura: `docs/adr/` (índice abaixo). Hospedagem: Cloudflare Pages (preview em https://vertigo-site-pages.pages.dev/, ainda sem o domínio de produção).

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
- **Consentimento de cookies:** banner próprio (`CookieConsent.astro`) com as 5 categorias do CookieYes, cookie `vtg_consent` (365 dias), link "Preferências de cookies" no rodapé e
  Google Consent Mode v2 (`src/scripts/consent-default.js`, tudo negado até a escolha). Falta o lado do GTM (ver pendência 3).
- **Dados estruturados:** JSON-LD (`src/lib/schema.ts`) em todas as páginas: Organization, WebSite, WebPage; nos 722 posts também Article e BreadcrumbList.
- **Idioma:** posts sem tradução desabilitam o botão do outro idioma e não emitem `hreflang`.
- **Lighthouse local (mobile):** performance 99–100, acessibilidade 100, SEO 100.

## Pendências que bloqueiam o corte de DNS
1. **Formulários de Ouvidoria e Canal de Denúncias** (ADR 0009). Implementados: Pages Function `functions/api/manifestacao.js` com Turnstile e Resend, formulário nas 4 páginas, testes (`npm test`).
   Estado em 21/12/2026:
   - Domínio de envio `avisos.vertigo.com.br` verificado no Resend (São Paulo). Chave de API só de envio, restrita a esse domínio.
   - Site Turnstile "Site Vertigo - Ouvidoria e Denuncias" criado na conta Cloudflare da Vertigo (`vertigo.com.br` e `vertigo-site-pages.pages.dev`).
   - No Pages, o ambiente de **preview** tem as variáveis do formulário, com `DESTINO_OUVIDORIA` e `DESTINO_DENUNCIA` apontando para a equipe e o assunto marcado `[TESTE]`; a lista completa por ambiente está em `docs/FORMULARIOS-OUVIDORIA-DENUNCIAS.md`. O ambiente de **produção** foi ligado em 21/12/2026, com os destinos reais (`ouvidoria@` e `comite.integridade@`), a mesma chave do Resend do preview e sem `ASSUNTO_PREFIXO`. Verificado em `vertigo-site-pages.pages.dev`: o formulário aparece nas 4 páginas e o endpoint recusa envio sem token do Turnstile (400). **Não verificado:** um envio real na produção; mandar uma manifestação de verdade e confirmar a chegada nas duas listas.
   - O Comitê aprovou o destino por e-mail (21/12/2026).
   - O primeiro teste no preview foi entregue pelo Resend ao servidor de e-mail da Vertigo, mas não apareceu na caixa `ouvidoria@`: investigar no Admin do Google (grupo com postagem restrita, spam ou quarentena) antes de ligar a produção.
   - **Não verificado:** o endpoint no ar, o widget real do Turnstile e o envio real pelo Resend (o sandbox das sessões do Claude não alcança esses hosts). Fazer um envio de teste em cada canal no preview.
   Falta:
   - (a) o Comitê e o jurídico aprovarem o destino por e-mail (perguntas no ADR 0009);
   - (b) testar um envio real em cada canal no preview e conferir que o e-mail cai na caixa de entrada, não no spam. Avisar quem lê as caixas, porque o teste chega de verdade;
   - (c) liberar o remetente `avisos.vertigo.com.br` no filtro de spam das duas caixas (quem administra o e-mail);
   - (d) feito: variáveis gravadas no ambiente de produção do Pages e novo deploy da `main` (a chave do Resend é a mesma do preview; se for revogada, atualizar nos dois ambientes);
   - (e) exportar o que o Elementor guardou antes de desligar o WordPress.

   **Sem rate limit por enquanto.** A conta Cloudflare da Vertigo não tem nenhuma zona (o DNS ainda está no Route 53), então não há regra de WAF para `POST /api/manifestacao`. Até o corte de DNS a única proteção contra abuso é o Turnstile, mais o campo-isca e a validação no servidor.
   Se a zona `vertigo.com.br` for para a Cloudflare no corte, criar a regra (por exemplo, poucas requisições por minuto por IP). No plano gratuito o rate limiting tem limites menores; conferir o que o plano permite.
   Sem a chave pública do Turnstile no build, as páginas mostram o aviso com o e-mail de cada canal.
2. **Plano de corte de DNS** (hoje não existe): ver "Corte de DNS" abaixo.
3. **GTM respeitar o consentimento:** o site já envia o Consent Mode v2, mas cada tag do container `GTM-M7B49TS` precisa ter "Consent Settings" (analytics_storage, ad_storage…).
   Exige acesso ao GTM; exportar o container e revisar tag por tag. Rever também o texto da Política de Privacidade (cookies) com o jurídico.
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
- **Consentimento de cookies: implementado, falta validar.** O site atual usava o CookieYes (plugin `cookie-law-info`); o novo tem banner próprio e Consent Mode v2.
  Limites conhecidos: o CookieYes mantinha registro de consentimentos e geolocalização (não replicados); os formulários do HubSpot podem gravar o cookie `hubspotutk`
  (hoje o script `js.hsforms.net` carrega sem consultar `vtg_consent`, apesar de o banner listar formulários em "Funcionais"; decidir com o jurídico entre tratar o formulário como necessário, atrasar o script até haver consentimento funcional ou usar `_hsp.push(['doNotTrack'])`); decidir se vale migrar para um CMP gerenciado (CookieYes cloud, Cookiebot) se o jurídico exigir prova de consentimento.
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
- **JSON-LD (feito):** validar uma amostra no Rich Results Test e no validador do schema.org depois que houver URL pública, e comparar com o schema do site atual (o Yoast também emitia `Person` do autor e `ImageObject` por página).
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

## ADRs
- 0001 Cloudflare Pages e redirects
- 0002 Markdown como fonte da verdade
- 0003 Imagens otimizadas no repositório
- 0004 URLs atuais como contrato
- 0005 Redesenho sobre o Design System
- 0006 Internacionalização
- 0007 Consentimento de cookies
- 0008 Datas do frontmatter
- 0009 Formulários de Ouvidoria e Denúncias (proposto; implementado, falta aprovação e configuração)
