import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db, queryOne, run, now } from "@/lib/db/client";
import { papelPermite, type Papel, type Permissao } from "@/lib/rbac";

const COOKIE_NAME = "vinculo_sessao";
const SESSAO_DIAS = 7;

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  papel: Papel;
  telefone: string | null;
  ativo: number;
}

/* -------------------------------------------------------------------------- */
/* Senhas                                                                      */
/* -------------------------------------------------------------------------- */

/** Gera hash scrypt com salt aleatorio no formato `scrypt$<salt>$<hash>`. */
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

/* -------------------------------------------------------------------------- */
/* Sessões                                                                     */
/* -------------------------------------------------------------------------- */

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function criarSessao(usuarioId: number, userAgent?: string): { token: string; expiraEm: string } {
  const token = randomBytes(32).toString("hex");
  const expiraEm = new Date(Date.now() + SESSAO_DIAS * 24 * 60 * 60 * 1000).toISOString();

  run(
    `INSERT INTO sessoes (id, usuario_id, token_hash, expira_em, user_agent, criado_em)
     VALUES (?, ?, ?, ?, ?, ?)`,
    hashToken(token),
    usuarioId,
    hashToken(token),
    expiraEm,
    userAgent?.slice(0, 255) ?? null,
    now(),
  );

  return { token, expiraEm };
}

export async function destruirSessao(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) {
    run("DELETE FROM sessoes WHERE token_hash = ?", hashToken(token));
    store.delete(COOKIE_NAME);
  }
}

/** Aplica o cookie de sessao (httpOnly, sameSite lax, seguro em producao). */
export async function definirCookieSessao(token: string, expiraEm: string): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expiraEm),
  });
}

/* -------------------------------------------------------------------------- */
/* Autenticação                                                                */
/* -------------------------------------------------------------------------- */

export function autenticar(email: string, senha: string): Usuario | null {
  const registro = queryOne<{
    id: number;
    nome: string;
    email: string;
    senha_hash: string;
    papel: Papel;
    telefone: string | null;
    ativo: number;
  }>("SELECT * FROM usuarios WHERE email = ? AND ativo = 1", email.trim().toLowerCase());

  if (!registro) return null;
  if (!verificarSenha(senha, registro.senha_hash)) return null;

  run("UPDATE usuarios SET ultimo_acesso = ? WHERE id = ?", now(), registro.id);

  return {
    id: registro.id,
    nome: registro.nome,
    email: registro.email,
    papel: registro.papel,
    telefone: registro.telefone,
    ativo: registro.ativo,
  };
}

/** Recupera o usuario da requisição atual, ou null se nao houver sessao valida. */
export async function usuarioAtual(): Promise<Usuario | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const sessao = queryOne<{ usuario_id: number; expira_em: string }>(
    "SELECT usuario_id, expira_em FROM sessoes WHERE token_hash = ?",
    hashToken(token),
  );
  if (!sessao) return null;
  if (new Date(sessao.expira_em).getTime() < Date.now()) {
    run("DELETE FROM sessoes WHERE token_hash = ?", hashToken(token));
    return null;
  }

  const usuario = queryOne<Usuario>(
    "SELECT id, nome, email, papel, telefone, ativo FROM usuarios WHERE id = ? AND ativo = 1",
    sessao.usuario_id,
  );
  return usuario ?? null;
}

/** Exige sessao valida; redireciona ao login caso contrario. */
export async function exigirUsuario(): Promise<Usuario> {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");
  return usuario;
}

/** Exige sessao valida + permissao; caso falte, retorna 403. */
export async function exigirPermissao(permissao: Permissao): Promise<Usuario> {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/login");
  if (!papelPermite(usuario.papel, permissao)) {
    throw new Error("Acesso negado: você não tem permissão para esta ação.");
  }
  return usuario;
}

/** Registra uma acao no log de auditoria. */
export function registrarAuditoria(
  usuario: Usuario | null,
  acao: string,
  entidade: string,
  entidadeId?: number | null,
  detalhes?: string,
): void {
  run(
    `INSERT INTO auditoria (usuario_id, usuario_nome, acao, entidade, entidade_id, detalhes, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    usuario?.id ?? null,
    usuario?.nome ?? "sistema",
    acao,
    entidade,
    entidadeId ?? null,
    detalhes ?? null,
    now(),
  );
}

/** Remove sessoes expiradas (higiene periodica). */
export function limparSessoesExpiradas(): number {
  const result = run("DELETE FROM sessoes WHERE expira_em < ?", now());
  return result.changes;
}

export { db, COOKIE_NAME };
