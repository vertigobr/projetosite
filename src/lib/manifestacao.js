// Regras do formulário de Ouvidoria e do Canal de Denúncias, sem dependência de framework.
// O navegador usa para mostrar e esconder campos e para avisar antes de enviar; a Function (functions/api/manifestacao.js) usa para decidir de verdade.

// `emailPublico` é o endereço mostrado na página como alternativa ao formulário. Para onde o envio vai decide o ambiente (DESTINO_OUVIDORIA e DESTINO_DENUNCIA no Pages), para o preview não escrever na caixa real.
export const CANAIS = {
  ouvidoria: {
    emailPublico: "ouvidoria@vertigo.com.br",
    rotulo: "Ouvidoria",
    tipos: [
      { id: "reclamacao", pt: "Reclamação", en: "Complaint" },
      { id: "sugestao", pt: "Sugestão", en: "Suggestion" },
      { id: "elogio", pt: "Elogio", en: "Compliment" },
      { id: "solicitacao", pt: "Solicitação", en: "Request" },
      { id: "critica", pt: "Crítica ou feedback", en: "Criticism or feedback" },
      { id: "conflito-atendimento", pt: "Conflito ou dificuldade no atendimento", en: "Conflict or difficulty in service" },
      { id: "processos-internos", pt: "Problemas com processos internos", en: "Problems with internal processes" },
      { id: "comunicacao", pt: "Problemas com comunicação", en: "Communication problems" },
      { id: "outro", pt: "Outro (especifique)", en: "Other (specify)" },
    ],
  },
  denuncia: {
    emailPublico: "comite.integridade@vertigo.com.br",
    rotulo: "Denúncia",
    tipos: [
      { id: "corrupcao", pt: "Corrupção, fraude ou suborno", en: "Corruption, fraud or bribery" },
      { id: "assedio-moral", pt: "Assédio moral", en: "Moral harassment" },
      { id: "assedio-sexual", pt: "Assédio sexual", en: "Sexual harassment" },
      { id: "conflito-interesses", pt: "Conflito de interesses", en: "Conflict of interest" },
      { id: "discriminacao", pt: "Discriminação ou preconceito", en: "Discrimination or prejudice" },
      { id: "violacao-politicas", pt: "Violação de políticas internas", en: "Violation of internal policies" },
      { id: "irregularidade-financeira", pt: "Irregularidade financeira", en: "Financial irregularity" },
      { id: "outro", pt: "Outro (especifique)", en: "Other (specify)" },
    ],
  },
};

