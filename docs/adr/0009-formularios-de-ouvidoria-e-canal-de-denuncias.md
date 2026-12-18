# 0009. Destino dos formulários de Ouvidoria e Canal de Denúncias

- **Status:** Proposto (aguarda decisão do Comitê de Integridade e do jurídico)
- **Data:** 2026-12-18
- **Decisores:** André (Vertigo), Comitê de Integridade, jurídico

## Contexto
Os dois canais foram criados recentemente no site atual. Os formulários não são HubSpot: são formulários do Elementor Pro (IDs `254e186` e `84e143b`), enviados ao WordPress, que será desligado. As páginas novas mostram um aviso com o e-mail de cada canal (`ouvidoria@vertigo.com.br`, `comite.integridade@vertigo.com.br`).
Requisitos do formulário atual (detalhe em `docs/FORMULARIOS-OUVIDORIA-DENUNCIAS.md`): opção de anonimato, campos condicionais, upload opcional de documentos, tipo de manifestação diferente por canal, aceite da Política de Privacidade.
O conteúdo é sensível: denúncias podem envolver assédio, fraude e dados pessoais.

## Opções
1. **HubSpot Forms** (portal 48576194, já usado em `/contato/` e na newsletter). Suporta campos condicionais e upload, e as páginas já aceitam `hubspotForm` no frontmatter. Contra: as denúncias passam a ficar no CRM de marketing, com o acesso e a retenção desse sistema.
2. **Pages Function própria** que envia por e-mail ou webhook. Controle total e nenhum terceiro além do envio. Contra: exige chave de provedor de e-mail, armazenamento seguro para anexos, proteção contra spam e manutenção de segurança por nossa conta, e o risco de uma falha perder denúncias sem aviso.
3. **Plataforma de canal de denúncia** (ferramenta especializada em compliance). Melhor confidencialidade, anonimato e trilha de auditoria. Contra: custo, contrato e mais um fornecedor.
4. **Somente e-mail**, como hoje na página. Funciona já, mas não há anonimato real e o texto atual das páginas promete "o formulário desta página".

## Critérios a decidir
Quem pode ler as manifestações e por quanto tempo; se o anonimato precisa ser garantido tecnicamente; se anexos podem passar por um CRM; exigências de LGPD e do Código de Conduta; quem opera e responde.

## Decisão
Pendente. Recomendação provisória: opção 1 se o Comitê aprovar guardar no HubSpot com acesso restrito, por reaproveitar infraestrutura pronta; caso contrário, opção 3. A opção 2 só se houver quem mantenha o envio com monitoramento.

## Consequências
- Até a decisão, as páginas mostram o aviso com o e-mail; ao ligar o formulário, remover o aviso (PT e EN) e preencher `hubspotForm` (opção 1).
- Bloqueia o corte de DNS (`docs/ROADMAP.md`).
