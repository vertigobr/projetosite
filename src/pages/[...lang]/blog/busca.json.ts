import type { APIRoute } from "astro";
import { blogSearch, langPaths } from "../../../lib/paths";

export const getStaticPaths = langPaths;

// Índice estático para a busca do blog (carregado sob demanda), um por idioma.
export const GET: APIRoute = ({ params }) => blogSearch(params.lang === "en" ? "en" : "pt");
