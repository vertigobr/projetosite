# Formulários de Ouvidoria e Canal de Denúncias

No site atual os dois formulários **não são HubSpot**: são formulários do Elementor Pro (nome "Forms Denúncias",
`data-form-id` `254e186` na Ouvidoria e `84e143b` no Canal de Denúncias), enviados ao WordPress. Não há ID de
formulário HubSpot para extrair. O site novo é estático, então o envio precisa de um destino novo.

## Como ligar
As páginas `ouvidoria` e `canal-de-denuncias` (PT e EN) já aceitam o campo `hubspotForm` no frontmatter e o renderizam
(layout `doc`, mesmo componente do `/contato/`). Falta criar dois formulários no HubSpot (portal 48576194) com os
campos abaixo, colocar o ID de cada um em `hubspotForm:` e apagar o aviso "Formulário temporariamente indisponível" do
final do Markdown (PT e EN). Se o destino for outro (e-mail via função, ferramenta de compliance), o mesmo spec vale.

Decisão de compliance antes de ligar: denúncias anônimas passariam a ficar no CRM de marketing. Confirme com o Comitê
de Integridade se esse é o lugar certo e quem tem acesso.

## Campos (iguais nos dois formulários, exceto o tipo de manifestação)
| # | Campo | Tipo | Obrigatório | Aparece quando |
|---|---|---|---|---|
| 1 | Deseja se identificar? | select: Desejo me identificar / Desejo permanecer anônimo | sim | sempre |
| 2 | Nome completo | texto | sim | 1 = Desejo me identificar |
| 3 | E-mail ou telefone para contato | texto | sim | 1 = Desejo me identificar |
| 4 | Tipo de manifestação | select (opções abaixo) | sim | sempre |
| 5 | Especifique | texto | sim | 4 = Outro (especifique) |
| 6 | Descrição da manifestação | texto longo | sim | sempre |
| 7 | Possui documentos ou materiais relacionados? | select: Sim, possuo documentos ou arquivos que podem auxiliar. / Não possuo anexos. | sim | sempre |
| 8 | Enviar arquivo | upload (jpg, gif, pdf, doc, docx, txt, csv, png, webp) | sim | 7 = Sim |
| 9 | Quando ocorreu o fato ou interação? | texto | sim | sempre |
| 10 | Deseja receber retorno sobre esta manifestação? | select: Sim, autorizo contato. / Não, prefiro não ser contatado. | sim | sempre |
| 11 | Ao informar os dados, estou de acordo com a Política de Privacidade | checkbox (link para /politica-de-privacidade/) | sim | sempre |

Opções do campo 4:
- **Ouvidoria:** Reclamação, Sugestão, Elogio, Solicitação, Crítica ou feedback, Conflito ou dificuldade no atendimento, Problemas com processos internos, Problemas com comunicação, Outro (especifique).
- **Canal de Denúncias:** Corrupção, fraude ou suborno, Assédio moral, Assédio sexual, Conflito de interesses, Discriminação ou preconceito, Violação de políticas internas, Irregularidade financeira, Outro (especifique).

Observações: o campo 8 é obrigatório no formulário atual mesmo quando o 7 é "Não" (o Elementor o esconde, então na
prática só vale com "Sim"). No HubSpot, deixe-o opcional e condicional. Se a pessoa escolher o anonimato, o formulário
não deve coletar nome nem contato (a pergunta 10 só faz sentido com identificação).
Destinos de e-mail hoje: ouvidoria@vertigo.com.br e comite.integridade@vertigo.com.br.
