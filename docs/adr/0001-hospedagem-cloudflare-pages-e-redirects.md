# 0001. Hospedar no Cloudflare Pages e tratar redirects no próprio Pages

- **Status:** Aceito
- **Data:** 2026-12-17
- **Decisores:** André (Vertigo), com a análise da sessão de migração

## Contexto
O site é 100% estático (Astro). A migração mantém todas as URLs do WordPress (ver ADR 0004), então o destino precisa fazer 301 em larga escala sem servidor de aplicação.
Há três famílias de redirect: imagens e PDFs antigos de `/wp-content/uploads/` (643 regras, o destino tem hash no nome), páginas movidas e feeds (poucas regras), e links curtos `/?p=ID` e `/?page_id=ID`.

## Decisão
Publicar no Cloudflare Pages, com deploy a partir do GitHub. O pós-build `tools/cloudflare.mjs` gera `dist/_redirects` e `dist/_headers`.
Os links `/?p=ID` ficam numa Pages Function só para a rota `/` (`functions/index.js`), lendo `legacyId` de `data/url-map.json`.

## Motivação
O próprio André fechou a escolha: o Pages roda o site estático e suporta redirects, que é o que preserva o SEO. A primeira proposta da migração incluía uma imagem Docker com nginx; foi descartada porque não há nada para executar além de arquivos estáticos, e a imagem só acrescentaria um serviço para manter.
Redirects na borda respondem antes de qualquer HTML e não exigem ligar o WordPress.

## Alternativas consideradas
- **Docker com nginx:** serve os mesmos arquivos, mas cria um runtime sem necessidade. Removido do repositório (`docker/`, `compose.yaml`).
- **Manter o WordPress só para redirecionar:** mantém a superfície de ataque e a manutenção que a migração quer eliminar.

## Consequências
- Limites do `_redirects`: 2000 regras estáticas, 100 dinâmicas, 1000 caracteres por linha; o build falha se passar. Hoje: 655 regras.
- O `_redirects` não casa query string: por isso a Function de `?p=ID`.
- O `_redirects` vale para um host só. `www`, `en.vertigo.com.br` e `blog.vertigo.com.br` exigem Redirect Rules do Cloudflare (ver `docs/ROADMAP.md`).
- Página movida entra em `data/url-map.json` com `redirectTo`; o `check:routes` valida destino e regra.
- Dependemos do Cloudflare para hospedagem e redirects. O build é um diretório estático, então migrar de provedor é recriar `_redirects`/`_headers`.
