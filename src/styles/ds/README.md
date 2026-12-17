# Cópia do Vertigo Design System

Arquivos copiados do artifact "Vertigo Design System" (padrão da organização no claude.ai), versão `1797359300-cd4f`, em 17/12/2026. Não edite por aqui: peça a mudança ao DS e recopie.

| Arquivo | Origem | Mudança local |
|---|---|---|
| `tokens.css` | `project/tokens.css` | `@font-face` aponta para `fonts/GoogleSansFlex-Variable-latin.woff2`, e a família "Google Sans Flex" ganhou uma face local |
| `bundle.css` | `project/components/bundle.css` | removido o `@import` do Google Fonts |
| `fonts/GoogleSansFlex-Variable-latin.woff2` | `project/fonts/GoogleSansFlex-Variable.ttf` | subconjunto latim, eixo `wght` 300–900 (41 KB em vez de 3,9 MB). Gerado com `fonttools varLib.instancer wdth=100 ROND=0 slnt=0 opsz=drop wght=300:900` e `pyftsubset` |
| `fonts/OFL.txt` | `project/licenses/OFL-GoogleSansFlex.txt` | nenhuma |

Logos, asa e fundos ficam em `src/assets/ds/` (SVGs do DS, sem alteração). Ícones Material Symbols Rounded em `src/assets/ds/icons/` (SVG do pacote `@material-symbols/svg-400`, adicionados com `tools/add-icons.mjs`).
