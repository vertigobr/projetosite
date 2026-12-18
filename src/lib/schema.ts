// Dados estruturados (schema.org) em JSON-LD, no mesmo formato do que o Yoast emitia no WordPress: um @graph por página.
import { site } from "../data/site";

const id = (suffix: string) => `${site.url}/#${suffix}`;

export const organization = () => ({
  "@type": "Organization",
  "@id": id("organization"),
  name: site.name,
  url: `${site.url}/`,
  logo: { "@type": "ImageObject", url: `${site.url}/favicon/favicon-192.png`, width: 192, height: 192 },
  sameAs: site.social.map((s) => s.href),
  address: {
    "@type": "PostalAddress",
    streetAddress: "Rua Visconde de Inhaúma, 134, Sala 2001",
    addressLocality: "Rio de Janeiro",
    addressRegion: "RJ",
    postalCode: "20091-901",
    addressCountry: "BR",
  },
});

export const website = (inLanguage: string, en = false) => ({
  "@type": "WebSite",
  "@id": id(en ? "website-en" : "website"),
  url: `${site.url}${en ? "/en/" : "/"}`,
  name: site.name,
  publisher: { "@id": id("organization") },
  inLanguage,
});

interface PageInput { url: string; name: string; description?: string; image?: string; inLanguage: string; published?: Date; modified?: Date }
export const webPage = ({ url, name, description, image, inLanguage, published, modified }: PageInput) => ({
  "@type": "WebPage",
  "@id": `${url}#webpage`,
  url,
  name,
  ...(description && { description }),
  isPartOf: { "@id": id(inLanguage === "en-US" ? "website-en" : "website") },
  inLanguage,
  ...(image && { primaryImageOfPage: { "@type": "ImageObject", url: image }, image: { "@type": "ImageObject", url: image } }),
  ...(published && { datePublished: published.toISOString() }),
  ...(modified && { dateModified: modified.toISOString() }),
});

interface ArticleInput extends PageInput { author?: string; section?: string[]; keywords?: string[] }
export const article = ({ url, name, description, image, inLanguage, published, modified, author, section, keywords }: ArticleInput) => ({
  "@type": "Article",
  "@id": `${url}#article`,
  isPartOf: { "@id": `${url}#webpage` },
  mainEntityOfPage: { "@id": `${url}#webpage` },
  headline: name,
  ...(description && { description }),
  ...(image && { image: { "@type": "ImageObject", url: image } }),
  ...(published && { datePublished: published.toISOString() }),
  ...(modified && { dateModified: modified.toISOString() }),
  // "admin" é o usuário padrão do WordPress: sem autor real, quem assina é a empresa.
  author: !author || author === "admin" ? { "@id": id("organization") } : { "@type": "Person", name: author },
  publisher: { "@id": id("organization") },
  inLanguage,
  ...(section?.length && { articleSection: section }),
  ...(keywords?.length && { keywords }),
});

export const breadcrumbs = (url: string, items: { name: string; href: string }[]) => ({
  "@type": "BreadcrumbList",
  "@id": `${url}#breadcrumb`,
  itemListElement: items.map((item, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: item.name,
    item: new URL(item.href, site.url).href,
  })),
});

/** Serializa para dentro de <script>: `<` vira \u003c para o conteúdo nunca fechar a tag. */
export const toJsonLd = (graph: object[]) =>
  JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
