// Lista de materiais (cases e ebooks), do mais novo para o mais antigo, vinda da coleção "cases".
import { getCollection } from "astro:content";
import categorias from "../../data/case-categorias.json";
import en from "../data/materiais-en.json";
import { href, type Lang } from "./i18n";
import { isPublished } from "./routes";

type Tr = Record<string, { title: string; description: string }>;

export interface Material {
  title: string;
  description: string;
  image?: string;
  href: string;
  external: boolean;
  categories: string[];
}

export async function materiais(lang: Lang = "pt"): Promise<Material[]> {
  const t = (id: string | number | undefined) => (lang === "en" && id != null ? (en as Tr)[String(id)] : undefined);
  const items = (await getCollection("cases"))
    .filter(isPublished)
    .sort((a, b) => (b.data.date?.getTime() ?? 0) - (a.data.date?.getTime() ?? 0))
    .map((item) => ({
      title: t(item.id)?.title ?? item.data.title,
      description: t(item.id)?.description ?? (item.data.description ?? item.data.excerpt ?? "").replace(/\s*\[…\]$/, "…"),
      image: item.data.featuredImage,
      href: item.data.externalUrl ?? href(lang, `/cases/${item.id}/`),
      external: !!item.data.externalUrl,
      categories: item.data.caseCategories,
    }));
  return items;
}

export interface CategoryOption { slug: string; name: string; count: number }

/** Categorias presentes nos itens (ordem do cadastro do WP), com o total de cada uma. */
export function categoryOptions(items: Material[]): CategoryOption[] {
  return categorias
    .map((c) => ({ slug: c.slug, name: c.name, count: items.filter((i) => i.categories.includes(c.slug)).length }))
    .filter((c) => c.count > 0);
}
