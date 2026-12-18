// Snapshot de dist/ por rota, e comparação com um snapshot anterior.
//   node tools/snapshot-dist.mjs <saida.json>
//   node tools/snapshot-dist.mjs --diff <base.json>
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import * as cheerio from "cheerio";

const DIST = "dist";
const TEXT_DROP_LIMIT = 0.1;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (name === "index.html") out.push(p);
  }
  return out;
}

function routeOf(file) {
  const rel = relative(DIST, file).split(sep).join("/");
  return "/" + rel.replace(/index\.html$/, "");
}

const isInternal = (href) =>
  href && (href.startsWith("/") && !href.startsWith("//") || /^https?:\/\/(www\.)?vertigo\.com\.br\//.test(href));

function normalize(href) {
  let h = href.replace(/^https?:\/\/(www\.)?vertigo\.com\.br/, "");
  h = h.split("#")[0].split("?")[0];
  try { h = decodeURI(h); } catch { /* mantém */ }
  return h;
}

function snapshotPage(file) {
  const $ = cheerio.load(readFileSync(file, "utf8"));
  const meta = (sel, attr) => $(sel).first().attr(attr) ?? null;
  const main = $("main").first();
  const scope = main.length ? main : $("body");
  const text = scope.clone();
  text.find("script,style,noscript").remove();
  const words = text.text().split(/\s+/).filter(Boolean).length;
  const links = new Set();
  $("a[href]").each((_, a) => {
    const h = $(a).attr("href");
    if (isInternal(h)) {
      const n = normalize(h);
      if (n) links.add(n);
    }
  });
  const images = new Set();
  $("img[src]").each((_, i) => images.add($(i).attr("src")));
  return {
    title: $("title").first().text().trim() || null,
    canonical: meta('link[rel="canonical"]', "href"),
    description: meta('meta[name="description"]', "content"),
    robots: meta('meta[name="robots"]', "content"),
    lang: $("html").attr("lang") ?? null,
    h1: $("h1").length,
    words,
    images: [...images].sort(),
    links: [...links].sort(),
  };
}

function snapshot() {
  if (!existsSync(DIST)) throw new Error("dist/ não existe: rode npm run build");
  const routes = {};
  for (const f of walk(DIST)) routes[routeOf(f)] = snapshotPage(f);
  return routes;
}

function brokenLinks(routes) {
  const out = [];
  for (const [route, s] of Object.entries(routes)) {
    for (const l of s.links) {
      if (routes[l]) continue;
      const file = join(DIST, l);
      if (existsSync(file) && statSync(file).isFile()) continue;
      if (existsSync(join(file, "index.html"))) continue;
      out.push([route, l]);
    }
  }
  return out;
}

const args = process.argv.slice(2);
if (args[0] === "--diff") {
  const baseFile = JSON.parse(readFileSync(args[1], "utf8"));
  const base = baseFile.routes;
  const knownBroken = new Set(baseFile.broken ?? []);
  const cur = snapshot();
  const problems = [];
  for (const [route, b] of Object.entries(base)) {
    const c = cur[route];
    if (!c) { problems.push(`REMOVIDA ${route}`); continue; }
    for (const k of ["title", "canonical", "description", "robots", "lang"]) {
      if (b[k] !== c[k]) problems.push(`MUDOU ${k} ${route}: ${JSON.stringify(b[k])} -> ${JSON.stringify(c[k])}`);
    }
    if (b.h1 !== c.h1 && c.h1 !== 1) problems.push(`H1 ${route}: ${b.h1} -> ${c.h1}`);
    if (b.words > 0 && (b.words - c.words) / b.words > TEXT_DROP_LIMIT) {
      problems.push(`TEXTO ${route}: ${b.words} -> ${c.words} palavras`);
    }
  }
  let stillBroken = 0;
  for (const [route, l] of brokenLinks(cur)) {
    if (knownBroken.has(`${route} -> ${l}`)) stillBroken++;
    else problems.push(`LINK QUEBRADO NOVO ${route} -> ${l}`);
  }
  console.log(`links internos quebrados herdados da base: ${stillBroken}/${knownBroken.size}`);
  const added = Object.keys(cur).filter((r) => !base[r]).length;
  console.log(`${Object.keys(base).length} rotas na base, ${Object.keys(cur).length} atuais (+${added} novas)`);
  for (const p of problems.slice(0, 200)) console.log("  " + p);
  if (problems.length > 200) console.log(`  … e mais ${problems.length - 200}`);
  console.log(problems.length ? `FALHOU: ${problems.length} problema(s)` : "OK");
  process.exit(problems.length ? 1 : 0);
} else if (args[0]) {
  const routes = snapshot();
  const broken = brokenLinks(routes).map(([r, l]) => `${r} -> ${l}`);
  writeFileSync(args[0], JSON.stringify({ generated: new Date().toISOString().slice(0, 10), broken, routes }, null, 1) + "\n");
  console.log(`${Object.keys(routes).length} rotas gravadas em ${args[0]} (${broken.length} links internos já quebrados na base)`);
} else {
  console.error("uso: snapshot-dist.mjs <saida.json> | --diff <base.json>");
  process.exit(2);
}
