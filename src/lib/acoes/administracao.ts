"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, queryOne, now, transaction } from "@/lib/db/client";
import { registrarAuditoria, gerarHashSenha, verificarPermissao } from "@/lib/auth";
import { schemaUsuario, erroDeValidacao, type ResultadoAcao } from "@/lib/validacao";
import { PAPEIS, PAPEL_ROTULO, type Papel } from "@/lib/rbac";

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

  const existente = await queryOne<{ id: number }>("SELECT id FROM usuarios WHERE email = ?", email);
  if (existente) {
    return { ok: false, erro: "Já existe um usuário com este e-mail.", campos: { email: "E-mail já cadastrado" } };
  }

  const resultado = await run(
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

  await registrarAuditoria(atual, "criou", "usuario", resultado.lastInsertRowid, `${d.nome} (${d.papel})`);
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

  const alvo = await queryOne<{ nome: string; ativo: number }>(
    "SELECT nome, ativo FROM usuarios WHERE id = ?",
    id,
  );
  if (!alvo) return { ok: false, erro: "Usuário não encontrado." };

  const novo = alvo.ativo ? 0 : 1;
  // Desativar o usuario e derrubar as sessoes precisa ser atomico: caso
  // contrario, uma conta desativada poderia continuar autenticada.
  await transaction(async () => {
    await run("UPDATE usuarios SET ativo = ? WHERE id = ?", novo, id);
    if (novo === 0) await run("DELETE FROM sessoes WHERE usuario_id = ?", id);
  });

  await registrarAuditoria(atual, novo ? "ativou" : "desativou", "usuario", id, alvo.nome);
  revalidatePath("/configuracoes");
  return { ok: true, mensagem: novo ? "Usuário ativado." : "Usuário desativado." };
}

/* -------------------------------------------------------------------------- */
/* Gestao de usuarios                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Schema de atualizacao de usuario.
 *
 * Fica neste arquivo porque e exclusivo da administracao de contas.
 */
const schemaAtualizacaoUsuario = z.object({
  nome: z.string().trim().min(2, "Informe ao menos 2 caracteres").max(200, "Valor muito longo"),
  email: z.string().trim().email("E-mail inválido"),
  papel: z.enum(PAPEIS),
  telefone: z
    .string()
    .trim()
    .regex(/^(\(?\d{2}\)?\s?)?9?\d{4}[-\s]?\d{4}$/, "Telefone inválido. Use (43) 99999-9999")
    .optional()
    .or(z.literal("")),
  ativo: z.boolean(),
});

/** Schema da definicao de uma nova senha. */
const schemaNovaSenha = z.object({
  senha: z.string().min(8, "A senha deve ter ao menos 8 caracteres").max(200, "Senha muito longa"),
});

/**
 * Atualiza os dados de um usuario: nome, e-mail, papel, telefone e situacao.
 *
 * A propria conta pode trocar e-mail e papel, mas nao pode ser desativada —
 * do contrario a direcao perderia o proprio acesso ao sistema.
 */
