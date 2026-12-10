import { redirect } from "next/navigation";
import {
  Users,
  ShieldCheck,
  Database,
  ScrollText,
  HardDriveDownload,
  Info,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableEmpty } from "@/components/ui/table";
import { CabecalhoPagina } from "@/components/comuns/cabecalho-pagina";
import { FormularioUsuario } from "./components/formulario-usuario";
import { BotaoBackup } from "./components/botao-backup";
import { AcoesUsuario } from "./components/acoes-usuario";
import { exigirUsuario } from "@/lib/auth";
import { ehPapel, PAPEL_DESCRICAO, PAPEL_ROTULO, permissoesDoPapel, type Papel } from "@/lib/rbac";
import { query, queryOne } from "@/lib/db/client";
import { formatarDataHora } from "@/lib/utils";

export const metadata = { title: "Configurações" };

export default async function PaginaConfiguracoes() {
  const usuario = await exigirUsuario();
  if (!ehPapel(usuario.papel, "direcao")) redirect("/painel");

  const usuarios = await query<{
    id: number;
    nome: string;
    email: string;
    papel: Papel;
    telefone: string | null;
    ativo: number;
    criado_em: string;
    ultimo_acesso: string | null;
  }>("SELECT id, nome, email, papel, telefone, ativo, criado_em, ultimo_acesso FROM usuarios ORDER BY nome");

  const auditoria = await query<{
    id: number;
    usuario_nome: string;
    acao: string;
    entidade: string;
    entidade_id: number | null;
    detalhes: string | null;
    criado_em: string;
  }>("SELECT * FROM auditoria ORDER BY criado_em DESC LIMIT 40");

  const backups = await query<{
    id: number;
    arquivo: string;
    tamanho: number | null;
    registrado_em: string;
  }>("SELECT * FROM backups ORDER BY registrado_em DESC LIMIT 10");

  const estatisticas = await queryOne<{
    atendidos: number;
    atendimentos: number;
    doacoes: number;
    despesas: number;
    comunicacoes: number;
    auditoria: number;
  }>(`SELECT
      (SELECT COUNT(*) FROM atendidos) AS atendidos,
      (SELECT COUNT(*) FROM atendimentos) AS atendimentos,
      (SELECT COUNT(*) FROM doacoes) AS doacoes,
      (SELECT COUNT(*) FROM despesas) AS despesas,
      (SELECT COUNT(*) FROM comunicacoes) AS comunicacoes,
      (SELECT COUNT(*) FROM auditoria) AS auditoria`);

  return (
    <>
      <CabecalhoPagina
        titulo="Configurações e administração"
        descricao="Gestão de usuários e acessos, cópia de segurança e trilha de auditoria do sistema."
        acoes={
          <>
            <BotaoBackup />
            <FormularioUsuario />
          </>
        }
      />

      {/* Matriz de permissões */}
      <Card className="mt-2">
        <CardHeader>
          <div>
            <CardTitle>Matriz de permissões por papel</CardTitle>
            <CardDescription>
              Controle de acesso por função: cada equipe enxerga apenas o necessário para executar
              seu trabalho.
            </CardDescription>
          </div>
          <Badge variante="marca">
            <ShieldCheck className="size-3.5" /> {usuario.papel.toUpperCase()}
          </Badge>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Papel</TableHead>
                <TableHead>Permissões</TableHead>
                <TableHead>Descrição</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(["direcao", "secretaria", "pedagogico", "saude", "familia", "doador"] as Papel[]).map(
                (papel) => (
                  <TableRow key={papel}>
                    <TableCell>
                      <span className="block font-semibold text-fg">{PAPEL_ROTULO[papel]}</span>
                      <span className="block text-xs text-fg-muted">
                        {permissoesDoPapel(papel).length} permissões
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {permissoesDoPapel(papel)
                          .slice(0, 6)
                          .map((p) => (
                            <code
                              key={p}
                              className="rounded-md bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-fg-muted"
                            >
                              {p}
                            </code>
                          ))}
                        {permissoesDoPapel(papel).length > 6 && (
                          <span className="text-xs font-semibold text-fg-subtle">
                            +{permissoesDoPapel(papel).length - 6}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-fg-muted">
                      {PAPEL_DESCRICAO[papel]}
                    </TableCell>
                  </TableRow>
                ),
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Usuários */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle>
              <span className="flex items-center gap-2">
                <Users className="size-4 text-brand-600" /> Usuários do sistema
              </span>
            </CardTitle>
            <CardDescription>{usuarios.length} conta(s) cadastrada(s)</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Papel</TableHead>
                <TableHead>Último acesso</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usuarios.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-semibold text-fg">{u.nome}</TableCell>
                  <TableCell className="text-fg-muted">{u.email}</TableCell>
                  <TableCell>
                    <Badge variante={u.papel === "direcao" ? "marca" : "neutro"}>
                      {PAPEL_ROTULO[u.papel]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-fg-muted">
                    {u.ultimo_acesso ? formatarDataHora(u.ultimo_acesso) : "nunca"}
                  </TableCell>
                  <TableCell>
                    <Badge variante={u.ativo ? "sucesso" : "neutro"}>
                      {u.ativo ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <AcoesUsuario usuario={u} proprio={u.id === usuario.id} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Volume de dados e backups */}
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card className="h-full">
          <CardHeader>
            <div>
              <CardTitle>
                <span className="flex items-center gap-2">
                  <Database className="size-4 text-brand-600" /> Volume de dados
                </span>
              </CardTitle>
              <CardDescription>Registros armazenados na base local</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { rotulo: "Atendidos", valor: estatisticas?.atendidos ?? 0 },
                { rotulo: "Atendimentos", valor: estatisticas?.atendimentos ?? 0 },
                { rotulo: "Doações", valor: estatisticas?.doacoes ?? 0 },
                { rotulo: "Despesas", valor: estatisticas?.despesas ?? 0 },
                { rotulo: "Comunicações", valor: estatisticas?.comunicacoes ?? 0 },
                { rotulo: "Ações auditadas", valor: estatisticas?.auditoria ?? 0 },
              ].map((item) => (
                <div
                  key={item.rotulo}
                  className="rounded-xl border border-line bg-surface-muted/60 px-3 py-2.5"
                >
                  <dt className="break-words text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">
                    {item.rotulo}
                  </dt>
                  <dd className="mt-0.5 text-xl font-extrabold tracking-tight text-fg tabular">
                    {item.valor}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-info/20 bg-info-bg px-3.5 py-3 text-xs leading-relaxed text-info">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              <p>
                O sistema roda em um único arquivo SQLite na pasta <code>data/</code>. Para levar o
                sistema para outro computador, basta copiar esse arquivo — sem servidor, sem licença e
                sem custo de hospedagem.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardHeader>
            <div>
              <CardTitle>
                <span className="flex items-center gap-2">
                  <HardDriveDownload className="size-4 text-brand-600" /> Cópias de segurança
                </span>
              </CardTitle>
              <CardDescription>
                Backups consistentes gerados com a API nativa de backup do SQLite
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {backups.length === 0 ? (
              <p className="px-5 py-8 text-sm text-fg-muted">
                Nenhum backup gerado ainda. Use o botão no topo da página.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {backups.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-4 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-sm font-semibold text-fg">{b.arquivo}</p>
                      <p className="text-xs text-fg-muted">
                        {formatarDataHora(b.registrado_em)} ·{" "}
                        {((b.tamanho ?? 0) / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Auditoria */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle>
              <span className="flex items-center gap-2">
                <ScrollText className="size-4 text-brand-600" /> Trilha de auditoria
              </span>
            </CardTitle>
            <CardDescription>
              Registro das ações realizadas no sistema, para rastreabilidade e prestação de contas
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quando</TableHead>
                <TableHead>Usuário</TableHead>
                <TableHead>Ação</TableHead>
                <TableHead>Entidade</TableHead>
                <TableHead>Detalhe</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {auditoria.length === 0 ? (
                <TableEmpty
                  colSpan={5}
                  title="Nenhuma ação registrada"
                  description="As ações realizadas no sistema aparecerão aqui."
                />
              ) : (
                auditoria.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="whitespace-nowrap text-fg-muted">
                      {formatarDataHora(a.criado_em)}
                    </TableCell>
                    <TableCell className="font-semibold text-fg">{a.usuario_nome}</TableCell>
                    <TableCell className="text-fg-muted">{a.acao}</TableCell>
                    <TableCell>
                      <Badge variante="neutro">{a.entidade}</Badge>
                    </TableCell>
                    <TableCell className="text-fg-muted">
                      {a.detalhes ?? "—"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
