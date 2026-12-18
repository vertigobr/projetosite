// Verificação visual e de acessibilidade das páginas geradas (precisa de dist/ servido).
//   node tools/verify-pages.mjs [--base http://localhost:4400] [--out /caminho/capturas] /rota1/ /rota2/ ...
// Por rota: captura desktop (1280) e mobile (390), checa fonte computada, requisições externas, overflow horizontal
// e contraste/ARIA com axe-core (regra color-contrast, 4.5:1). Sai com 1 se algo falhar.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : def; };
const base = opt("--base", "http://localhost:4400");
const out = opt("--out", "docs/verification");
const routes = args.length ? args : ["/"];
mkdirSync(out, { recursive: true });

// Integrações previstas: GTM (só em produção) e HubSpot. Qualquer outro host externo é falha (fontes, CDNs).
const THIRD_PARTY = /(^|\.)(googletagmanager\.com|hsforms\.(net|com)|hubspot\.com|hs-scripts\.com|hsappstatic\.net)$/;
const sizes = { desktop: { width: 1280, height: 800 }, mobile: { width: 390, height: 844 } };
const browser = await chromium.launch();
let failed = 0;
const slug = (r) => (r === "/" ? "home" : r.replace(/^\/|\/$/g, "").replace(/\//g, "_"));

for (const route of routes) {
  for (const [name, viewport] of Object.entries(sizes)) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: name === "mobile" ? 2 : 1 });
    const page = await ctx.newPage();
    const external = new Set();
    page.on("request", (req) => {
      const u = new URL(req.url());
      if (!u.href.startsWith(base) && !["data:", "blob:"].includes(u.protocol) && !THIRD_PARTY.test(u.host)) external.add(u.host);
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base + route, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const info = await page.evaluate(() => ({
      font: getComputedStyle(document.body).fontFamily,
      fontLoaded: [...document.fonts].some((f) => f.status === "loaded" && /Google Sans Flex/.test(f.family)),
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
      h1: document.querySelectorAll("h1").length,
    }));
    await page.addScriptTag({ content: axeSource });
    const axe = await page.evaluate(() => axe.run(document, { runOnly: ["color-contrast", "image-alt", "label", "link-name", "button-name", "html-has-lang"] }));
    const bad = axe.violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(" ")} ${n.any[0]?.message ?? ""}`.slice(0, 200)));
    // imagens loading="lazy" só carregam ao entrar na viewport: rola a página e espera antes de capturar
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); }
      scrollTo(0, 0);
      // imagens fora do trilho horizontal de carrosséis nunca entram na viewport: força o carregamento, com limite de tempo
      document.querySelectorAll('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; });
      await Promise.race([new Promise((r) => setTimeout(r, 8000)), Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; })))) ]);
    });
    await page.screenshot({ path: join(out, `${slug(route)}-${name}.png`), fullPage: true });
    const problems = [];
    if (!info.fontLoaded) problems.push("fonte Google Sans Flex não carregou");
    if (info.overflow) problems.push("overflow horizontal");
    if (info.h1 !== 1) problems.push(`${info.h1} <h1>`);
    if (external.size) problems.push(`requisições externas: ${[...external].join(", ")}`);
    if (errors.length) problems.push(`erros de JS: ${errors.join("; ")}`);
    problems.push(...bad.slice(0, 8));
    console.log(`${problems.length ? "FALHOU" : "ok    "} ${route} ${name}${problems.length ? "\n   - " + problems.join("\n   - ") : ""}`);
    if (problems.length) failed++;
    await ctx.close();
  }
}
await browser.close();
process.exit(failed ? 1 : 0);
