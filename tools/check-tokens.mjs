#!/usr/bin/env node
// Falha se algum var(--token) usado em src/ não for definido em lugar nenhum (tokens do DS, site.css ou propriedade local do componente).
// Um token inexistente não dá erro de build: o CSS cai no valor inicial e o layout quebra em silêncio.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const ROOT = new URL("../src/", import.meta.url).pathname;
const files = [];
(function walk(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if ([".astro", ".css"].includes(extname(p))) files.push(p);
  }
})(ROOT);

const defined = new Set();
const uses = [];
for (const f of files) {
  const s = readFileSync(f, "utf8");
  for (const m of s.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)) defined.add(m[1]);
  for (const m of s.matchAll(/(?:^|[^\w-])--([a-zA-Z0-9-]+)\s*[:=]/g)) defined.add(`--${m[1]}`);
  for (const m of s.matchAll(/var\(\s*(--[a-zA-Z0-9-]+)\s*(,)?/g)) {
    const line = s.slice(0, m.index).split("\n").length;
    uses.push({ f, line, token: m[1], hasFallback: Boolean(m[2]) });
  }
}
const bad = uses.filter((u) => !defined.has(u.token) && !u.hasFallback);
for (const b of bad) console.log(`${b.f.replace(ROOT, "src/")}:${b.line}  var(${b.token}) não está definido`);
console.log(bad.length ? `FALHOU: ${bad.length} uso(s) de token inexistente` : `OK: ${uses.length} usos de var(--*), todos definidos`);
process.exit(bad.length ? 1 : 0);
