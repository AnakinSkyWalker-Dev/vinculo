"use server";

import { revalidatePath } from "next/cache";
import { run, queryOne, now } from "@/lib/db/client";
import { registrarAuditoria, verificarPermissao } from "@/lib/auth";
import {
  schemaAtendido,
  schemaAtendimento,
  schemaDocumento,
  schemaResponsavel,
  erroDeValidacao,
  type ResultadoAcao,
} from "@/lib/validacao";
import { gerarCodigo } from "@/lib/utils";

function dados(formData: FormData): Record<string, unknown> {
  const saida: Record<string, unknown> = {};
  for (const [chave, valor] of formData.entries()) {
    if (chave.startsWith("_")) continue;
    saida[chave] = valor;
  }
  return saida;
}

/* -------------------------------------------------------------------------- */
/* Responsaveis                                                                */
/* -------------------------------------------------------------------------- */

export async function salvarResponsavel(
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("atendidos:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const validado = schemaResponsavel.safeParse(dados(formData));
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;
  const resultado = run(
    `INSERT INTO responsaveis (nome, cpf, telefone, email, vinculo, endereco, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    d.nome,
    d.cpf || null,
    d.telefone,
    d.email || null,
    d.vinculo,
    d.endereco || null,
    now(),
  );

  registrarAuditoria(usuario, "criou", "responsavel", resultado.lastInsertRowid, d.nome);
  revalidatePath("/atendidos");
  return { ok: true, mensagem: `Responsável ${d.nome} cadastrado.` };
}

export async function atualizarResponsavel(
  id: number,
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("atendidos:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const validado = schemaResponsavel.safeParse(dados(formData));
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;
  run(
    `UPDATE responsaveis SET nome = ?, cpf = ?, telefone = ?, email = ?, vinculo = ?, endereco = ?
     WHERE id = ?`,
    d.nome,
    d.cpf || null,
    d.telefone,
    d.email || null,
    d.vinculo,
    d.endereco || null,
    id,
  );

  registrarAuditoria(usuario, "atualizou", "responsavel", id, d.nome);
  revalidatePath("/atendidos");
  return { ok: true, mensagem: "Responsável atualizado." };
}

/* -------------------------------------------------------------------------- */
/* Atendidos                                                                   */
/* -------------------------------------------------------------------------- */

export async function salvarAtendido(
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("atendidos:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const validado = schemaAtendido.safeParse(dados(formData));
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;
  const proximo =
    (queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM atendidos")?.total ?? 0) + 1;
  const codigo = gerarCodigo("ATD", proximo);

  const resultado = run(
    `INSERT INTO atendidos
      (codigo, nome, data_nascimento, sexo, condicao, cid, endereco, bairro, municipio, uf,
       telefone, email, responsavel_id, situacao, observacoes, consentimento_imagem,
       consentimento_lgpd, criado_em, atualizado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Manoel Ribas', 'PR', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    codigo,
    d.nome,
    d.data_nascimento || null,
    d.sexo,
    d.condicao,
    d.cid || null,
    d.endereco || null,
    d.bairro || null,
    d.telefone || null,
    d.email || null,
    d.responsavel_id || null,
    d.situacao,
    d.observacoes || null,
    d.consentimento_imagem ? 1 : 0,
    d.consentimento_lgpd ? 1 : 0,
    now(),
    now(),
  );

  registrarAuditoria(usuario, "criou", "atendido", resultado.lastInsertRowid, `${codigo} - ${d.nome}`);
  revalidatePath("/atendidos");
  return { ok: true, mensagem: `${d.nome} cadastrado com o codigo ${codigo}.` };
}

export async function atualizarAtendido(
  id: number,
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("atendidos:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const validado = schemaAtendido.safeParse(dados(formData));
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;
  run(
    `UPDATE atendidos SET nome = ?, data_nascimento = ?, sexo = ?, condicao = ?, cid = ?,
        endereco = ?, bairro = ?, telefone = ?, email = ?, responsavel_id = ?, situacao = ?,
        observacoes = ?, consentimento_imagem = ?, consentimento_lgpd = ?, atualizado_em = ?
     WHERE id = ?`,
    d.nome,
    d.data_nascimento || null,
    d.sexo,
    d.condicao,
    d.cid || null,
    d.endereco || null,
    d.bairro || null,
    d.telefone || null,
    d.email || null,
    d.responsavel_id || null,
    d.situacao,
    d.observacoes || null,
    d.consentimento_imagem ? 1 : 0,
    d.consentimento_lgpd ? 1 : 0,
    now(),
    id,
  );

  registrarAuditoria(usuario, "atualizou", "atendido", id, d.nome);
  revalidatePath("/atendidos");
  revalidatePath(`/atendidos/${id}`);
  return { ok: true, mensagem: "Cadastro atualizado." };
}

export async function alternarSituacaoAtendido(id: number, situacao: string): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("atendidos:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  if (!["ativo", "inativo", "egresso"].includes(situacao)) {
    return { ok: false, erro: "Situação inválida." };
  }
  run("UPDATE atendidos SET situacao = ?, atualizado_em = ? WHERE id = ?", situacao, now(), id);
  registrarAuditoria(usuario, "alterou situação", "atendido", id, situacao);
  revalidatePath("/atendidos");
  revalidatePath(`/atendidos/${id}`);
  return { ok: true, mensagem: "Situação atualizada." };
}

export async function excluirAtendido(id: number): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("atendidos:excluir");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const alvo = queryOne<{ nome: string }>("SELECT nome FROM atendidos WHERE id = ?", id);
  run("DELETE FROM atendidos WHERE id = ?", id);
  registrarAuditoria(usuario, "excluiu", "atendido", id, alvo?.nome ?? "");
  revalidatePath("/atendidos");
  return { ok: true, mensagem: "Cadastro removido." };
}

/* -------------------------------------------------------------------------- */
/* Atendimentos                                                                 */
/* -------------------------------------------------------------------------- */

export async function salvarAtendimento(
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("atendimentos:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const validado = schemaAtendimento.safeParse(dados(formData));
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;
  const resultado = run(
    `INSERT INTO atendimentos
      (atendido_id, usuario_id, tipo, data, hora_inicio, hora_fim, local, status, descricao, observacoes, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    d.atendido_id,
    usuario.id,
    d.tipo,
    d.data,
    d.hora_inicio || null,
    d.hora_fim || null,
    d.local || null,
    d.status,
    d.descricao || null,
    d.observacoes || null,
    now(),
  );

  registrarAuditoria(usuario, "criou", "atendimento", resultado.lastInsertRowid, `${d.tipo} em ${d.data}`);
  revalidatePath("/atendimentos");
  return { ok: true, mensagem: "Atendimento registrado." };
}

export async function atualizarStatusAtendimento(
  id: number,
  status: string,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("atendimentos:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const permitidos = ["agendado", "realizado", "cancelado", "faltou"];
  if (!permitidos.includes(status)) return { ok: false, erro: "Status inválido." };

  run("UPDATE atendimentos SET status = ? WHERE id = ?", status, id);
  registrarAuditoria(usuario, "alterou status", "atendimento", id, status);
  revalidatePath("/atendimentos");
  return { ok: true, mensagem: "Status atualizado." };
}

export async function excluirAtendimento(id: number): Promise<ResultadoAcao> {
  // O catalogo de RBAC nao possui "atendimentos:excluir"; usa-se "atendimentos:editar".
  const permissao = await verificarPermissao("atendimentos:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  run("DELETE FROM atendimentos WHERE id = ?", id);
  registrarAuditoria(usuario, "excluiu", "atendimento", id);
  revalidatePath("/atendimentos");
  return { ok: true, mensagem: "Registro removido." };
}

/* -------------------------------------------------------------------------- */
/* Documentos                                                                   */
/* -------------------------------------------------------------------------- */

export async function salvarDocumento(
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("documentos:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const validado = schemaDocumento.safeParse(dados(formData));
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;
  const resultado = run(
    `INSERT INTO documentos (entidade_tipo, entidade_id, titulo, tipo, descricao, arquivo_url, usuario_id, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    d.entidade_tipo,
    d.entidade_id || null,
    d.titulo,
    d.tipo || null,
    d.descricao || null,
    d.arquivo_url || null,
    usuario.id,
    now(),
  );

  registrarAuditoria(usuario, "criou", "documento", resultado.lastInsertRowid, d.titulo);
  revalidatePath("/documentos");
  return { ok: true, mensagem: "Documento registrado." };
}

export async function excluirDocumento(id: number): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("documentos:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  run("DELETE FROM documentos WHERE id = ?", id);
  registrarAuditoria(usuario, "excluiu", "documento", id);
  revalidatePath("/documentos");
  return { ok: true, mensagem: "Documento removido." };
}
