# Docker (desenvolvimento)

Docker aqui é só para desenvolvimento. Produção ainda não está definida.

```bash
docker compose up -d dev                       # astro dev com hot reload -> http://localhost:4322
docker compose logs -f dev
docker compose --profile preview up -d --build preview   # build de produção + nginx -> http://localhost:8081
docker compose down                            # para tudo (volumes ficam; -v apaga)
```

Portas configuráveis por `.env` ou variável: `DEV_PORT` (4322), `PREVIEW_PORT` (8081).
A 4321 fica livre para o `npm run dev` do host.

## dev

- O código é montado do host, e as edições recarregam a página.
- `node_modules` e `.astro/` ficam em **volumes do container**. O container usa binários Linux
  (esbuild, rollup) e não mexe no `node_modules` nem no lock `.astro/dev.json` do macOS, então
  `npm run dev` no host e o container podem rodar ao mesmo tempo.
- Quando o `package-lock.json` muda, o entrypoint roda `npm ci` sozinho ao subir o container.
- O bind mount do Docker Desktop não entrega eventos de arquivo, por isso o watcher usa polling
  (`CHOKIDAR_USEPOLLING`). Isso custa ~15% de CPU com o container ocioso. `DEV_POLLING=0`
  desliga o polling e zera a CPU, mas aí o hot reload para de funcionar.
  `dist/` fica oculto no container para o polling não varrê-lo.

## preview

`docker/Dockerfile` (alvo `preview`) roda `npm run build` e `check:routes`. O build **falha** se
faltar alguma URL de `data/url-map.json`. Depois serve o `dist/` com nginx (`docker/nginx.conf`):

- gzip e `Cache-Control: immutable` em `/_astro/`; `/healthz` para o healthcheck.
- As URLs antigas do site (do tempo do WordPress) que o Astro não gera:

| URL | vertigo.com.br antes | preview |
|---|---|---|
| `/?p=ID`, `/?page_id=ID` | 301 → URL do conteúdo | 301 (map gerado de `data/url-map.json` por `docker/legacy-ids.mjs`) |
| `/wp-content/uploads/…` (imagens) | arquivo original | 301 → versão otimizada em `/_astro/` (map gerado no build, `src/pages/redirects/imagens.map.ts`; `-300x200` cai no original); 410 se a imagem não existe mais |
| `/feed/`, `/…/feed/`, `/author/…` | 301 → `/` | igual |
| `/wp-admin/` | 302 → `/404/` | igual |
| `/wp-login.php` | 403 | igual |
| `/wp-json/`, `/sitemap_index.xml`, `/robots.txt` | 200 | 404 (tratado na fase 5) |

Os maps ficam em `/etc/nginx/`, fora da raiz pública: o Dockerfile move `dist/redirects/imagens.map` para lá.
