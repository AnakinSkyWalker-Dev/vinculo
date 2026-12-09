"use server";

import { revalidatePath } from "next/cache";
import { run, queryOne, now, transaction } from "@/lib/db/client";
import { registrarAuditoria, gerarHashSenha, verificarPermissao } from "@/lib/auth";
import { schemaUsuario, erroDeValidacao, type ResultadoAcao } from "@/lib/validacao";

export async function salvarUsuario(
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("usuarios:editar");
  if (!permissao.ok) return permissao;
  const atual = permissao.usuario;
  const validado = schemaUsuario.safeParse({
    nome: formData.get("nome"),
    email: formData.get("email"),
    papel: formData.get("papel"),
    telefone: formData.get("telefone") ?? "",
    senha: formData.get("senha"),
    ativo: formData.get("ativo") === "true",
  });
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;
  const email = d.email.trim().toLowerCase();

  const existente = queryOne<{ id: number }>("SELECT id FROM usuarios WHERE email = ?", email);
  if (existente) {
    return { ok: false, erro: "Já existe um usuário com este e-mail.", campos: { email: "E-mail já cadastrado" } };
  }

  const resultado = run(
    `INSERT INTO usuarios (nome, email, senha_hash, papel, telefone, ativo, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    d.nome,
    email,
    gerarHashSenha(d.senha),
    d.papel,
    d.telefone || null,
    d.ativo ? 1 : 0,
    now(),
  );

  registrarAuditoria(atual, "criou", "usuario", resultado.lastInsertRowid, `${d.nome} (${d.papel})`);
  revalidatePath("/configuracoes");
  return { ok: true, mensagem: `Usuário ${d.nome} criado.` };
}

export async function alternarStatusUsuario(id: number): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("usuarios:editar");
  if (!permissao.ok) return permissao;
  const atual = permissao.usuario;
  if (id === atual.id) {
    return { ok: false, erro: "Você não pode desativar a própria conta." };
  }

  const alvo = queryOne<{ nome: string; ativo: number }>(
    "SELECT nome, ativo FROM usuarios WHERE id = ?",
    id,
  );
  if (!alvo) return { ok: false, erro: "Usuário não encontrado." };

  const novo = alvo.ativo ? 0 : 1;
  // Desativar o usuario e derrubar as sessoes precisa ser atomico: caso
  // contrario, uma conta desativada poderia continuar autenticada.
  transaction(() => {
    run("UPDATE usuarios SET ativo = ? WHERE id = ?", novo, id);
    if (novo === 0) run("DELETE FROM sessoes WHERE usuario_id = ?", id);
  });

  registrarAuditoria(atual, novo ? "ativou" : "desativou", "usuario", id, alvo.nome);
  revalidatePath("/configuracoes");
  return { ok: true, mensagem: novo ? "Usuário ativado." : "Usuário desativado." };
}

/** Requisita a geração de um backup do banco de dados. */
export async function gerarBackup(): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("backup:gerenciar");
  if (!permissao.ok) return permissao;
  const atual = permissao.usuario;
  const { criarBackup } = await import("@/lib/backup");
  const resultado = criarBackup();
  if (!resultado.ok) {
    return { ok: false, erro: resultado.erro };
  }

  registrarAuditoria(atual, "gerou backup", "backup", null, resultado.arquivo);
  revalidatePath("/configuracoes");
  return { ok: true, mensagem: `Backup gerado: ${resultado.arquivo}` };
}
