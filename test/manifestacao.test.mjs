import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { CANAIS, LIMITES, montarEmail, nomeSeguro, paraBase64, protocoloDe, validar } from "../src/lib/manifestacao.js";
import { onRequestPost } from "../functions/api/manifestacao.js";

const base = {
  canal: "ouvidoria", identificar: "sim", nome: "Maria Souza", contato: "maria@exemplo.com", retorno: "sim",
  tipo: "reclamacao", descricao: "O atendimento demorou.", quando: "ontem", aceite: "on",
};
const erros = (entrada, anexo) => {
  const r = validar(entrada, anexo);
  assert.equal(r.ok, false);
  return r.erros;
};

describe("validar", () => {
  test("aceita manifestação identificada completa", () => {
    const r = validar(base);
    assert.equal(r.ok, true);
    assert.equal(r.valor.nome, "Maria Souza");
    assert.equal(r.valor.retorno, true);
    assert.equal(r.valor.tipoRotulo, "Reclamação");
  });

  test("anonimato descarta nome, contato e retorno mesmo que venham no envio", () => {
    const r = validar({ ...base, identificar: "anonimo" });
    assert.equal(r.ok, true);
    assert.deepEqual([r.valor.identificado, r.valor.nome, r.valor.contato, r.valor.retorno], [false, "", "", false]);
  });

  test("anonimato não exige nome nem contato", () => {
    const { nome, contato, retorno, ...resto } = base;
    assert.equal(validar({ ...resto, identificar: "anonimo" }).ok, true);
  });

  test("identificação exige nome, contato válido e retorno", () => {
    assert.deepEqual(erros({ ...base, nome: "", contato: "", retorno: "" }), { nome: "obrigatorio", contato: "obrigatorio", retorno: "obrigatorio" });
    assert.deepEqual(erros({ ...base, contato: "não sei" }), { contato: "invalido" });
    assert.equal(validar({ ...base, contato: "+55 (21) 99999-0000" }).ok, true);
  });

  test("o tipo precisa existir no canal", () => {
    assert.deepEqual(erros({ ...base, tipo: "corrupcao" }), { tipo: "invalido" });
    assert.equal(validar({ ...base, canal: "denuncia", tipo: "corrupcao" }).ok, true);
    assert.deepEqual(erros({ ...base, tipo: "" }), { tipo: "obrigatorio" });
  });

  test("'outro' exige especificação; os demais tipos a ignoram", () => {
    assert.deepEqual(erros({ ...base, tipo: "outro" }), { tipoOutro: "obrigatorio" });
    assert.equal(validar({ ...base, tipo: "outro", tipoOutro: "algo novo" }).valor.tipoOutro, "algo novo");
    assert.equal(validar({ ...base, tipoOutro: "lixo" }).valor.tipoOutro, "");
  });

  test("canal desconhecido é recusado", () => {
    assert.deepEqual(erros({ ...base, canal: "outro-canal" }), { canal: "invalido" });
  });

  test("exige descrição, data do fato e aceite da política", () => {
    assert.deepEqual(erros({ ...base, descricao: "  ", quando: "", aceite: "" }), { descricao: "obrigatorio", quando: "obrigatorio", aceite: "aceite" });
  });

  test("limita o tamanho dos textos", () => {
    assert.deepEqual(erros({ ...base, descricao: "x".repeat(LIMITES.descricao + 1) }), { descricao: "longo" });
  });

  test("remove caracteres de controle e normaliza quebras de linha", () => {
    const r = validar({ ...base, descricao: "a\u0000b\r\nc" });
    assert.equal(r.valor.descricao, "ab\nc");
  });

  describe("anexo", () => {
    test("arquivo vazio, como o de um campo sem escolha, conta como sem anexo", () => {
      assert.equal(validar(base, { name: "", size: 0 }).valor.anexo, null);
    });
    test("recusa acima do limite e extensão fora da lista", () => {
      assert.deepEqual(erros(base, { name: "a.pdf", size: LIMITES.anexoBytes + 1 }), { anexo: "anexo-grande" });
      assert.deepEqual(erros(base, { name: "a.exe", size: 10 }), { anexo: "anexo-tipo" });
      assert.deepEqual(erros(base, { name: "semextensao", size: 10 }), { anexo: "anexo-tipo" });
    });
    test("aceita extensão permitida em qualquer caixa", () => {
      assert.deepEqual(validar(base, { name: "Prova.PDF", size: 10 }).valor.anexo, { name: "Prova.PDF", size: 10 });
    });
    test("nome do arquivo perde caminho e caracteres perigosos", () => {
      assert.equal(nomeSeguro("../../etc/pas<s>wd.txt"), "pas_s_wd.txt");
      assert.equal(nomeSeguro(""), "anexo");
    });
  });
});

