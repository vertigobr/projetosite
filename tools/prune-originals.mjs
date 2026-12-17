// Pós-build: remove de dist/_astro as imagens raster que nenhum arquivo do dist referencia.
// O Astro emite o original de toda imagem importada (inclusive as que só viram metadado para o <Image>),
// e isso dobraria o tamanho do dist. Imprime o que removeu; falha se não achar dist/_astro.
import { existsSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const root = "dist";
const assets = join(root, "_astro");
if (!existsSync(assets)) throw new Error("dist/_astro não existe: rode o build antes");

const TEXT = /\.(html|css|js|mjs|json|map|xml|txt|svg)$/;
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });

const referenced = new Set();
for (const f of walk(root)) {
  if (!TEXT.test(f)) continue;
  for (const [, name] of readFileSync(f, "utf8").matchAll(/_astro\/([^\s"'(),<>]+\.(?:png|jpe?g|gif|webp|avif))/g)) referenced.add(name);
}

let removed = 0, bytes = 0;
for (const name of readdirSync(assets)) {
  if (!/\.(png|jpe?g|gif|webp|avif)$/.test(name) || referenced.has(name)) continue;
  const p = join(assets, name);
  bytes += statSync(p).size;
  rmSync(p);
  removed++;
}
console.log(`prune-originals: ${removed} imagens sem referência removidas (${(bytes / 1048576).toFixed(0)} MB), ${referenced.size} mantidas`);
