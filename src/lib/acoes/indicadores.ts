"use server";

import { revalidatePath } from "next/cache";
import { run, now } from "@/lib/db/client";
import { registrarAuditoria, verificarPermissao } from "@/lib/auth";
import {
  schemaIndicador,
  schemaAvaliacao,
  erroDeValidacao,
  ROTULO_INDICADOR,
  UNIDADE_INDICADOR,
  type ResultadoAcao,
} from "@/lib/validacao";

/** Registra/atualiza a linha de base de um indicador. */
export async function salvarLinhaBase(
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("indicadores:gerenciar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const validado = schemaIndicador.safeParse({
    chave: formData.get("chave"),
    valor: formData.get("valor"),
    periodo: formData.get("periodo") ?? "",
  });
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;
  run(
    `INSERT INTO indicadores_linha_base (chave, rotulo, valor, unidade, periodo, registrado_em)
     VALUES (?, ?, ?, ?, ?, ?)`,
    d.chave,
    ROTULO_INDICADOR[d.chave],
    d.valor,
    UNIDADE_INDICADOR[d.chave],
    d.periodo || null,
    now(),
  );

  registrarAuditoria(usuario, "registrou", "indicador", null, `${d.chave} = ${d.valor}`);
  revalidatePath("/indicadores");
  return { ok: true, mensagem: "Linha de base registrada." };
}

export async function excluirLinhaBase(id: number): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("indicadores:gerenciar");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  run("DELETE FROM indicadores_linha_base WHERE id = ?", id);
  registrarAuditoria(usuario, "excluiu", "indicador", id);
  revalidatePath("/indicadores");
  return { ok: true, mensagem: "Medida removida." };
}

/** Registra a avaliacao de satisfacao da equipe (escala de 1 a 5). */
export async function registrarAvaliacao(
  _estado: unknown,
  formData: FormData,
): Promise<ResultadoAcao> {
  const permissao = await verificarPermissao("indicadores:ver");
  if (!permissao.ok) return permissao;
  const usuario = permissao.usuario;
  const validado = schemaAvaliacao.safeParse({
    escala: formData.get("escala"),
    comentario: formData.get("comentario") ?? "",
  });
  if (!validado.success) return erroDeValidacao(validado.error);

  const d = validado.data;
  run(
    `INSERT INTO avaliacoes_satisfacao (usuario_id, escala, comentario, criado_em)
     VALUES (?, ?, ?, ?)`,
    usuario.id,
    d.escala,
    d.comentario || null,
    now(),
  );

  registrarAuditoria(usuario, "avaliou", "satisfacao", null, `escala ${d.escala}`);
  revalidatePath("/indicadores");
  return { ok: true, mensagem: "Avaliação registrada. Obrigado pelo retorno!" };
}