describe("montarEmail", () => {
  const ctx = { protocolo: "AB12CD34", agora: new Date("2026-12-21T18:04:00Z") };
  const valor = (extra) => validar({ ...base, ...extra }).valor;

  test("cada canal vai para a sua caixa", () => {
    assert.equal(montarEmail(valor(), ctx).to, CANAIS.ouvidoria.destino);
    assert.equal(montarEmail(valor({ canal: "denuncia", tipo: "assedio-moral" }), ctx).to, "comite.integridade@vertigo.com.br");
  });

  test("assunto leva canal, protocolo e tipo da lista, nunca texto livre", () => {
    const e = montarEmail(valor({ tipo: "outro", tipoOutro: "linha\nBcc: x@y.z" }), ctx);
    assert.equal(e.subject, "[Ouvidoria · AB12CD34] Outro (especifique)");
  });

  test("corpo traz os dados e a hora de Brasília", () => {
    const { text } = montarEmail(valor(), ctx);
    assert.match(text, /Recebida em: 21\/12\/2026,? 15:04/);
    assert.match(text, /Identificação: Maria Souza/);
    assert.match(text, /O atendimento demorou\./);
  });

  test("responder vai para o e-mail da pessoa só quando ela se identificou com e-mail", () => {
    assert.equal(montarEmail(valor(), ctx).replyTo, "maria@exemplo.com");
    assert.equal(montarEmail(valor({ contato: "21999990000" }), ctx).replyTo, undefined);
    assert.equal(montarEmail(valor({ identificar: "anonimo" }), ctx).replyTo, undefined);
  });

  test("manifestação anônima não carrega nenhum dado pessoal", () => {
    const { text } = montarEmail(valor({ identificar: "anonimo" }), ctx);
    assert.doesNotMatch(text, /Maria|maria@|Contato:/);
    assert.match(text, /anônimo/);
  });
});

test("paraBase64 confere com Buffer em arquivo grande", () => {
  const bytes = Uint8Array.from({ length: 100_003 }, (_, i) => i % 251);
  assert.equal(paraBase64(bytes), Buffer.from(bytes).toString("base64"));
});

test("protocolo são 8 caracteres do id, em maiúsculas", () => {
  assert.equal(protocoloDe("0a1b2c3d-1111-4222-8333-444455556666"), "0A1B2C3D");
});

