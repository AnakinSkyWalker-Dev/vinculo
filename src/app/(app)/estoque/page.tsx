import type { Metadata } from "next";
import { AlertTriangle, Boxes, Package, ShieldAlert } from "lucide-react";
import { usuarioAtual } from "@/lib/auth";
import {
  itensEmAlerta,
  listarEstoque,
  listarMovimentos,
  totalItensEmEstoque,
} from "@/lib/consultas/financeiro";
import { papelPermite } from "@/lib/rbac";
import { formatarData, formatarNumero } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AcoesItemEstoque } from "./components/acoes-item-estoque";
import { CartaoKpi } from "./components/cartao-kpi";
import { DialogoItemEstoque } from "./components/dialogo-item-estoque";
import { DialogoMovimentoEstoque } from "./components/dialogo-movimento-estoque";

export const metadata: Metadata = { title: "Estoque" };

/** Data local no formato AAAA-MM-DD (evita deslocamento de fuso do UTC). */
function hojeLocal(): string {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

export default async function PaginaEstoque() {
  const usuario = await usuarioAtual();
  if (!usuario || !papelPermite(usuario.papel, "estoque:ver")) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Acesso não autorizado"
        description="Seu perfil não possui permissão para consultar o estoque da instituição."
      />
    );
  }

  const itens = listarEstoque();
  const alertas = itensEmAlerta();
  const totalEmEstoque = totalItensEmEstoque();
  const movimentos = listarMovimentos({ limite: 50 });

  const itensParaMovimento = itens.map((item) => ({
    id: item.id,
    nome: item.nome,
    unidade: item.unidade,
  }));

  return (
    <>
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-balance text-2xl font-extrabold tracking-tight text-fg lg:text-[28px]">
            Estoque
          </h1>
          <p className="mt-1.5 max-w-3xl text-pretty text-sm leading-relaxed text-fg-muted">
            Catálogo de materiais da instituição com saldo por item, alerta de estoque
            mínimo e rastreabilidade de entradas e saídas.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <DialogoMovimentoEstoque itens={itensParaMovimento} dataPadrao={hojeLocal()} />
          <DialogoItemEstoque />
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <CartaoKpi
          rotulo="Itens no catálogo"
          valor={formatarNumero(itens.length)}
          detalhe="Materiais cadastrados pela instituição"
          icone={Boxes}
          tom="marca"
        />
        <CartaoKpi
          rotulo="Itens em alerta"
          valor={formatarNumero(alertas.length)}
          detalhe="Saldo igual ou abaixo do mínimo definido"
          icone={AlertTriangle}
          tom={alertas.length > 0 ? "perigo" : "sucesso"}
        />
        <CartaoKpi
          rotulo="Total de itens em estoque"
          valor={formatarNumero(totalEmEstoque)}
          detalhe="Soma das entradas menos as saídas"
          icone={Package}
          tom="teal"
        />
      </div>

      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Saldo por item</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Unidade</TableHead>
                  <TableHead>Saldo atual</TableHead>
                  <TableHead>Mínimo</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {itens.length === 0 ? (
                  <TableEmpty
                    colSpan={7}
                    title="Nenhum item cadastrado"
                    description="Use o botão “Novo item” para incluir o primeiro material no catálogo de estoque."
                  />
                ) : (
                  itens.map((item) => {
                    const saldo = item.quantidade_atual ?? 0;
                    const emAlerta = saldo <= item.quantidade_minima;
                    return (
                      <TableRow key={item.id}>
                        <TableCell className="font-semibold text-fg">{item.nome}</TableCell>
                        <TableCell className="text-fg-muted">{item.categoria}</TableCell>
                        <TableCell className="text-fg-muted">{item.unidade}</TableCell>
                        <TableCell className="font-bold text-fg tabular">{formatarNumero(saldo)}</TableCell>
                        <TableCell className="text-fg-muted tabular">
                          {formatarNumero(item.quantidade_minima)}
                        </TableCell>
                        <TableCell>
                          <Badge variante={emAlerta ? "perigo" : "sucesso"}>
                            {emAlerta ? "Em alerta" : "OK"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <AcoesItemEstoque id={item.id} nome={item.nome} />
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Últimos movimentos</CardTitle>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Quantidade</TableHead>
                  <TableHead>Origem</TableHead>
                  <TableHead>Registrado por</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movimentos.length === 0 ? (
                  <TableEmpty
                    colSpan={6}
                    title="Nenhum movimento registrado"
                    description="Registre entradas e saídas para acompanhar a rastreabilidade dos materiais."
                  />
                ) : (
                  movimentos.map((movimento) => (
                    <TableRow key={movimento.id}>
                      <TableCell className="whitespace-nowrap text-fg-muted">
                        {formatarData(movimento.data)}
                      </TableCell>
                      <TableCell className="font-semibold text-fg">{movimento.item_nome}</TableCell>
                      <TableCell>
                        <Badge variante={movimento.tipo === "entrada" ? "sucesso" : "neutro"}>
                          {movimento.tipo === "entrada" ? "Entrada" : "Saída"}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-semibold text-fg tabular">
                        {formatarNumero(movimento.quantidade)} {movimento.item_unidade ?? "un"}
                      </TableCell>
                      <TableCell className="text-fg-muted">{movimento.origem ?? "—"}</TableCell>
                      <TableCell className="text-fg-muted">
                        {movimento.usuario_nome ?? "Sistema"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <p className="mt-6 flex items-start gap-2.5 rounded-xl border border-line bg-surface-muted/60 px-4 py-3.5 text-sm leading-relaxed text-fg-muted">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
        <span>
          O sistema controla a <strong className="font-semibold text-fg">quantidade</strong> e a{" "}
          <strong className="font-semibold text-fg">rastreabilidade</strong> dos materiais, mas a{" "}
          <strong className="font-semibold text-fg">contabilidade financeira oficial permanece a cargo
          da administração da instituição</strong> — limite de escopo definido no relatório PIESC.
        </span>
      </p>
    </>
  );
}