export async function atualizarUsuario(id: number, formData: FormData): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("usuarios:editar");
  if (!permissao.ok) return permissao;
  const atual = permissao.usuario;

  const validado = schemaAtualizacaoUsuario.safeParse({
    nome: formData.get("nome"),
    email: formData.get("email"),
    papel: formData.get("papel"),
    telefone: formData.get("telefone") ?? "",
    ativo: formData.get("ativo") === "true",
  });
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;
  const email = d.email.trim().toLowerCase();

  const alvo = await queryOne<{
    nome: string;
    email: string;
    papel: Papel;
    telefone: string | null;
    ativo: number;
  }>("SELECT nome, email, papel, telefone, ativo FROM usuarios WHERE id = ?", id);
  if (!alvo) return { ok: false, erro: "Usuário não encontrado." };

  // E-mail ja usado por outro usuario: a constraint UNIQUE do banco bloquearia
  // a gravacao, mas a recusa vem antes, com mensagem compreensivel.
  const conflito = await queryOne<{ id: number }>(
    "SELECT id FROM usuarios WHERE email = ? AND id <> ?",
    email,
    id,
  );
  if (conflito) {
    return {
      ok: false,
      erro: "Já existe um usuário com este e-mail.",
      campos: { email: "E-mail já cadastrado" },
    };
  }

  if (!d.ativo && id === atual.id) {
    return { ok: false, erro: "Você não pode desativar a própria conta." };
  }

  const telefone = d.telefone || null;
  const mudancas: string[] = [];
  if (alvo.nome !== d.nome) mudancas.push("renomeou");
  if (alvo.papel !== d.papel) {
    mudancas.push(
      `alterou o papel (${PAPEL_ROTULO[alvo.papel]} para ${PAPEL_ROTULO[d.papel]})`,
    );
  }
  if (alvo.email.toLowerCase() !== email) mudancas.push("alterou o e-mail");
  if ((alvo.telefone ?? "") !== (telefone ?? "")) mudancas.push("alterou o telefone");
  if (Boolean(alvo.ativo) !== d.ativo) mudancas.push(d.ativo ? "ativou" : "desativou");

  // Gravar a mudanca e derrubar as sessoes da conta desativada precisa ser
  // atomico: caso contrario, uma conta desativada continuaria autenticada.
  await transaction(async () => {
    await run(
      "UPDATE usuarios SET nome = ?, email = ?, papel = ?, telefone = ?, ativo = ? WHERE id = ?",
      d.nome,
      email,
      d.papel,
      telefone,
      d.ativo ? 1 : 0,
      id,
    );
    if (!d.ativo && alvo.ativo) await run("DELETE FROM sessoes WHERE usuario_id = ?", id);
  });

  const detalhe = mudancas.length > 0 ? mudancas.join(", ") : "sem alterações";
  await registrarAuditoria(atual, "atualizou", "usuario", id, `${alvo.nome} — ${detalhe}`);
  revalidatePath("/configuracoes");
  return { ok: true, mensagem: `Usuário ${d.nome} atualizado.` };
}

/**
 * Define uma nova senha para o usuario alvo e encerra as sessoes abertas.
 */
export async function resetarSenhaUsuario(id: number, formData: FormData): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("usuarios:editar");
  if (!permissao.ok) return permissao;
  const atual = permissao.usuario;

  const validado = schemaNovaSenha.safeParse({ senha: formData.get("senha") });
  if (!validado.success) return erroDeValidacao(validado.error);

  const alvo = await queryOne<{ nome: string }>("SELECT nome FROM usuarios WHERE id = ?", id);
  if (!alvo) return { ok: false, erro: "Usuário não encontrado." };

  // Trocar a senha e derrubar as sessoes antigas precisa ser atomico.
  await transaction(async () => {
    await run(
      "UPDATE usuarios SET senha_hash = ? WHERE id = ?",
      gerarHashSenha(validado.data.senha),
      id,
    );
    await run("DELETE FROM sessoes WHERE usuario_id = ?", id);
  });

  await registrarAuditoria(atual, "resetou senha", "usuario", id, alvo.nome);
  revalidatePath("/configuracoes");
  return { ok: true, mensagem: `Senha de ${alvo.nome} redefinida.` };
}

/** Requisita a geração de um backup do banco de dados. */
export async function gerarBackup(): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("backup:gerenciar");
  if (!permissao.ok) return permissao;
  const atual = permissao.usuario;
  const { criarBackup } = await import("@/lib/backup");
  const resultado = await criarBackup();
  if (!resultado.ok) {
    return { ok: false, erro: resultado.erro };
  }

  const { backup } = resultado;
  await registrarAuditoria(atual, "gerou backup", "backup", null, backup.arquivo);
  revalidatePath("/configuracoes");

  return {
    ok: true,
    mensagem: backup.caminho
      ? `Backup gerado: ${backup.arquivo}`
      : `Backup gerado: ${backup.arquivo}. O arquivo foi baixado para o seu dispositivo.`,
    download: { nome: backup.arquivo, tipo: backup.tipo, conteudo: backup.conteudo },
  };
}
