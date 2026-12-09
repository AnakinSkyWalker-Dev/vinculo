import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/* -------------------------------------------------------------------------- */
/* Senhas                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Gera hash scrypt com salt aleatorio no formato `scrypt$<salt>$<hash>`.
 *
 * Fica em modulo proprio (sem dependencia do banco) para que a criacao do
 * usuario inicial do banco possa usa-lo sem ciclo de importacao.
 */
export function gerarHashSenha(senha: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(senha, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

/** Verifica uma senha contra o hash armazenado, em tempo constante. */
export function verificarSenha(senha: string, hash: string): boolean {
  const partes = hash.split("$");
  if (partes.length !== 3 || partes[0] !== "scrypt") return false;
  const derived = Buffer.from(partes[2], "hex");
  const esperado = scryptSync(senha, partes[1], 64);
  if (derived.length !== esperado.length) return false;
  return timingSafeEqual(derived, esperado);
}

/** Gera um token opaco de sessao (32 bytes aleatorios em hexadecimal). */
export function gerarToken(): string {
  return randomBytes(32).toString("hex");
}

/** Hash SHA-256 do token: o token em claro nunca e gravado no banco. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
