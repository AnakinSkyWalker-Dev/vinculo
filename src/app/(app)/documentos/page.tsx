import type { Metadata } from "next";
import Link from "next/link";
import { FileText, FolderLock, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CabecalhoPagina } from "@/components/comuns/cabecalho-pagina";
import { AcessoNegado } from "@/components/comuns/acesso-negado";
import { usuarioComPermissao } from "@/lib/auth";
import { CartaoResumo } from "@/components/comuns/cartao-resumo";
import { listarAtendidos, listarDocumentos } from "@/lib/consultas/pessoas";
import { formatarData } from "@/lib/utils";
import { BadgeEntidade } from "@/components/comuns/badges";
import { primeiroValor } from "@/lib/formularios";
import { DialogoDocumento } from "./components/dialogo-documento";
import { FiltrosDocumentos } from "./components/filtros-documentos";

export const metadata: Metadata = { title: "Documentos" };

export default async function PaginaDocumentos({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;

  // Documentos vinculados a pessoas atendidas: acesso restrito a equipe.
  const usuario = await usuarioComPermissao("documentos:ver");
  if (!usuario) return <AcessoNegado />;

  const q = primeiroValor(sp.q);
  const entidadeTipo = primeiroValor(sp.entidadeTipo) || "todos";

  const documentos = await listarDocumentos({ entidadeTipo, busca: q });
  const listaAtendidos = await listarAtendidos({ limit: 200 });

  const comArquivo = documentos.filter((documento) => documento.arquivo_url).length;
  const vinculados = documentos.filter(
    (documento) => documento.entidade_tipo === "atendido" && documento.entidade_id,
  ).length;

  const filtrando = Boolean(q) || entidadeTipo !== "todos";

  return (
    <>
      <CabecalhoPagina
        titulo="Documentos"
        descricao="Organiza a referência aos documentos da instituição: autorizações, laudos, termos e registros vinculados a atendimentos, doações e despesas."
        acoes={
          <DialogoDocumento
            atendidos={listaAtendidos.map((item) => ({
              id: item.id,
              nome: item.nome,
              codigo: item.codigo,
            }))}
          />
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CartaoResumo
          rotulo="Documentos registrados"
          valor={documentos.length}
          detalhe="Referências cadastradas no sistema"
          icone={FileText}
          tom="marca"
        />
        <CartaoResumo
          rotulo="Com arquivo vinculado"
          valor={comArquivo}
          detalhe="Referências com endereço no repositório oficial"
          icone={FolderLock}
          tom="teal"
        />
        <CartaoResumo
          rotulo="Vinculados a atendidos"
          valor={vinculados}
          detalhe="Documentos attachados à ficha de um atendido"
          icone={ShieldCheck}
          tom="neutro"
        />
        <CartaoResumo
          rotulo="Entidades atendidas"
          valor={new Set(documentos.map((documento) => documento.entidade_tipo)).size}
          detalhe="Tipos de registro com documentos"
          icone={FileText}
          tom="ambar"
        />
      </div>

      <Card className="mt-4 border-brand-200 bg-brand-50/40 dark:border-brand-800 dark:bg-brand-950/20">
        <CardContent className="flex items-start gap-3 p-4">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-200">
            <FolderLock className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-brand-900 dark:text-brand-100">
              O sistema organiza a referência; o arquivo fica no repositório oficial
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-brand-800/80 dark:text-brand-200/80">
              Os documentos são catalogados aqui apenas com título, tipo e o endereço do arquivo no
              repositório oficial da instituição (por exemplo, o Google Drive). Nenhum arquivo de
              dados pessoais é hospedado aqui, preservando a política de privacidade e o
              minimise de dados. O acesso ao arquivo depende da permissão do responsável pela
              guarda documental.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="mt-6">
        <FiltrosDocumentos valores={{ q, entidadeTipo }} />
      </div>

      <Card className="mt-4">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Título</TableHead>
                <TableHead scope="col">Tipo</TableHead>
                <TableHead scope="col">Entidade vinculada</TableHead>
                <TableHead scope="col">Tipo de entidade</TableHead>
                <TableHead scope="col">Registrado por</TableHead>
                <TableHead scope="col">Data</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {documentos.length === 0 ? (
                <TableEmpty
                  colSpan={6}
                  title={filtrando ? "Nenhum documento encontrado" : "Nenhum documento registrado"}
                  description={
                    filtrando
                      ? "Ajuste os filtros ou limpe a busca para ver todas as referências."
                      : "Registre a primeira referência de documento da instituição."
                  }
                  action={
                    <DialogoDocumento
                      atendidos={listaAtendidos.map((item) => ({
                        id: item.id,
                        nome: item.nome,
                        codigo: item.codigo,
                      }))}
                      rotuloBotao="Novo documento"
                    />
                  }
                />
              ) : (
                documentos.map((documento) => (
                  <TableRow key={documento.id}>
                    <TableCell className="font-semibold text-fg">
                      <span className="flex flex-col">
                        <span>{documento.titulo}</span>
                        {documento.arquivo_url && (
                          <a
                            href={documento.arquivo_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300"
                          >
                            <FileText className="size-3.5" aria-hidden />
                            Abrir arquivo
                          </a>
                        )}
                      </span>
                    </TableCell>
                    <TableCell>{documento.tipo || "Não informado"}</TableCell>
                    <TableCell>
                      {documento.entidade_tipo === "atendido" && documento.entidade_id ? (
                        <Link
                          href={`/atendidos/${documento.entidade_id}`}
                          className="font-semibold text-fg hover:text-brand-700 hover:underline dark:hover:text-brand-300"
                        >
                          {documento.entidade_nome ?? "Atendido"}
                        </Link>
                      ) : (
                        <span className="text-fg-subtle">Não vinculado</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <BadgeEntidade tipo={documento.entidade_tipo} />
                    </TableCell>
                    <TableCell>{documento.usuario_nome || "Não informado"}</TableCell>
                    <TableCell className="tabular">
                      {formatarData(documento.criado_em.slice(0, 10))}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <p className="mt-6 text-xs leading-relaxed text-fg-subtle">
        A organização dos documentos apoia o trabalho administrativo e a prestação de contas à
        comunidade. A guarda dos arquivos e o tratamento de dados pessoais seguem a política de
        privacidade da instituição e a legislação vigente (LGPD).
      </p>
    </>
  );
}
