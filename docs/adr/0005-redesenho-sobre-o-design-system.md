# 0005. Redesenho completo sobre o Vertigo Design System, só com tokens

- **Status:** Aceito
- **Data:** 2026-12-17
- **Decisores:** André (Vertigo)

## Contexto
O visual do WordPress vinha do Elementor, sem sistema por trás. A Vertigo tem um Design System (artifact "Vertigo Design System") que é a fonte única da identidade visual.

## Decisão
O site é redesenhado sobre o DS, sem paridade pixel a pixel com o WordPress. Regras fixas:
- Cores, espaçamento e raios só por tokens (`var(--…)`); `npm run check:tokens` falha no CI se um token não existir.
- Fonte Google Sans Flex self-hosted; container de 1200 px; logo e asa só pelos SVGs do DS; ícones pelo componente `ds/Icon.astro`.
- Os componentes do DS são React; aqui foram portados para `.astro`, sem carregar React.
- A tagline "Digital Intelligence For Business" sempre acompanha o logo (`<Logo tagline />`); o logo pode existir sem ela, a tagline nunca sem o logo. "Fly your business" é um dos slogans e é o título do hero da home.
- Texto novo sem metáforas aeronáuticas.
- O que o DS não tem (footer, carrossel, hero de página interna, paginação, card de post) foi composto com tokens e entrou na lista de pedidos ao DS (`docs/ROADMAP.md`).

## Motivação
Identidade consistente, e a manutenção passa a ser trocar token em vez de caçar valores. Copiar o Elementor pixel a pixel carregaria a dívida visual e CSS que ninguém mantém.

## Alternativas consideradas
- **Paridade visual com o WordPress:** mais barato no curto prazo, mas preserva o que a migração quer abandonar.

## Consequências
- Pedidos ao DS em aberto: tints por tom, contraste de cores de sucesso e alerta, `text-accent` sobre `surface-subtle` (4,23:1), Navbar sem mega menu e seletor de idioma, entre outros.
- Um CSS global sem escopo vaza entre páginas (já cortou o logo uma vez): seletores `:global` ficam sempre ancorados na classe do componente.
