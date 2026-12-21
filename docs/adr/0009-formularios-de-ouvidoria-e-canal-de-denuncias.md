# 0009. Destino dos formulários de Ouvidoria e Canal de Denúncias

- **Status:** Aceito (o Comitê de Integridade aprovou o destino por e-mail em 21/12/2026; no ar na produção; as perguntas ao jurídico abaixo seguem abertas)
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
Opção 2, na forma mais simples: uma Pages Function (`functions/api/manifestacao.js`) que valida, confere o Turnstile e envia por e-mail pelo Resend para a caixa de cada canal. A opção 1 (HubSpot) foi descartada por André: um CRM de marketing não é lugar para manifestações sigilosas.

Desenho:
- Domínio de envio `avisos.vertigo.com.br`, verificado no Resend na região São Paulo (`sa-east-1`). Os registros ficam só sob o subdomínio; MX, SPF e DMARC do apex não mudam.
- Sem armazenamento próprio (sem R2, KV ou banco): a Function só responde "enviado" se o Resend confirmar, e responde erro caso contrário, com o e-mail do canal como alternativa. O e-mail é o único registro.
- Turnstile contra robôs. Se o serviço de verificação estiver fora do ar, o envio passa, porque perder uma denúncia custa mais que deixar passar um robô. O IP não é repassado ao Turnstile nem ao e-mail, e nada do conteúdo vai para log.
- Rastreamento de abertura e de clique desligado no domínio. Um protocolo de 8 caracteres identifica a manifestação no assunto do e-mail e na confirmação.
- Anonimato: quem escolhe permanecer anônimo não informa nome nem contato, e o servidor descarta esses campos mesmo que venham no envio. O anonimato é perante a empresa; a Cloudflare e o Resend, como operadores, enxergam o tráfego e o e-mail.
- O campo "Possui documentos?" do formulário antigo virou só o campo de arquivo opcional (até 5 MB; imagem, PDF, Word, TXT ou CSV).
- O assunto e o destino dependem só do canal e do tipo escolhido na lista, nunca de texto livre.

### Perguntas para o Comitê e o jurídico
O Comitê aprovou que as manifestações cheguem por e-mail às caixas dos canais. Seguem sem registro o acesso a cada caixa, o prazo de guarda e a resposta do jurídico às perguntas 2 e 3.
1. As manifestações podem ficar como e-mail nas caixas `ouvidoria@` e `comite.integridade@`? Quem tem acesso a cada caixa e por quanto tempo se guarda?
2. O Resend (operador nos EUA, com os dados trafegando pelo serviço) é aceitável? Qual o prazo de retenção do log de envio e o que consta no contrato (LGPD, transferência internacional)?
3. O texto sobre anonimato nas páginas precisa de revisão jurídica.
4. O formulário antigo (Elementor Pro) guarda submissões no banco do WordPress? Se guarda, exportar antes de desligar o servidor.

### O que não resolve
Não há trilha de caso nem status, como em qualquer opção por e-mail. Se o Comitê exigir isso, a opção 3 (plataforma de canal de denúncia) volta à mesa e só o `send()` e o formulário mudam.

## Consequências
- Sem a chave pública do Turnstile no build, as páginas continuam mostrando o aviso com o e-mail do canal. Ligar é configurar no Pages as sete variáveis (tabela em `docs/FORMULARIOS-OUVIDORIA-DENUNCIAS.md`) e fazer um deploy. O destino do envio é variável por ambiente (`DESTINO_OUVIDORIA`, `DESTINO_DENUNCIA`), sem valor padrão no código: o preview envia para a equipe com o assunto marcado `[TESTE]`, e só a produção aponta para as caixas reais.
- Mais uma Function e um terceiro (Resend) no caminho de um canal sigiloso: monitorar falhas de envio e testar o fluxo depois de cada mudança de domínio ou de chave.
- Antes do corte de DNS, o fluxo precisa de um envio real na produção em cada canal e de um teste no domínio real (`docs/ROADMAP.md`).
