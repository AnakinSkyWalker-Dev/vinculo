"use client";

import * as React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
} from "recharts";
import { formatarMoeda, formatarNumero } from "@/lib/utils";

/** Estilo dos eixos: tamanho e cor das legendas dos graficos. */
export const EIXO = {
  fontSize: 11,
  fill: "var(--color-fg-subtle)",
} as const;

/** Estilo da dica (tooltip) que aparece ao passar o cursor no grafico. */
export const DICA = {
  contentStyle: {
    borderRadius: 12,
    border: "1px solid var(--color-line)",
    background: "var(--color-surface)",
    boxShadow: "var(--shadow-lg)",
    fontSize: 13,
  },
  labelStyle: { fontWeight: 700, marginBottom: 4 },
} as const;

/**
 * Lista textual que acompanha os graficos.
 *
 * Traz os mesmos numeros do grafico em texto — rotulo, quantidade e valor —
 * para quem nao consegue ler o grafico e para o leitor de tela.
 */
export function ListaPontos({
  pontos,
}: {
  pontos: { rotulo: string; valor: number; quantidade: number }[];
}) {
  return (
    <ul className="mt-4 space-y-2 border-t border-line pt-4">
      {pontos.map((ponto) => (
        <li key={ponto.rotulo} className="flex items-center justify-between gap-3 text-sm">
          <span className="min-w-0 truncate text-fg-muted">
            {ponto.rotulo}
            <span className="ml-1 text-xs text-fg-subtle">({formatarNumero(ponto.quantidade)})</span>
          </span>
          <span className="shrink-0 font-semibold text-fg tabular">{formatarMoeda(ponto.valor)}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Detecta telas estreitas (celular em campo).
 *
 * O grafico precisa de menos espaco no eixo Y e uma legenda menor para
 * caber na largura util do aparelho.
 */
function useTelaEstreita(): boolean {
  const [estreito, setEstreito] = React.useState(false);

  React.useEffect(() => {
    const consulta = window.matchMedia("(max-width: 640px)");
    const atualizar = () => setEstreito(consulta.matches);
    atualizar();
    consulta.addEventListener("change", atualizar);
    return () => consulta.removeEventListener("change", atualizar);
  }, []);

  return estreito;
}

/** Evolucao mensal de atendimentos (agendados x realizados). */
export function GraficoAtendimentos({
  dados,
}: {
  dados: { mes: string; total: number; realizados: number }[];
}) {
  const estreito = useTelaEstreita();

  return (
    <ResponsiveContainer width="100%" height={estreito ? 210 : 260}>
      <BarChart data={dados} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
        <XAxis dataKey="mes" tick={EIXO} axisLine={false} tickLine={false} />
        <YAxis tick={EIXO} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip {...DICA} />
        <Legend
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: estreito ? 10 : 12, paddingTop: 8 }}
        />
        <Bar
          dataKey="total"
          name="Atendimentos"
          fill="var(--color-brand-200)"
          radius={[6, 6, 0, 0]}
          maxBarSize={34}
        />
        <Bar
          dataKey="realizados"
          name="Realizados"
          fill="var(--color-brand-600)"
          radius={[6, 6, 0, 0]}
          maxBarSize={34}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Entradas x saidas mensais (doacoes e despesas). */
export function GraficoFinanceiro({
  dados,
}: {
  dados: { mes: string; entradas: number; saidas: number }[];
}) {
  const estreito = useTelaEstreita();

  return (
    <ResponsiveContainer width="100%" height={estreito ? 210 : 260}>
      <LineChart data={dados} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
        <XAxis dataKey="mes" tick={EIXO} axisLine={false} tickLine={false} />
        <YAxis
          tick={EIXO}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v: number) =>
            v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
          }
        />
        <Tooltip
          {...DICA}
          formatter={(valor) => [formatarMoeda(Number(valor)), ""]}
        />
        <Legend
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: estreito ? 10 : 12, paddingTop: 8 }}
        />
        <Line
          type="monotone"
          dataKey="entradas"
          name="Doacoes"
          stroke="var(--color-teal-600)"
          strokeWidth={2.5}
          dot={{ r: 3, strokeWidth: 0, fill: "var(--color-teal-600)" }}
          activeDot={{ r: 5 }}
        />
        <Line
          type="monotone"
          dataKey="saidas"
          name="Despesas"
          stroke="var(--color-brand-600)"
          strokeWidth={2.5}
          dot={{ r: 3, strokeWidth: 0, fill: "var(--color-brand-600)" }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Barras horizontais por categoria. */
export function GraficoCategorias({
  dados,
  cor = "var(--color-brand-600)",
}: {
  dados: { rotulo: string; valor: number }[];
  cor?: string;
}) {
  const estreito = useTelaEstreita();
  // No celular o eixo Y ocupa menos espaco para sobrar area de plotagem.
  const larguraEixo = estreito ? 88 : 130;
  const altura = Math.max(estreito ? 170 : 200, dados.length * (estreito ? 32 : 42));

  return (
    <ResponsiveContainer width="100%" height={altura}>
      <BarChart data={dados} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" horizontal={false} />
        <XAxis type="number" tick={EIXO} axisLine={false} tickLine={false} />
        <YAxis
          type="category"
          dataKey="rotulo"
          tick={{ ...EIXO, width: larguraEixo }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(rotulo: string) =>
            estreito && rotulo.length > 12 ? `${rotulo.slice(0, 11)}...` : rotulo
          }
        />
        <Tooltip {...DICA} formatter={(valor) => [formatarMoeda(Number(valor)), ""]} />
        <Bar dataKey="valor" fill={cor} radius={[0, 6, 6, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}