export const LIMITES = {
  anexoBytes: 5 * 1024 * 1024,
  curto: 200,
  descricao: 5000,
  extensoes: ["jpg", "jpeg", "gif", "png", "webp", "pdf", "doc", "docx", "txt", "csv"],
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEFONE = /^\+?[\d\s().-]{8,30}$/;

/**
 * Manifestação já validada: o resto do código confia nestes campos.
 * Para quem escolhe o anonimato, nome, contato e retorno nunca existem aqui.
 * @typedef {{
 *   canal: keyof typeof CANAIS, identificado: boolean, nome: string, contato: string,
 *   tipo: string, tipoRotulo: string, tipoOutro: string, descricao: string, quando: string,
 *   retorno: boolean, anexo: { name: string, size: number } | null,
 * }} Manifestacao
 */

/** @typedef {"obrigatorio" | "invalido" | "longo" | "anexo-grande" | "anexo-tipo" | "aceite"} CodigoErro */

const limpar = (v) =>
  String(v ?? "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/\r\n?/g, "\n")
    .trim();

export const novoId = () => crypto.randomUUID();
export const protocoloDe = (id) => id.replace(/-/g, "").slice(0, 8).toUpperCase();

const extensaoDe = (nome) => (nome.includes(".") ? nome.split(".").pop().toLowerCase() : "");

/** Nome de arquivo que pode ir para o e-mail sem caminho nem caracteres de controle. */
export const nomeSeguro = (nome) => {
  const base = String(nome ?? "").split(/[\\/]/).pop();
  const ok = base.replace(/[^\p{L}\p{N}._ ()-]/gu, "_").slice(-100);
  return ok || "anexo";
};

/**
 * Fronteira de entrada: texto cru do formulário vira Manifestacao ou uma lista de erros por campo.
 * @param {Record<string, unknown>} entrada campos de texto do formulário (sem o arquivo)
 * @param {{ name: string, size: number } | null} [anexo] arquivo enviado, se houver
 * @returns {{ ok: true, valor: Manifestacao } | { ok: false, erros: Record<string, CodigoErro | "invalido"> }}
 */
export function validar(entrada, anexo = null) {
  const canal = CANAIS[/** @type {keyof typeof CANAIS} */ (entrada.canal)];
  if (!canal) return { ok: false, erros: { canal: "invalido" } };
  /** @type {Record<string, CodigoErro>} */
  const erros = {};

  const texto = (campo, max) => {
    const v = limpar(entrada[campo]);
    if (!v) erros[campo] = "obrigatorio";
    else if (v.length > max) erros[campo] = "longo";
    return v;
  };

  const identificar = limpar(entrada.identificar);
  if (!identificar) erros.identificar = "obrigatorio";
  else if (identificar !== "sim" && identificar !== "anonimo") erros.identificar = "invalido";
  const identificado = identificar === "sim";

  let nome = "";
  let contato = "";
  let retorno = false;
  if (identificado) {
    nome = texto("nome", LIMITES.curto);
    contato = texto("contato", LIMITES.curto);
    if (contato && !EMAIL.test(contato) && !TELEFONE.test(contato)) erros.contato = "invalido";
    const r = limpar(entrada.retorno);
    if (!r) erros.retorno = "obrigatorio";
    else if (r !== "sim" && r !== "nao") erros.retorno = "invalido";
    retorno = r === "sim";
  }

  const tipoId = limpar(entrada.tipo);
  const tipo = canal.tipos.find((t) => t.id === tipoId);
  if (!tipoId) erros.tipo = "obrigatorio";
  else if (!tipo) erros.tipo = "invalido";
  const tipoOutro = tipoId === "outro" ? texto("tipoOutro", LIMITES.curto) : "";

  const descricao = texto("descricao", LIMITES.descricao);
  const quando = texto("quando", LIMITES.curto);

  const aceite = ["on", "sim", "true", "1"].includes(limpar(entrada.aceite).toLowerCase());
  if (!aceite) erros.aceite = "aceite";

  let anexoOk = null;
  if (anexo && anexo.size > 0) {
    if (anexo.size > LIMITES.anexoBytes) erros.anexo = "anexo-grande";
    else if (!LIMITES.extensoes.includes(extensaoDe(anexo.name))) erros.anexo = "anexo-tipo";
    else anexoOk = { name: nomeSeguro(anexo.name), size: anexo.size };
  }

  if (Object.keys(erros).length) return { ok: false, erros };
  return {
    ok: true,
    valor: {
      canal: /** @type {keyof typeof CANAIS} */ (entrada.canal),
      identificado, nome, contato, tipo: tipo.id, tipoRotulo: tipo.pt, tipoOutro, descricao, quando, retorno, anexo: anexoOk,
    },
  };
}

const tamanho = (bytes) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

const MAX_DESTINOS = 5;

/**
 * Lista de destinatários vinda de uma variável de ambiente: endereços separados por vírgula.
 * Vazia, com endereço inválido ou com mais de MAX_DESTINOS vira erro: é configuração quebrada, e quem recebe uma denúncia não pode ser um palpite.
 * @param {unknown} valor
 * @returns {{ ok: true, enderecos: string[] } | { ok: false }}
 */
export function listarDestinos(valor) {
  const enderecos = [...new Set(String(valor ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean))];
  const valida = enderecos.length > 0 && enderecos.length <= MAX_DESTINOS && enderecos.every((e) => EMAIL.test(e));
  return valida ? { ok: true, enderecos } : { ok: false };
}

/**
 * E-mail em texto puro para a caixa do canal. O assunto só leva valores controlados (prefixo da configuração, canal, protocolo, tipo da lista), nunca texto livre.
 * @param {Manifestacao} m
 * @param {{ protocolo: string, agora: Date, prefixo?: string }} ctx
 */
export function montarEmail(m, { protocolo, agora, prefixo = "" }) {
  const canal = CANAIS[m.canal];
  const quandoRecebeu = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }).format(agora);
  const linhas = [
    `Canal: ${canal.rotulo}`,
    `Protocolo: ${protocolo}`,
    `Recebida em: ${quandoRecebeu} (horário de Brasília)`,
    "",
    m.identificado ? `Identificação: ${m.nome}` : "Identificação: anônimo (nenhum dado pessoal foi solicitado)",
    ...(m.identificado ? [`Contato: ${m.contato}`, `Retorno: ${m.retorno ? "autoriza contato" : "prefere não ser contatado"}`] : []),
    "",
    `Tipo de manifestação: ${m.tipoRotulo}${m.tipoOutro ? ` — ${m.tipoOutro}` : ""}`,
    `Quando ocorreu: ${m.quando}`,
    "",
    "Descrição:",
    m.descricao,
    "",
    m.anexo ? `Anexo: ${m.anexo.name} (${tamanho(m.anexo.size)})` : "Anexo: nenhum",
  ];
  return {
    subject: `${prefixo.replace(/[\r\n]/g, "")}[${canal.rotulo} · ${protocolo}] ${m.tipoRotulo}`,
    text: linhas.join("\n"),
    replyTo: m.identificado && EMAIL.test(m.contato) ? m.contato : undefined,
  };
}

/** Base64 de bytes sem depender de Buffer (a Function roda sem nodejs_compat). */
export function paraBase64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
