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
3. **Confirmar em produção** (não dá para testar no sandbox): formulário HubSpot do `/contato/` renderiza, GTM `GTM-M7B49TS` dispara, redirects com o domínio real.

## Tarefa manual: tag de arquivo do WordPress
O push de tags é recusado pelo proxy das sessões do Claude. O commit `4bdbe5d` (último estado com WordPress) já está na `main`.
De uma máquina com acesso:

```bash
git fetch origin && git tag wp-archive-2026-12-17 4bdbe5d && git push origin wp-archive-2026-12-17
```

## Corte de DNS (a detalhar)
- Apontar `vertigo.com.br` e `www` para o Pages; `www` → apex em 301.
- `en.vertigo.com.br/<caminho>` → `vertigo.com.br/en/<caminho>` em 301, preservando o caminho (o site atual já serve o inglês nesse host).
- `blog.vertigo.com.br` não resolve em DNS hoje; decidir se vira 301 para o apex. `materiais.vertigo.com.br` continua externo (decidido).
- Baixar o TTL dias antes; manter o WordPress no ar por alguns dias para reverter (plano de rollback).
- Depois: enviar `https://vertigo.com.br/sitemap-index.xml` ao Search Console, observar 404s e cobertura por 2 a 4 semanas.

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
- **Dados estruturados (JSON-LD):** o site atual emite schema (Yoast: Article, WebPage, Organization). O novo não emite nenhum. Adicionar Article nos posts, Organization e BreadcrumbList.
- **Consentimento de cookies/LGPD:** não há banner no site novo; confirmar se o site atual tem e se o GTM/HubSpot exigem consentimento.
- **Feed RSS:** `/feed/` hoje redireciona para a home. Decidir se gera um RSS real do blog.
- Cabeçalhos de segurança além do básico (CSP, HSTS) no `_headers`.
- Acompanhar Core Web Vitals reais (Cloudflare Web Analytics ou Search Console) depois do corte.
- Preview por PR no Cloudflare Pages e um fluxo de publicação para quem escreve (hoje é Markdown no Git).
- Revisar o `og:image` e o Twitter card dos tipos de página (verificar com um debugger de compartilhamento).

## Pedidos ao Design System
Footer, carrossel, hero de página interna, paginação, card de post, chip de filtro, breadcrumb, card com ícone, card de fase numerada;
tokens de tint por tom para Badge e Alert; cores de texto de sucesso e alerta não passam 4,5:1; `text-accent` com 4,23:1 sobre `surface-subtle`;
Navbar sem mega menu nem seletor de idioma; escala de espaçamento sem `space-5/10/14`; colisão com a classe global `.grid`;
Input sem `role=search`; Icon como SVG inline; subconjunto de fonte divergente.
