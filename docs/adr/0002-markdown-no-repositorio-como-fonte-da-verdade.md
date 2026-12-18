# 0002. Markdown no repositório como fonte da verdade (fim do WordPress)

- **Status:** Aceito
- **Data:** 2026-12-17
- **Decisores:** André (Vertigo)

## Contexto
O site era WordPress com Elementor e vários plugins (JetEngine, GTranslate, CookieYes, entre outros). A primeira versão do projeto Astro era um "rip" estático: HTML extraído do WordPress por scripts, sem fonte editável de verdade.
A manutenção dependia de raspar o WordPress de novo a cada mudança.

## Decisão
O conteúdo vive em `src/content/{pages,blog,cases}` (e `en/` para o inglês), em Markdown com frontmatter validado por schema estrito (Zod, `strictObject`) nas content collections do Astro.
O raspador e os scripts de extração foram apagados; o último estado com WordPress está no commit `4bdbe5d` (tag `wp-archive-2026-12-17`, pendente de push manual).

## Motivação
- Remove o WordPress, o Elementor e os plugins do ciclo de vida: sem atualização de plugin, sem banco, sem superfície de ataque do PHP.
- Conteúdo revisável em PR, com diff legível e histórico no Git.
- O schema estrito falha o build em campo desconhecido ou ausente, o que evitou herdar lixo do WordPress.
- Uma só fonte: nada mais é gerado a partir de HTML.

## Alternativas consideradas
- **Continuar raspando o WordPress:** mantém a dependência que a migração quer eliminar.
- **CMS headless:** acrescenta um serviço e um custo sem que houvesse esse requisito.

## Consequências
- Quem escreve precisa de Git ou de um fluxo por cima dele (decisão aberta, em `docs/ROADMAP.md`).
- Enquanto o WordPress estiver no ar, ele continua recebendo posts (4 apareceram depois do dump). Esses foram importados uma única vez, por script descartável, e o roadmap pede uma data de corte.
- Depois do corte de DNS, o WordPress é parado, não apagado, por 30 dias (rollback).
