import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  listarAtendimentos,
  listarAtendidos,
  listarDocumentos,
  listarResponsaveis,
  obterAtendido,
  obterResponsavel,
} from "@/lib/consultas/pessoas";
import { today } from "@/lib/db/client";
import { usuarioComPermissao } from "@/lib/auth";
import { AcessoNegado } from "@/components/comuns/acesso-negado";
import { AbasDetalhe } from "../components/abas-detalhe";
import { AlternarSituacao } from "../components/alternar-situacao";
import { AvatarPessoa, BadgeCondicao, BadgeSituacao } from "@/components/comuns/badges";
import { DialogoAtendido } from "../components/dialogo-atendido";

export const metadata: Metadata = { title: "Ficha do atendido" };

export default async function PaginaDetalheAtendido({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // A ficha completa (condicao, responsavel, historico) e dado sensivel de
  // pessoa atendida: a verificacao acontece antes de qualquer consulta.
  const usuario = await usuarioComPermissao("atendidos:ver");
  if (!usuario) return <AcessoNegado />;

  const identificador = Number(id);
  if (!Number.isFinite(identificador) || identificador <= 0) notFound();

  const atendido = await obterAtendido(identificador);
  if (!atendido) notFound();

  const atendimentos = await listarAtendimentos({ atendidoId: identificador });
  const responsavel = atendido.responsavel_id
    ? await obterResponsavel(atendido.responsavel_id)
    : undefined;
  const documentos = await listarDocumentos({ entidadeTipo: "atendido", entidadeId: identificador });
  const responsaveis = await listarResponsaveis();
  const listaAtendidos = await listarAtendidos({ limit: 200 });

  return (
    <>
      <div className="mb-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/atendidos">
            <ArrowLeft className="size-4" /> Voltar para atendidos
          </Link>
        </Button>
      </div>

      <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <AvatarPessoa nome={atendido.nome} className="size-14 text-base" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-balance text-2xl font-extrabold tracking-tight text-fg lg:text-[28px]">
                {atendido.nome}
              </h1>
              <Badge variante="marca">{atendido.codigo}</Badge>
              <BadgeSituacao situacao={atendido.situacao} />
              <BadgeCondicao condicao={atendido.condicao} />
            </div>
            <p className="mt-1.5 text-sm text-fg-muted">
              Ficha administrativa do atendido — dados de contato, histórico de atendimentos,
              responsável e documentos vinculados.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DialogoAtendido
            modo="editar"
            atendido={atendido}
            responsaveis={responsaveis.map((item) => ({ id: item.id, nome: item.nome }))}
          />
          <AlternarSituacao id={atendido.id} situacaoAtual={atendido.situacao} />
        </div>
      </header>

      <AbasDetalhe
        atendido={atendido}
        atendimentos={atendimentos}
        responsavel={responsavel}
        documentos={documentos}
        responsaveis={responsaveis.map((item) => ({ id: item.id, nome: item.nome }))}
        atendidos={listaAtendidos.map((item) => ({
          id: item.id,
          nome: item.nome,
          codigo: item.codigo,
        }))}
        dataPadrao={today()}
      />
    </>
  );
}
