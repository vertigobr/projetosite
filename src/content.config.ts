import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// O id da entrada é o nome do arquivo; a rota vem de `url` (caminho público completo, com /en/ nos textos em inglês).
const idFromFile = ({ entry }: { entry: string }) => entry.replace(/\.md$/, "");

const seo = z
  .strictObject({
    title: z.string(),
    description: z.string(),
    canonical: z.string(),
    ogImage: z.string(),
    robots: z.string(),
  })
  .partial();

const publicPath = z.string().regex(/^\/(.*\/)?$/, "url começa e termina com /");

const base = {
  title: z.string(),
  url: publicPath,
  lang: z.enum(["pt", "en"]),
  date: z.coerce.date(),
  modified: z.coerce.date(),
  status: z.enum(["publish", "draft"]).default("publish"),
  author: z.string().optional(),
  excerpt: z.string().optional(),
  featuredImage: z.string().optional(),
  featuredImageAlt: z.string().optional(),
  seo: seo.default({}),
};

const pages = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/pages", generateId: idFromFile }),
  schema: z.strictObject({
    ...base,
    eyebrow: z.string().optional(),
    heading: z.string().optional(),
    formTitle: z.string().optional(),
    heroImage: z.string().optional(),
    hubspotForm: z.string().optional(),
    // Canal do formulário próprio (src/components/ds/ManifestacaoForm.astro); a página do canal usa o layout doc.
    manifestacao: z.enum(["ouvidoria", "denuncia"]).optional(),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/blog", generateId: idFromFile }),
  schema: z.strictObject({
    ...base,
    categories: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
  }),
});

const cases = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/cases", generateId: idFromFile }),
  schema: z.strictObject({
    ...base,
    caseCategories: z.array(z.string()).default([]),
    externalUrl: z.string().optional(),
    description: z.string().optional(),
  }),
});

// Versão em inglês (tools/fetch_en.mjs): mesmos arquivos/frontmatter, textos do en.vertigo.com.br.
const en = <T extends { loader: unknown; schema?: unknown }>(c: T, dir: string) =>
  defineCollection({ ...c, loader: glob({ pattern: "*.md", base: `./src/content/en/${dir}`, generateId: idFromFile }) } as T);
const pagesEn = en(pages, "pages");
const blogEn = en(blog, "blog");
const casesEn = en(cases, "cases");

export const collections = { pages, blog, cases, pagesEn, blogEn, casesEn };
