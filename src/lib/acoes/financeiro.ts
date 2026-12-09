"use server";

import { revalidatePath } from "next/cache";
import { run, queryOne, now } from "@/lib/db/client";
import { registrarAuditoria, verificarPermissao } from "@/lib/auth";
import {
  schemaDoacao,
  schemaDespesa,
  schemaItemEstoque,
  schemaMovimentoEstoque,
  erroDeValidacao,
  type ResultadoAcao,
} from "@/lib/validacao";

function dados(formData: FormData): Record<string, unknown> {
  const saida: Record<string, unknown> = {};
  for (const [chave, valor] of formData.entries()) {
    if (chave.startsWith("_")) continue;
    saida[chave] = valor;
  }
  return saida;
}

/* -------------------------------------------------------------------------- */
/* Doações                                                                     */
/* -------------------------------------------------------------------------- */

export async function salvarDoacao(
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("doacoes:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const validado = schemaDoacao.safeParse(dados(formData));
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;
  const resultado = await run(
    `INSERT INTO doacoes
      (tipo, doador_nome, doador_tipo, documento, contato, valor, descricao, data, forma, status, usuario_id, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    d.tipo,
    d.doador_nome,
    d.doador_tipo,
    d.documento || null,
    d.contato || null,
    d.valor,
    d.descricao || null,
    d.data,
    d.forma || null,
    d.status,
    usuario.id,
    now(),
  );

  await registrarAuditoria(
    usuario,
    "criou",
    "doacao",
    resultado.lastInsertRowid,
    `${d.doador_nome} - R$ ${d.valor}`,
  );
  revalidatePath("/doacoes");
  revalidatePath("/painel");
  return { ok: true, mensagem: `Doação de ${d.doador_nome} registrada.` };
}

export async function atualizarStatusDoacao(
  id: number,
  status: string,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("doacoes:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  if (!["registrada", "confirmada", "anulada"].includes(status)) {
    return { ok: false, erro: "Status inválido." };
  }
  await run("UPDATE doacoes SET status = ? WHERE id = ?", status, id);
  await registrarAuditoria(usuario, "alterou status", "doacao", id, status);
  revalidatePath("/doacoes");
  revalidatePath("/painel");
  return { ok: true, mensagem: "Status atualizado." };
}

export async function excluirDoacao(id: number): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("doacoes:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const alvo = await queryOne<{ doador_nome: string }>(
    "SELECT doador_nome FROM doacoes WHERE id = ?",
    id,
  );
  await run("DELETE FROM doacoes WHERE id = ?", id);
  await registrarAuditoria(usuario, "excluiu", "doacao", id, alvo?.doador_nome ?? "");
  revalidatePath("/doacoes");
  revalidatePath("/painel");
  return { ok: true, mensagem: "Doação removida." };
}

/* -------------------------------------------------------------------------- */
/* Despesas                                                                     */
/* -------------------------------------------------------------------------- */

export async function salvarDespesa(
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("despesas:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const validado = schemaDespesa.safeParse(dados(formData));
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;
  const resultado = await run(
    `INSERT INTO despesas
      (descricao, categoria, valor, data, forma_pagamento, fornecedor, documento, status, responsavel_id, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    d.descricao,
    d.categoria,
    d.valor,
    d.data,
    d.forma_pagamento || null,
    d.fornecedor || null,
    d.documento || null,
    d.status,
    usuario.id,
    now(),
  );

  await registrarAuditoria(
    usuario,
    "criou",
    "despesa",
    resultado.lastInsertRowid,
    `${d.descricao} - R$ ${d.valor}`,
  );
  revalidatePath("/despesas");
  revalidatePath("/painel");
  return { ok: true, mensagem: "Despesa registrada." };
}

export async function atualizarStatusDespesa(
  id: number,
  status: string,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("despesas:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  if (!["registrada", "paga", "anulada"].includes(status)) {
    return { ok: false, erro: "Status inválido." };
  }
  await run("UPDATE despesas SET status = ? WHERE id = ?", status, id);
  await registrarAuditoria(usuario, "alterou status", "despesa", id, status);
  revalidatePath("/despesas");
  revalidatePath("/painel");
  return { ok: true, mensagem: "Status atualizado." };
}

export async function excluirDespesa(id: number): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("despesas:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  await run("DELETE FROM despesas WHERE id = ?", id);
  await registrarAuditoria(usuario, "excluiu", "despesa", id);
  revalidatePath("/despesas");
  revalidatePath("/painel");
  return { ok: true, mensagem: "Despesa removida." };
}

/* -------------------------------------------------------------------------- */
/* Estoque                                                                      */
/* -------------------------------------------------------------------------- */

export async function salvarItemEstoque(
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("estoque:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const validado = schemaItemEstoque.safeParse(dados(formData));
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;
  const resultado = await run(
    `INSERT INTO itens_estoque (nome, categoria, unidade, quantidade_minima, criado_em)
     VALUES (?, ?, ?, ?, ?)`,
    d.nome,
    d.categoria,
    d.unidade,
    d.quantidade_minima,
    now(),
  );

  await registrarAuditoria(usuario, "criou", "item_estoque", resultado.lastInsertRowid, d.nome);
  revalidatePath("/estoque");
  return { ok: true, mensagem: `Item ${d.nome} cadastrado.` };
}

export async function registrarMovimentoEstoque(
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("estoque:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const validado = schemaMovimentoEstoque.safeParse(dados(formData));
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;
  const resultado = await run(
    `INSERT INTO movimentos_estoque
      (item_id, tipo, quantidade, origem, doacao_id, despesa_id, usuario_id, data, observacao, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    d.item_id,
    d.tipo,
    d.quantidade,
    d.origem || null,
    d.doacao_id || null,
    d.despesa_id || null,
    usuario.id,
    d.data,
    d.observacao || null,
    now(),
  );

  await registrarAuditoria(
    usuario,
    d.tipo === "entrada" ? "registrou entrada" : "registrou saída",
    "movimento_estoque",
    resultado.lastInsertRowid,
    `${d.quantidade} em ${d.data}`,
  );
  revalidatePath("/estoque");
  return { ok: true, mensagem: "Movimento registrado." };
}

export async function excluirItemEstoque(id: number): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("estoque:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const alvo = await queryOne<{ nome: string }>("SELECT nome FROM itens_estoque WHERE id = ?", id);
  await run("DELETE FROM itens_estoque WHERE id = ?", id);
  await registrarAuditoria(usuario, "excluiu", "item_estoque", id, alvo?.nome ?? "");
  revalidatePath("/estoque");
  return { ok: true, mensagem: "Item removido do catálogo." };
}
