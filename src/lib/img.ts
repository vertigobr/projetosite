// Imagens do site: ficam em src/assets/img e são referenciadas por chave (caminho relativo a essa pasta,
// ex. "2024/05/foo.png" ou "site/bg/x.jpg") no frontmatter, nos JSON e nas páginas. No corpo dos Markdown
// o caminho é relativo e o próprio Astro otimiza.
import type { ImageMetadata } from "astro";
import { getImage } from "astro:assets";
import { site } from "../data/site";

const modules = import.meta.glob<ImageMetadata>("/src/assets/img/**/*.{png,jpg,jpeg,gif,webp,svg}", { import: "default" });
const PREFIX = "/src/assets/img/";
const byKey = new Map(Object.entries(modules).map(([path, load]) => [path.slice(PREFIX.length), load]));

/** Falha o build se a chave não existir: uma referência quebrada não pode passar em silêncio. */
export async function imageOf(key: string): Promise<ImageMetadata> {
  const load = byKey.get(key);
  if (!load) throw new Error(`Imagem não encontrada em src/assets/img: "${key}"`);
  return load();
}

/** Formatos que o sharp não deve reencodar (SVG é vetorial; GIF pode ser animado). */
export const isPassthrough = (meta: ImageMetadata) => meta.format === "svg" || meta.format === "gif";

/** URL absoluta de uma imagem otimizada para og:image (JPEG 1200px, o formato aceito por todas as redes). */
export async function ogImageUrl(key: string): Promise<string> {
  const meta = await imageOf(key);
  const out = isPassthrough(meta) ? meta : await getImage({ src: meta, width: Math.min(1200, meta.width), format: "jpeg" });
  return new URL(out.src, site.url).href;
}

/** Miniatura 400px em WebP, a mesma usada pelo cartão do post e pelo índice da busca. */
export async function thumbUrl(key: string): Promise<string> {
  const meta = await imageOf(key);
  if (isPassthrough(meta)) return meta.src;
  const crop = meta.width >= 400 ? { width: 400, height: 245 } : { width: meta.width };
  return (await getImage({ src: meta, ...crop, format: "webp", quality: 78 })).src;
}

/** Chaves que vieram de /…/uploads (as de site/ são do tema e não tinham URL pública própria). */
export const keysOfUploads = () => [...byKey.keys()].filter((k) => !k.startsWith("site/"));
