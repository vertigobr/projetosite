// POST /api/manifestacao: recebe o formulário da Ouvidoria e do Canal de Denúncias e envia por e-mail (Resend).
// Segredos no Pages: RESEND_API_KEY, TURNSTILE_SECRET. Variáveis: MAIL_FROM, DESTINO_OUVIDORIA e DESTINO_DENUNCIA (endereços separados por vírgula),
// e, só fora da produção, ASSUNTO_PREFIXO (por exemplo "[TESTE] "). Sem o destino do canal não há envio: nunca existe destino padrão no código.
// Sigilo: nada do conteúdo, do IP nem do anexo vai para log; o IP não é repassado ao Turnstile nem ao e-mail.
import { LIMITES, listarDestinos, montarEmail, novoId, nomeSeguro, paraBase64, protocoloDe, validar } from "../../src/lib/manifestacao.js";

const json = (corpo, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

const VARIAVEL_DESTINO = { ouvidoria: "DESTINO_OUVIDORIA", denuncia: "DESTINO_DENUNCIA" };

// Folga sobre o anexo máximo para os demais campos e o envelope multipart.
const MAX_CORPO = LIMITES.anexoBytes + 256 * 1024;

/** Navegadores sempre mandam Origin em POST entre sites; "null" (iframe isolado) e hosts diferentes são recusados. */
function mesmaOrigem(request) {
  const origem = request.headers.get("Origin");
  if (!origem) return true;
  try {
    return new URL(origem).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

/** "ok" | "invalido" | "indisponivel". Indisponível não bloqueia: perder uma denúncia custa mais que deixar passar um robô. */
async function verificarTurnstile(token, segredo) {
  if (!token) return "invalido";
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: segredo, response: token }),
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) return "indisponivel";
    return (await r.json()).success ? "ok" : "invalido";
  } catch {
    return "indisponivel";
  }
}

/** Duas tentativas: a Idempotency-Key impede e-mail duplicado se a primeira chegou e a resposta se perdeu. */
async function enviarEmail(env, corpo, idempotencia) {
  for (let tentativa = 1; tentativa <= 2; tentativa++) {
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": idempotencia },
        body: JSON.stringify(corpo),
        signal: AbortSignal.timeout(10000),
      });
      if (r.ok) return true;
      console.error("manifestacao: resend recusou", r.status);
      if (r.status < 500 && r.status !== 429) return false;
    } catch {
      console.error("manifestacao: resend sem resposta");
    }
  }
  return false;
}

export async function onRequestPost({ request, env }) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM || !env.TURNSTILE_SECRET) return json({ erro: "indisponivel" }, 503);

  if (!mesmaOrigem(request)) return json({ erro: "origem" }, 403);

  const tamanhoDeclarado = Number(request.headers.get("Content-Length"));
  if (tamanhoDeclarado > MAX_CORPO) return json({ erro: "validacao", campos: { anexo: "anexo-grande" } }, 413);

  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ erro: "invalido" }, 400);
  }

  // Campo escondido que pessoas não veem: se veio preenchido é robô. Responde como sucesso para não ensinar o robô.
  if (String(form.get("website") ?? "") !== "") return json({ ok: true, protocolo: protocoloDe(novoId()) });

  const entrada = {};
  let arquivo = null;
  for (const [campo, valor] of form.entries()) {
    if (typeof valor === "string") entrada[campo] = valor;
    else if (campo === "anexo") arquivo = valor;
  }

  const r = validar(entrada, arquivo);
  if (!r.ok) return json({ erro: "validacao", campos: r.erros }, 400);

  // Antes do Turnstile, para um erro de configuração não gastar o token da pessoa.
  const destinos = listarDestinos(env[VARIAVEL_DESTINO[r.valor.canal]]);
  if (!destinos.ok) return json({ erro: "indisponivel" }, 503);

  if ((await verificarTurnstile(String(form.get("cf-turnstile-response") ?? ""), env.TURNSTILE_SECRET)) === "invalido") {
    return json({ erro: "captcha" }, 400);
  }

  const id = novoId();
  const protocolo = protocoloDe(id);
  const email = montarEmail(r.valor, { protocolo, agora: new Date(), prefixo: env.ASSUNTO_PREFIXO });
  const anexos = arquivo && r.valor.anexo
    ? [{ filename: nomeSeguro(arquivo.name), content: paraBase64(new Uint8Array(await arquivo.arrayBuffer())) }]
    : [];

  const enviado = await enviarEmail(
    env,
    { from: env.MAIL_FROM, to: destinos.enderecos, subject: email.subject, text: email.text, reply_to: email.replyTo, attachments: anexos },
    id,
  );
  return enviado ? json({ ok: true, protocolo }) : json({ erro: "envio" }, 502);
}
