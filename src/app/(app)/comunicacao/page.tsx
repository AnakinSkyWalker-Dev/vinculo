import { Bell, MessageSquare, Users } from "lucide-react";
import { CabecalhoPagina } from "@/components/comuns/cabecalho-pagina";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  comunicacoesPorCanal,
  listarComunicacoes,
  listarDestinatariosPorComunicacao,
  listarTemplates,
  mediaAlcanceFamilias,
  totalAvisosEnviados,
} from "@/lib/consultas/comunicacao";
import { listarAtendidos, listarResponsaveis } from "@/lib/consultas/pessoas";
import { rotuloCanal } from "@/lib/validacao";
import { formatarNumero } from "@/lib/utils";
import { usuarioComPermissao, usuarioPode } from "@/lib/auth";
import { AcessoNegado } from "@/components/comuns/acesso-negado";
import type { Destinatario } from "@/lib/consultas/comunicacao";
import { CartaoKpi } from "@/components/comuns/cartao-kpi";
import { CartaoQrFamilia } from "./components/cartao-qr-familia";
import { ProvedorComunicacao } from "./components/contexto-comunicacao";
import { DialogoComunicacao } from "./components/dialogo-comunicacao";
import { SecaoModelos } from "./components/secao-modelos";
import { TabelaComunicacoes } from "./components/tabela-comunicacoes";

export const metadata = { title: "Comunicação" };

/**
 * As linhas do node:sqlite são retornadas com protótipo nulo e não podem ser
 * enviadas diretamente para Client Components: convertemos para objetos simples.
 */
function linhas<T extends object>(registros: T[]): T[] {
  return registros.map((registro) => ({ ...registro }));
}

export default async function PaginaComunicacao() {
  // Leitura das comunicacoes e aberta, mas os dados de contato das familias
  // (nome e telefone do responsavel) so sao carregados para quem pode
  // gerenciar o modulo.
  const usuario = await usuarioComPermissao("comunicacao:ver");
  if (!usuario) return <AcessoNegado />;

  const podeGerenciar = usuarioPode(usuario, "comunicacao:editar");

  const comunicacoes = linhas(await listarComunicacoes());
  const templates = podeGerenciar ? linhas(await listarTemplates()) : [];
  const responsaveis = podeGerenciar ? await listarResponsaveis() : [];
  const atendidos = podeGerenciar ? await listarAtendidos({ limit: 1000 }) : [];

  const porComunicacao: Record<string, Destinatario[]> = {};
  if (podeGerenciar) {
    const agrupados = await listarDestinatariosPorComunicacao(comunicacoes.map((c) => c.id));
    for (const [id, destinatarios] of agrupados) {
      porComunicacao[String(id)] = linhas(destinatarios);
    }
  }

  const vinculos: Record<string, string> = {};
  for (const atendido of atendidos) {
    if (!atendido.responsavel_id) continue;
    const chave = String(atendido.responsavel_id);
    if (atendido.situacao === "ativo" || !vinculos[chave]) {
      vinculos[chave] = atendido.nome;
    }
  }

  const opcoesResponsaveis = responsaveis.map((responsavel) => ({
    id: responsavel.id,
    nome: responsavel.nome,
    telefone: responsavel.telefone,
    vinculo: responsavel.vinculo,
  }));

  const avisosEnviados = await totalAvisosEnviados();
  const alcance = await mediaAlcanceFamilias();
  const porCanal = await comunicacoesPorCanal();
  const totalComunicacoes = porCanal.reduce((soma, item) => soma + item.total, 0);
  const detalheCanais =
    porCanal.length === 0
      ? "Nenhuma comunicação registrada"
      : porCanal
          .map((item) => `${rotuloCanal[item.canal] ?? item.canal}: ${item.total}`)
          .join(" · ");

  return (
    <ProvedorComunicacao>
      <CabecalhoPagina
        titulo="Comunicação"
        descricao="Avisos, lembretes, convites e cobranças para as famílias, com acompanhamento de entrega e QR Code para o WhatsApp."
        acoes={
          podeGerenciar ? (
            <DialogoComunicacao
              templates={templates}
              responsaveis={opcoesResponsaveis}
              vinculos={vinculos}
            />
          ) : undefined
        }
      />

      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <CartaoKpi
            rotulo="Avisos enviados"
            valor={avisosEnviados}
            detalhe="Comunicações efetivamente enviadas às famílias"
            icone={Bell}
            tom="teal"
            tamanho="lg"
          />
          <CartaoKpi
            rotulo="Média de alcance das famílias"
            valor={formatarNumero(alcance, 1)}
            detalhe="Responsáveis alcançados por comunicação enviada"
            icone={Users}
            tom="marca"
            tamanho="lg"
          />
          <CartaoKpi
            rotulo="Comunicações por canal"
            valor={totalComunicacoes}
            detalhe={detalheCanais}
            icone={MessageSquare}
            tom="ambar"
            tamanho="lg"
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <Card className="min-w-0">
            <CardHeader>
              <div>
                <CardTitle>Comunicações</CardTitle>
                <CardDescription>
                  Acompanhe o envio, a leitura e as respostas das famílias em cada comunicação.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <TabelaComunicacoes comunicacoes={comunicacoes} destinatarios={porComunicacao} />
            </CardContent>
          </Card>

          {podeGerenciar && <CartaoQrFamilia responsaveis={opcoesResponsaveis} />}
        </div>

        {podeGerenciar && <SecaoModelos templates={templates} />}
      </div>
    </ProvedorComunicacao>
  );
}
