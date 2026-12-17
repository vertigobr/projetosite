import { readdirSync } from "node:fs";
import type { APIRoute } from "astro";
import { getImage } from "astro:assets";
import { imageOf, isPassthrough, keysOfUploads } from "../../lib/img";

// Mapa para o nginx (docker/nginx.conf): URL antiga de imagem (/wp-content/uploads/...) -> arquivo otimizado.
// Vai para dist/redirects/ e o Dockerfile o move para fora da raiz pública.
export const GET: APIRoute = async () => {
  const lines: string[] = [];
  for (const key of keysOfUploads()) {
    const meta = await imageOf(key);
    const out = isPassthrough(meta) ? meta : await getImage({ src: meta, width: Math.min(1280, meta.width), format: "webp", quality: 75 });
    lines.push(`"/wp-content/uploads/${key}" "${out.src}";`);
  }
  // PDFs: public/files/<aaaa>/<mm>/arquivo.pdf mantém o caminho do antigo /wp-content/uploads/.
  const pdfs = readdirSync("public/files", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".pdf"));
  for (const f of pdfs) lines.push(`"/wp-content/uploads/${f}" "/files/${f}";`);
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain" } });
};
