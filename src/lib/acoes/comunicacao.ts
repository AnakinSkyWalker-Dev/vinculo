"use server";

import { revalidatePath } from "next/cache";
import { run, queryOne, now, transaction } from "@/lib/db/client";
import { registrarAuditoria, verificarPermissao } from "@/lib/auth";
import {
  schemaComunicacao,
  schemaEvento,
  schemaTemplate,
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
/* Agenda                                                                       */
/* -------------------------------------------------------------------------- */

export async function salvarEvento(
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("agenda:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const validado = schemaEvento.safeParse(dados(formData));
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;
  const resultado = await run(
    `INSERT INTO eventos_agenda
      (titulo, descricao, tipo, data, hora_inicio, hora_fim, local, atendido_id, usuario_id, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    d.titulo,
    d.descricao || null,
    d.tipo,
    d.data,
    d.hora_inicio || null,
    d.hora_fim || null,
    d.local || null,
    d.atendido_id || null,
    usuario.id,
    now(),
  );

  await registrarAuditoria(usuario, "criou", "evento", resultado.lastInsertRowid, d.titulo);
  revalidatePath("/agenda");
  return { ok: true, mensagem: "Evento agendado." };
}

export async function excluirEvento(id: number): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("agenda:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  await run("DELETE FROM eventos_agenda WHERE id = ?", id);
  await registrarAuditoria(usuario, "excluiu", "evento", id);
  revalidatePath("/agenda");
  return { ok: true, mensagem: "Evento removido." };
}

/* -------------------------------------------------------------------------- */
/* Templates                                                                    */
/* -------------------------------------------------------------------------- */

export async function salvarTemplate(
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("comunicacao:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const validado = schemaTemplate.safeParse(dados(formData));
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;
  const resultado = await run(
    `INSERT INTO templates (titulo, canal, conteudo, categoria, criado_em) VALUES (?, ?, ?, ?, ?)`,
    d.titulo,
    d.canal,
    d.conteudo,
    d.categoria || null,
    now(),
  );

  await registrarAuditoria(usuario, "criou", "template", resultado.lastInsertRowid, d.titulo);
  revalidatePath("/comunicacao");
  return { ok: true, mensagem: "Modelo salvo." };
}

export async function excluirTemplate(id: number): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("comunicacao:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  await run("DELETE FROM templates WHERE id = ?", id);
  await registrarAuditoria(usuario, "excluiu", "template", id);
  revalidatePath("/comunicacao");
  return { ok: true, mensagem: "Modelo removido." };
}

/* -------------------------------------------------------------------------- */
/* Comunicações                                                                 */
/* -------------------------------------------------------------------------- */

export async function salvarComunicacao(
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("comunicacao:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;

  // Os destinatarios chegam como lista de ids em campos "destinatario_<id>".
  const ids: number[] = [];
  for (const [chave, valor] of formData.entries()) {
    if (chave.startsWith("destinatario_") && valor === "on") {
      const id = Number(chave.replace("destinatario_", ""));
      if (Number.isFinite(id)) ids.push(id);
    }
  }

  const base = dados(formData);
  delete base.responsavel_ids;

  const validado = schemaComunicacao.safeParse({ ...base, responsavel_ids: ids });
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;

  // A comunicacao e seus destinatarios formam uma unica operacao logica.
  //
  // O id da comunicacao e gerado pelo banco. No SQLite ele vem da propria
  // instrucao; no PostgreSQL, acessado pela API HTTP (que nao mantem
  // sessao), os comandos de uma transacao so rodam no fim, em um unico
  // lote. Por isso a comunicacao e criada primeiro e, se a inclusao dos
  // destinatarios falhar, ela e removida: o resultado final e o mesmo nos
  // dois bancos — ou a comunicacao nasce com todos os destinatarios, ou
  // nada e gravado.
  const novoId = (
    await run(
      `INSERT INTO comunicacoes (titulo, corpo, canal, tipo, status, data_envio, responsavel_id, criado_em)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      d.titulo,
      d.corpo,
      d.canal,
      d.tipo,
      d.status,
      d.data_envio || null,
      usuario.id,
      now(),
    )
  ).lastInsertRowid;

  try {
    await transaction(async () => {
      for (const responsavelId of d.responsavel_ids) {
        await run(
          `INSERT INTO comunicacoes_destinatarios (comunicacao_id, responsavel_id, status)
           VALUES (?, ?, 'pendente')`,
          novoId,
          responsavelId,
        );
      }
    });
  } catch (erro) {
    await run("DELETE FROM comunicacoes WHERE id = ?", novoId);
    throw erro;
  }

  await registrarAuditoria(
    usuario,
    "criou",
    "comunicacao",
    novoId,
    `${d.titulo} (${d.responsavel_ids.length} destinatários)`,
  );
  revalidatePath("/comunicacao");
  return { ok: true, mensagem: `Comunicação criada para ${d.responsavel_ids.length} responsáveis.` };
}

export async function atualizarStatusComunicacao(
  id: number,
  status: string,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("comunicacao:enviar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  if (!["rascunho", "agendado", "enviado"].includes(status)) {
    return { ok: false, erro: "Status inválido." };
  }

  const alvo = await queryOne<{ data_envio: string | null }>(
    "SELECT data_envio FROM comunicacoes WHERE id = ?",
    id,
  );

  // A comunicacao e os destinatarios mudam de status juntos: se um dos
  // UPDATE falhar, nenhum dos dois deve ficar aplicado pela metade.
  await transaction(async () => {
    await run(
      "UPDATE comunicacoes SET status = ?, data_envio = COALESCE(?, data_envio) WHERE id = ?",
      status,
      status === "enviado" ? (alvo?.data_envio ?? todayISO()) : null,
      id,
    );

    if (status === "enviado") {
      await run(
        `UPDATE comunicacoes_destinatarios
         SET status = 'enviado', enviado_em = ?
         WHERE comunicacao_id = ? AND status = 'pendente'`,
        now(),
        id,
      );
    }
  });

  await registrarAuditoria(usuario, "alterou status", "comunicacao", id, status);
  revalidatePath("/comunicacao");
  revalidatePath("/painel");
  return { ok: true, mensagem: "Comunicação atualizada." };
}

export async function excluirComunicacao(id: number): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("comunicacao:editar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  await run("DELETE FROM comunicacoes WHERE id = ?", id);
  await registrarAuditoria(usuario, "excluiu", "comunicacao", id);
  revalidatePath("/comunicacao");
  return { ok: true, mensagem: "Comunicação removida." };
}

function todayISO(): string {
  return new Date().toLocaleDateString("sv-SE");
}
