// Copia ícones Material Symbols Rounded (pacote @material-symbols/svg-400) para src/assets/ds/icons.
//   npm i --no-save @material-symbols/svg-400 && node tools/add-icons.mjs arrow_forward menu close
// Cada nome copia a versão de contorno e a preenchida (-fill), se existir.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const from = process.env.ICONS_FROM ?? "node_modules/@material-symbols/svg-400/rounded";
const to = "src/assets/ds/icons";
const names = process.argv.slice(2);
if (!names.length) { console.error("uso: add-icons.mjs <nome...>"); process.exit(2); }
if (!existsSync(from)) { console.error(`pacote não encontrado em ${from}: rode npm i --no-save @material-symbols/svg-400`); process.exit(2); }
mkdirSync(to, { recursive: true });
let missing = 0;
for (const n of names) {
  for (const f of [`${n}.svg`, `${n}-fill.svg`]) {
    if (existsSync(join(from, f))) copyFileSync(join(from, f), join(to, f));
    else if (f === `${n}.svg`) { console.error(`sem ícone: ${n}`); missing++; }
  }
}
process.exit(missing ? 1 : 0);