describe("POST /api/manifestacao", () => {
  const env = { RESEND_API_KEY: "re_teste", MAIL_FROM: "Site <nao-responder@avisos.vertigo.com.br>", TURNSTILE_SECRET: "segredo" };
  const realFetch = globalThis.fetch;
  const realError = console.error;
  let chamadas;
  let turnstile;
  let resend;
  let logs;

  beforeEach(() => {
    chamadas = [];
    logs = [];
    turnstile = () => Response.json({ success: true });
    resend = () => Response.json({ id: "email_1" });
    console.error = (...a) => logs.push(a.join(" "));
    globalThis.fetch = async (url, init) => {
      chamadas.push({ url: String(url), init });
      if (String(url).includes("turnstile")) return turnstile();
      if (String(url).includes("resend")) return resend();
      throw new Error(`fetch inesperado: ${url}`);
    };
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
    console.error = realError;
  });

  const pedido = (campos = {}, { origin = "https://vertigo.com.br", arquivo } = {}) => {
    const f = new FormData();
    const todos = { ...base, "cf-turnstile-response": "token", website: "", ...campos };
    for (const [k, v] of Object.entries(todos)) f.append(k, v);
    if (arquivo) f.append("anexo", arquivo, "prova.pdf");
    return new Request("https://vertigo.com.br/api/manifestacao", { method: "POST", body: f, headers: { Origin: origin } });
  };
  const chamar = (req, e = env) => onRequestPost({ request: req, env: e });
  const resendCalls = () => chamadas.filter((c) => c.url.includes("resend"));

  test("envia o e-mail e devolve o protocolo", async () => {
    const res = await chamar(pedido());
    assert.equal(res.status, 200);
    const { ok, protocolo } = await res.json();
    assert.equal(ok, true);
    assert.match(protocolo, /^[0-9A-F]{8}$/);
    assert.equal(resendCalls().length, 1);
    const { init } = resendCalls()[0];
    const corpo = JSON.parse(init.body);
    assert.deepEqual(corpo.to, ["ouvidoria@vertigo.com.br"]);
    assert.equal(corpo.from, env.MAIL_FROM);
    assert.equal(corpo.reply_to, "maria@exemplo.com");
    assert.match(init.headers["Idempotency-Key"], /^[0-9a-f-]{36}$/);
    assert.equal(protocoloDe(init.headers["Idempotency-Key"]), protocolo);
    assert.equal(init.headers.Authorization, "Bearer re_teste");
  });

  test("anexa o arquivo em base64", async () => {
    await chamar(pedido({}, { arquivo: new Blob(["conteudo"]) }));
    const corpo = JSON.parse(resendCalls()[0].init.body);
    assert.deepEqual(corpo.attachments, [{ filename: "prova.pdf", content: Buffer.from("conteudo").toString("base64") }]);
  });

  test("não repassa o IP ao Turnstile", async () => {
    await chamar(pedido());
    const body = chamadas[0].init.body;
    assert.deepEqual([...body.keys()].sort(), ["response", "secret"]);
  });

  test("sem configuração responde 503", async () => {
    assert.equal((await chamar(pedido(), { ...env, RESEND_API_KEY: "" })).status, 503);
    assert.equal(chamadas.length, 0);
  });

  test("recusa origem de outro site", async () => {
    assert.equal((await chamar(pedido({}, { origin: "https://outro.com" }))).status, 403);
    assert.equal((await chamar(pedido({}, { origin: "null" }))).status, 403);
    assert.equal(chamadas.length, 0);
  });

  test("robô (campo escondido preenchido) recebe sucesso falso e nada é enviado", async () => {
    const res = await chamar(pedido({ website: "http://spam" }));
    assert.equal(res.status, 200);
    assert.equal((await res.json()).ok, true);
    assert.equal(chamadas.length, 0);
  });

  test("dados inválidos voltam com os campos e sem tocar em Turnstile nem Resend", async () => {
    const res = await chamar(pedido({ descricao: "" }));
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { erro: "validacao", campos: { descricao: "obrigatorio" } });
    assert.equal(chamadas.length, 0);
  });

  test("token do Turnstile recusado não envia e-mail", async () => {
    turnstile = () => Response.json({ success: false });
    const res = await chamar(pedido());
    assert.equal(res.status, 400);
    assert.equal((await res.json()).erro, "captcha");
    assert.equal(resendCalls().length, 0);
  });

  test("sem token do Turnstile é recusado", async () => {
    assert.equal((await chamar(pedido({ "cf-turnstile-response": "" }))).status, 400);
  });

  test("Turnstile fora do ar não impede a denúncia", async () => {
    turnstile = () => new Response("erro", { status: 500 });
    assert.equal((await chamar(pedido())).status, 200);
    assert.equal(resendCalls().length, 1);
  });

  test("falha 5xx do Resend tenta de novo com a mesma chave e, se persistir, devolve erro", async () => {
    resend = () => new Response("falha", { status: 500 });
    const res = await chamar(pedido());
    assert.equal(res.status, 502);
    assert.equal((await res.json()).erro, "envio");
    const chaves = resendCalls().map((c) => c.init.headers["Idempotency-Key"]);
    assert.equal(chaves.length, 2);
    assert.equal(chaves[0], chaves[1]);
  });

  test("Resend que falha uma vez e responde na segunda entrega a manifestação", async () => {
    let n = 0;
    resend = () => (++n === 1 ? new Response("falha", { status: 503 }) : Response.json({ id: "x" }));
    assert.equal((await chamar(pedido())).status, 200);
    assert.equal(resendCalls().length, 2);
  });

  test("erro 4xx do Resend não é repetido", async () => {
    resend = () => new Response("inválido", { status: 422 });
    assert.equal((await chamar(pedido())).status, 502);
    assert.equal(resendCalls().length, 1);
  });

  test("o log nunca leva o conteúdo da manifestação", async () => {
    resend = () => new Response("falha", { status: 500 });
    await chamar(pedido({ descricao: "segredo-da-denuncia", nome: "Fulano Sigiloso" }));
    assert.ok(logs.length > 0);
    assert.doesNotMatch(logs.join("\n"), /segredo-da-denuncia|Fulano|maria@/);
  });
});
