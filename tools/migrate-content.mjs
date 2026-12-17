// Migra o frontmatter do dump do WordPress para o modelo do site:
//   originalUrl/wpId/contentSource/slug/template/forms  ->  url + lang explícitos
//   marcação de hero do Elementor no corpo (###### eyebrow, # título, # título do form) -> eyebrow/heading/formTitle (pages)
//   src/data/pages.json (heroImage, hubspotForm por caminho) -> frontmatter das pages
//   chaves wpId de src/data/materiais-*.json -> slug
// Idempotente: rodar de novo não muda nada. `--check` só relata o que mudaria.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const CHECK = process.argv.includes("--check");
const ROOT = "src/content";
const DROP = new Set(["slug", "wpId", "originalUrl", "contentSource", "template", "forms"]);

const walk = (d, o = []) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    statSync(p).isDirectory() ? walk(p, o) : p.endsWith(".md") && o.push(p);
  }
  return o;
};

const q = (s) => JSON.stringify(s);
const heroMeta = JSON.parse(readFileSync("src/data/pages.json", "utf8"));
const changed = [];
const wpIdToKey = new Map();

function splitFile(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error("sem frontmatter");
  return { fm: m[1].split("\n"), body: m[2] };
}

/** Linhas do frontmatter agrupadas por chave de topo (uma chave + suas linhas indentadas). */
function groups(lines) {
  const out = [];
  for (const l of lines) {
    const k = l.match(/^([A-Za-z][A-Za-z0-9_]*):/);
    if (k) out.push({ key: k[1], lines: [l] });
    else out[out.length - 1].lines.push(l);
  }
  return out;
}
const get = (gs, key) => {
  const g = gs.find((x) => x.key === key);
  return g ? g.lines[0].slice(key.length + 1).trim() : undefined;
};
const unq = (v) => (v?.startsWith('"') ? JSON.parse(v) : v);

/** Tira a marcação de hero do corpo. Devolve { body, eyebrow, heading, formTitle }. */
function liftHero(body) {
  const lines = body.split("\n");
  let i = 0;
  const skip = () => { while (i < lines.length && lines[i].trim() === "") i++; };
  let eyebrow, heading, formTitle;
  skip();
  if (lines[i]?.startsWith("###### ")) { eyebrow = lines[i].slice(7).trim(); i++; skip(); }
  if (lines[i]?.startsWith("# ")) { heading = lines[i].slice(2).trim(); i++; }
  let end = lines.length;
  while (end > i && lines[end - 1].trim() === "") end--;
  if (end - 1 > i && lines[end - 1].startsWith("# ")) { formTitle = lines[end - 1].slice(2).trim(); end--; }
  const rest = lines.slice(i, end).join("\n").replace(/^\n+/, "").replace(/\n+$/, "");
  return { body: (eyebrow || heading || formTitle ? rest : body.replace(/^\n+/, "").replace(/\n+$/, "")) + "\n", eyebrow, heading, formTitle };
}

for (const file of walk(ROOT)) {
  const rel = file.slice(ROOT.length + 1);
  const isEn = rel.startsWith("en/");
  const collection = rel.replace(/^en\//, "").split("/")[0];
  const text = readFileSync(file, "utf8");
  const { fm, body } = splitFile(text);
  const gs = groups(fm);

  const original = unq(get(gs, "originalUrl"));
  let url = unq(get(gs, "url"));
  if (!url) {
    if (!original) throw new Error(`${file}: sem originalUrl nem url`);
    const p = decodeURI(new URL(original).pathname);
    url = (isEn ? "/en" : "") + (p.endsWith("/") ? p : p + "/");
  }
  const wpId = get(gs, "wpId");
  if (wpId) wpIdToKey.set(wpId, rel.replace(/^en\//, "").replace(/^.*\//, "").replace(/\.md$/, ""));
  const lang = isEn ? "en" : "pt";

  const out = [];
  for (const g of gs) {
    if (DROP.has(g.key) || g.key === "url" || g.key === "lang") continue;
    out.push(...g.lines);
    if (g.key === "title") out.push(`url: ${q(url)}`, `lang: ${q(lang)}`);
  }

  let newBody = body;
  if (collection === "pages") {
    const h = liftHero(body);
    newBody = h.body;
    const has = (k) => gs.some((g) => g.key === k);
    const add = (k, v) => { if (v && !has(k)) out.splice(out.findIndex((l) => l.startsWith("seo:")) >= 0 ? out.findIndex((l) => l.startsWith("seo:")) : out.length, 0, `${k}: ${q(v)}`); };
    add("eyebrow", h.eyebrow);
    add("heading", h.heading);
    add("formTitle", h.formTitle);
    const meta = heroMeta[url.replace(/^\/en(?=\/)/, "")] ?? {};
    add("heroImage", meta.heroImage);
    add("hubspotForm", meta.hubspotForm);
  } else {
    // posts e cases: a marcação de hero duplicava o título e nunca era exibida
    newBody = liftHero(body).body;
  }

  const next = `---\n${out.join("\n")}\n---\n\n${newBody.replace(/^\n+/, "")}`;
  if (next !== text) {
    changed.push(rel);
    if (!CHECK) writeFileSync(file, next);
  }
}

// materiais-*.json: wpId -> slug do arquivo (cases) ou do href (novos)
const keyOfHref = (h) => decodeURI(h.split("/").pop());
const novosPath = "src/data/materiais-novos.json";
const enPath = "src/data/materiais-en.json";
const novos = JSON.parse(readFileSync(novosPath, "utf8"));
const en = JSON.parse(readFileSync(enPath, "utf8"));
const idMap = new Map(wpIdToKey);
for (const n of novos) if (/^\d+$/.test(n.id)) idMap.set(n.id, keyOfHref(n.href));
let jsonChanged = false;
const newNovos = novos.map((n) => (/^\d+$/.test(n.id) ? ((jsonChanged = true), { ...n, id: idMap.get(n.id) }) : n));
const newEn = {};
for (const [k, v] of Object.entries(en)) {
  if (/^\d+$/.test(k)) {
    if (!idMap.has(k)) throw new Error(`materiais-en.json: wpId ${k} sem correspondente`);
    newEn[idMap.get(k)] = v;
    jsonChanged = true;
  } else newEn[k] = v;
}
if (jsonChanged && !CHECK) {
  writeFileSync(novosPath, JSON.stringify(newNovos, null, 2) + "\n");
  writeFileSync(enPath, JSON.stringify(newEn, null, 2) + "\n");
}
console.log(`${changed.length} arquivos ${CHECK ? "mudariam" : "migrados"}${jsonChanged ? "; materiais-*.json rechaveados" : ""}`);
if (CHECK && (changed.length || jsonChanged)) process.exit(1);
