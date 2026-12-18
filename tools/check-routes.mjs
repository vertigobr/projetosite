// Verifica se toda URL do mapa antigo (data/url-map.json) existe em dist/ ou, quando tem redirectTo, se o destino existe e há o 301 em dist/_redirects.
import { existsSync, readFileSync } from "node:fs";

const map = JSON.parse(readFileSync("data/url-map.json", "utf8"));
const redirects = existsSync("dist/_redirects") ? readFileSync("dist/_redirects", "utf8").split("\n") : [];
const built = (path) => existsSync(`dist/${decodeURI(path).replace(/^\//, "")}index.html`);
const problems = [];
for (const { path, type, redirectTo } of map) {
  if (!redirectTo) {
    if (!built(path)) problems.push(`FALTANDO ${type.padEnd(6)} ${path}`);
    continue;
  }
  if (built(path)) problems.push(`REDIRECT ${path}: a página ainda existe em dist/`);
  if (!built(redirectTo)) problems.push(`REDIRECT ${path}: destino ${redirectTo} não existe`);
  if (!redirects.includes(`${path} ${redirectTo} 301`)) problems.push(`REDIRECT ${path}: regra ausente em _redirects`);
}
const moved = map.filter((m) => m.redirectTo).length;
console.log(`${map.length - problems.length}/${map.length} URLs do mapa ok (${map.length - moved} páginas em dist/, ${moved} redirects 301)`);
for (const p of problems) console.log(`  ${p}`);
process.exit(problems.length ? 1 : 0);
