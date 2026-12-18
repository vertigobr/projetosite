# 0007. Consentimento de cookies: banner próprio com Google Consent Mode v2

- **Status:** Aceito (reavaliar se o jurídico exigir prova de consentimento)
- **Data:** 2026-12-18
- **Decisores:** André (Vertigo), com a análise da sessão de migração

## Contexto
O site atual usa o plugin CookieYes (`cookie-law-info`), com banner "Aceitar todos" e cinco categorias (Necessário, Funcional, Analíticos, Desempenho, Anúncio), todas opcionais desligadas por padrão. O GTM (`GTM-M7B49TS`) carrega sempre. A configuração do banner mora no banco do WordPress, sem chave ou conta para reaproveitar. O site novo estava sem banner.

## Decisão
Banner próprio (`CookieConsent.astro`) com as mesmas cinco categorias, escolha salva no cookie `vtg_consent` por 365 dias (mesma validade do CookieYes) e link "Preferências de cookies" no rodapé.
O estado inicial do Google Consent Mode v2 é negado em tudo, definido por `consent-default.js` antes do GTM; a escolha é reaplicada a cada página e enviada com `gtag('consent','update')`.

## Motivação
Não havia conta de CMP nem decisão de fornecedor, e o site precisava ter consentimento antes do corte. Um banner próprio é pequeno, usa o DS, não adiciona script de terceiros e mantém o comportamento que os visitantes já conhecem.

## Alternativas consideradas
- **CMP gerenciado (CookieYes cloud, Cookiebot):** registra consentimentos e mantém o texto legal, mas exige conta, custo e mais um script de terceiros. Fica como caminho se o jurídico pedir prova de consentimento.
- **Banner do HubSpot:** a conta HubSpot já existe, mas amarra o consentimento a outra ferramenta; não avaliado a fundo.

## Consequências
- Cada tag do container do GTM precisa ter "Consent Settings" configurados; sem isso o Consent Mode não as bloqueia. Exige acesso ao GTM (pendência no roadmap).
- Não há registro dos consentimentos nem geolocalização, que o CookieYes tinha.
- O script de formulários do HubSpot carrega sem consultar o consentimento. Decisão pendente com o jurídico: tratar como necessário, atrasar o script ou usar `_hsp doNotTrack`.
- O texto da Política de Privacidade precisa ser revisado com o jurídico.
