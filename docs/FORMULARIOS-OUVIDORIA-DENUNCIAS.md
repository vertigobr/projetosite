# Formulários de Ouvidoria e Canal de Denúncias

No site atual os dois formulários **não são HubSpot**: são formulários do Elementor Pro (nome "Forms Denúncias",
`data-form-id` `254e186` na Ouvidoria e `84e143b` no Canal de Denúncias), enviados ao WordPress. Não há ID de
formulário HubSpot para extrair. O site novo é estático, então o envio precisa de um destino novo.

## Como ligar
Implementado em `src/components/ds/ManifestacaoForm.astro` (formulário) e `functions/api/manifestacao.js` (envio por e-mail pelo Resend, com Turnstile).
As páginas `ouvidoria` e `canal-de-denuncias` (PT e EN) escolhem o canal pelo campo `manifestacao` do frontmatter. Passos no Cloudflare Pages:

1. Criar o site Turnstile (`vertigo.com.br` e `vertigo-site-pages.pages.dev`).
2. Variável de build `PUBLIC_TURNSTILE_SITE_KEY` (chave pública). Sem ela o formulário não aparece e a página mostra o aviso com o e-mail.
3. Secrets `RESEND_API_KEY` (permissão só de envio, restrita ao domínio `avisos.vertigo.com.br`) e `TURNSTILE_SECRET`; variável `MAIL_FROM`.
4. Rate limit para `POST /api/manifestacao` e liberação do remetente nas caixas dos canais.
5. Fazer um deploy e testar um envio real em cada canal (anônimo e identificado, com anexo).

Decisão de compliance (ADR 0009): as manifestações chegam por e-mail às caixas `ouvidoria@` e `comite.integridade@`; confirmar com o Comitê quem acessa e por quanto tempo se guarda.

## Campos (iguais nos dois formulários, exceto o tipo de manifestação)
| # | Campo | Tipo | Obrigatório | Aparece quando |
|---|---|---|---|---|
| 1 | Deseja se identificar? | select: Desejo me identificar / Desejo permanecer anônimo | sim | sempre |
| 2 | Nome completo | texto | sim | 1 = Desejo me identificar |
| 3 | E-mail ou telefone para contato | texto | sim | 1 = Desejo me identificar |
| 4 | Tipo de manifestação | select (opções abaixo) | sim | sempre |
| 5 | Especifique | texto | sim | 4 = Outro (especifique) |
| 6 | Descrição da manifestação | texto longo | sim | sempre |
| 7 | (removido na implementação nova: o campo de arquivo passou a ser opcional, sem pergunta antes) | | | |
| 8 | Enviar arquivo | upload (jpg, jpeg, gif, png, webp, pdf, doc, docx, txt, csv), até 5 MB | não | sempre |
| 9 | Quando ocorreu o fato ou interação? | texto | sim | sempre |
| 10 | Deseja receber retorno sobre esta manifestação? | select: Sim, autorizo contato. / Não, prefiro não ser contatado. | sim | sempre |
| 11 | Ao informar os dados, estou de acordo com a Política de Privacidade | checkbox (link para /politica-de-privacidade/) | sim | sempre |

Opções do campo 4:
- **Ouvidoria:** Reclamação, Sugestão, Elogio, Solicitação, Crítica ou feedback, Conflito ou dificuldade no atendimento, Problemas com processos internos, Problemas com comunicação, Outro (especifique).
- **Canal de Denúncias:** Corrupção, fraude ou suborno, Assédio moral, Assédio sexual, Conflito de interesses, Discriminação ou preconceito, Violação de políticas internas, Irregularidade financeira, Outro (especifique).

Observações: no formulário antigo o campo 8 era obrigatório mesmo quando o 7 era "Não" (o Elementor o escondia). Na versão nova só existe o upload opcional.
Quem escolhe o anonimato não informa nome, contato nem a pergunta 10 (só faz sentido com identificação); o servidor descarta esses campos se vierem.
Destinos de e-mail hoje: ouvidoria@vertigo.com.br e comite.integridade@vertigo.com.br.
