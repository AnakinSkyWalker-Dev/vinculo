"use server";

import { cookies } from "next/headers";
import { COOKIE_NAME, exigirUsuario, registrarAuditoria } from "@/lib/auth";
import { gerarHashSenha, hashToken, verificarSenha } from "@/lib/auth/senha";
import { queryOne, run } from "@/lib/db/client";
import type { ResultadoAcao } from "@/lib/validacao";

/** Tamanho minimo da senha. */
const SENHA_MINIMA = 8;

/**
 * Troca da propria senha.
 *
 * Exige a senha atual (evita que alguemTroque a senha de outra pessoa
 * logada no mesmo aparelho) e encerra as demais sessoes do usuario: se a
 * senha foi trocada porque foi exposta, as sessões antigas deixam de valer.
 */
export async function trocarMinhaSenha(
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const usuario = await exigirUsuario();

  const senhaAtual = String(formData.get("senha_atual") ?? "");
  const novaSenha = String(formData.get("senha_nova") ?? "");
  const confirmacao = String(formData.get("senha_confirmacao") ?? "");

  if (!senhaAtual) return { ok: false, erro: "Informe a senha atual." };
  if (novaSenha.length < SENHA_MINIMA) {
    return { ok: false, erro: `A nova senha deve ter ao menos ${SENHA_MINIMA} caracteres.` };
  }
  if (novaSenha !== confirmacao) {
    return { ok: false, erro: "A confirmação não confere com a nova senha." };
  }
  if (novaSenha === senhaAtual) {
    return { ok: false, erro: "A nova senha deve ser diferente da atual." };
  }

  const registro = await queryOne<{ senha_hash: string }>(
    "SELECT senha_hash FROM usuarios WHERE id = ?",
    usuario.id,
  );
  if (!registro || !verificarSenha(senhaAtual, registro.senha_hash)) {
    return { ok: false, erro: "Senha atual incorreta." };
  }

  await run("UPDATE usuarios SET senha_hash = ? WHERE id = ?", gerarHashSenha(novaSenha), usuario.id);

  // Encerra as outras sessoes (a atual continua valendo).
  const store = await cookies();
  const tokenAtual = store.get(COOKIE_NAME)?.value;
  if (tokenAtual) {
    await run(
      "DELETE FROM sessoes WHERE usuario_id = ? AND token_hash != ?",
      usuario.id,
      hashToken(tokenAtual),
    );
  } else {
    await run("DELETE FROM sessoes WHERE usuario_id = ?", usuario.id);
  }

  await registrarAuditoria(usuario, "alterou", "senha", usuario.id);

  return { ok: true, mensagem: "Senha alterada com sucesso." };
}
