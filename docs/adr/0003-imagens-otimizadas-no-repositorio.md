# 0003. Imagens otimizadas e versionadas no repositório (`astro:assets`)

- **Status:** Aceito
- **Data:** 2026-12-17
- **Decisores:** André (Vertigo)

## Contexto
O WordPress servia ~1164 imagens de `/wp-content/uploads/`, muitas com variantes de tamanho (`-300x200`). O site novo precisa de bom desempenho em mobile e dos caminhos antigos funcionando por 301 (ADR 0001).

## Decisão
As imagens ficam em `src/assets/img/<ano>/<mês>/…` e passam por `astro:assets` (webp, `srcset`). SVG e GIF passam sem conversão. CDN de imagens ficou fora do escopo.
Como o Astro também emite os originais das imagens importadas, mesmo as não usadas, o pós-build `tools/prune-originals.mjs` apaga os rasters sem referência em `dist/_astro`.
O endpoint `src/pages/redirects/imagens.txt.ts` gera os 301 de `/wp-content/uploads/<arquivo>` para o arquivo otimizado.

## Motivação
- Desempenho medido: Lighthouse mobile local com performance 99 a 100.
- Sem serviço extra de imagem: o build é autossuficiente e reproduzível.
- A poda cortou ~150 MB de `dist` (628 arquivos sem referência).

## Alternativas consideradas
- **CDN ou serviço de imagem:** adiciona custo, dependência e configuração; sem requisito que a justifique agora.
- **Deixar as imagens em `public/` sem processar:** perde webp e `srcset`.

## Consequências
- O repositório cresce: `.git` ~200 MB e `src/assets` ~158 MB. Avaliar Git LFS ou bucket de originais se continuar crescendo.
- Variantes antigas com sufixo de tamanho (`-300x200`) não têm fallback no Cloudflare; checar nos logs depois do corte.
- O regex da poda já falhou uma vez com `@` no nome do arquivo; qualquer mudança nela precisa rodar `check:links` e a verificação de referências de imagem.
