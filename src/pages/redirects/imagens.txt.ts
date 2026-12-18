import { readdirSync } from "node:fs";
import type { APIRoute } from "astro";
import { getImage } from "astro:assets";
import { imageOf, isPassthrough, keysOfUploads } from "../../lib/img";

// Regras do Cloudflare Pages (_redirects): URL antiga de imagem (/wp-content/uploads/...) -> arquivo otimizado.
// Vai para dist/redirects/ e tools/cloudflare.mjs (pós-build) as incorpora ao dist/_redirects e apaga a pasta.
export const GET: APIRoute = async () => {
  const lines: string[] = [];
  for (const key of keysOfUploads()) {
    const meta = await imageOf(key);
    const out = isPassthrough(meta) ? meta : await getImage({ src: meta, width: Math.min(1280, meta.width), format: "webp", quality: 75 });
    lines.push(`/wp-content/uploads/${key} ${out.src} 301`);
  }
  // PDFs: public/files/<aaaa>/<mm>/arquivo.pdf mantém o caminho do antigo /wp-content/uploads/.
  const pdfs = readdirSync("public/files", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".pdf"));
  for (const f of pdfs) lines.push(`/wp-content/uploads/${f} /files/${f} 301`);
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain" } });
};
