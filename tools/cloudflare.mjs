// Pós-build para Cloudflare Pages: monta dist/_redirects e dist/_headers.
// Redirects estáticos (limite do Pages: 2000 estáticos + 100 dinâmicos, 1000 caracteres por linha).
// ?p=ID e ?page_id=ID não cabem em _redirects (não casa query string): ficam em functions/index.js.
import { readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";

const imagens = "dist/redirects/imagens.txt";
if (!existsSync(imagens)) throw new Error("dist/redirects/imagens.txt não existe: rode o build antes");
const images = readFileSync(imagens, "utf8").trim().split("\n");
rmSync("dist/redirects", { recursive: true });

const dynamic = [
  "/feed/ / 301",
  "/feed / 301",
  "/comments/feed/ / 301",
  "/:a/feed/ / 301",
  "/:a/feed / 301",
  "/:a/:b/feed/ / 301",
  "/:a/:b/:c/feed/ / 301",
  "/author/* / 301",
];
const map = JSON.parse(readFileSync("data/url-map.json", "utf8"));
const moved = map
  .filter((e) => e.redirectTo)
  .flatMap((e) => [`${e.path} ${e.redirectTo} 301`, `/en${e.path} /en${e.redirectTo} 301`]);
const redirects = [...dynamic, ...moved, ...images];
const staticCount = images.length + moved.length + 1;
if (staticCount > 2000) throw new Error(`${staticCount} redirects estáticos: o Cloudflare Pages aceita 2000`);
if (redirects.some((l) => l.length > 1000)) throw new Error("linha de _redirects com mais de 1000 caracteres");
writeFileSync("dist/_redirects", redirects.join("\n") + "\n");

writeFileSync(
  "dist/_headers",
  `/_astro/*
  Cache-Control: public, max-age=31536000, immutable
/files/*
  Cache-Control: public, max-age=86400
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
`,
);
console.log(`cloudflare: _redirects com ${redirects.length} regras (${images.length} de imagens/PDFs, ${moved.length} de páginas movidas) e _headers`);
