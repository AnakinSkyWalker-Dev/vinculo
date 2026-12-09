import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Sessao sem estado (stateless), assinada com HMAC-SHA256.
 *
 * Por que existe: em ambiente serverless com varias instancias (Vercel), cada
 * instancia tem seu proprio banco temporario. Uma sessao guardada no banco
 * (tabela `sessoes`) fica presa a instancia que autenticou a pessoa: no
 * primeiro acesso que cair em outra instancia, o cookie nao e encontrado e a
 * pessoa volta para a tela de login — mesmo com a senha correta.
 *
 * Com a sessao sem estado, o proprio cookie carrega a identidade (assinada
 * com um segredo compartilhado por todas as instancias). Qualquer instancia
 * valida a assinatura e reconhece a pessoa, sem consultar o banco.
 *
 * O banco continua sendo a fonte de verdade quando ele existe: se o usuario
 * esta no banco local, ele e lido de la (assim, mudanca de papel ou
 * desativacao passam a valer imediatamente). O payload do cookie so e usado
 * quando o registro nao existe no banco local — caso tipico de outra
 * instancia, que ainda nao tem aquele usuario.
 */

/** Prefixo que identifica um cookie de sessao sem estado. */
export const PREFIXO_SESSAO = "v1";

/** Dados da pessoa que carregam o cookie (sem dados sensiveis). */
export interface PayloadSessao {
  /** Identificador do usuario no banco. */
  uid: number;
  /** Nome exibido. */
  nome: string;
  /** E-mail de acesso. */
  email: string;
  /** Papel (direcao, secretaria, ...). */
  papel: string;
  /** Expiracao em segundos desde a epoca (Unix). */
  exp: number;
}

function base64url(dado: Buffer | string): string {
  return Buffer.from(dado).toString("base64url");
}

function assinatura(conteudo: string, segredo: string): string {
  return createHmac("sha256", segredo).update(conteudo).digest("base64url");
}

/**
 * Assina um payload e devolve o token do cookie.
 *
 * Formato: `v1.<payload em base64url>.<assinatura em base64url>`.
 */
export function assinarSessao(payload: PayloadSessao, segredo: string): string {
  const corpo = base64url(JSON.stringify(payload));
  return `${PREFIXO_SESSAO}.${corpo}.${assinatura(`${PREFIXO_SESSAO}.${corpo}`, segredo)}`;
}

/**
 * Valida a assinatura e devolve o payload, ou `null` se o token for
 * invalido, adulterado ou estiver expirado.
 */
export function verificarSessao(token: string, segredo: string, agora = Date.now()): PayloadSessao | null {
  const partes = token.split(".");
  if (partes.length !== 3) return null;
  const [prefixo, corpo, assinaturaRecebida] = partes;
  if (prefixo !== PREFIXO_SESSAO) return null;

  const esperada = assinatura(`${prefixo}.${corpo}`, segredo);
  const a = Buffer.from(assinaturaRecebida);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  let payload: PayloadSessao;
  try {
    payload = JSON.parse(Buffer.from(corpo, "base64url").toString("utf8")) as PayloadSessao;
  } catch {
    return null;
  }

  if (typeof payload?.exp !== "number" || payload.exp * 1000 < agora) return null;
  if (typeof payload?.uid !== "number") return null;

  return payload;
}

/** Indica se o token tem o formato de uma sessao sem estado. */
export function ehTokenSessaoSemEstado(token: string): boolean {
  return token.startsWith(`${PREFIXO_SESSAO}.`);
}
