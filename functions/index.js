// Cloudflare Pages Function só para "/": links curtos antigos /?p=ID e /?page_id=ID viram 301 para a URL do conteúdo.
// _redirects não casa query string, por isso isto não pode ser um redirect estático. Qualquer outro acesso a "/" segue para o site estático.
import map from "../data/url-map.json";

const byId = new Map(map.map((e) => [String(e.legacyId), e.redirectTo ?? e.path]));

export function onRequest({ request, next }) {
  const url = new URL(request.url);
  const id = url.searchParams.get("p") ?? url.searchParams.get("page_id");
  const target = id && byId.get(id);
  return target ? Response.redirect(new URL(target, url).href, 301) : next();
}
