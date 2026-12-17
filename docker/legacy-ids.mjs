// Gera o map do nginx para os links curtos antigos (?p=ID e ?page_id=ID) (/?p=ID -> URL do post/página).
import { readFileSync } from "node:fs";

const map = JSON.parse(readFileSync("data/url-map.json", "utf8"));
for (const { legacyId, path } of map) console.log(`"${legacyId}" "${path}";`);
