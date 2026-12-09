"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatarMoeda, formatarNumero } from "@/lib/utils";

const EIXO = {
  fontSize: 11,
  fill: "var(--color-fg-subtle)",
} as const;

const DICA = {
  contentStyle: {
    borderRadius: 12,
    border: "1px solid var(--color-line)",
    background: "var(--color-surface)",
    boxShadow: "var(--shadow-lg)",
    fontSize: 13,
  },
  labelStyle: { fontWeight: 700, marginBottom: 4 },
} as const;

export interface PontoCategoria {
  rotulo: string;
  valor: number;
  quantidade: number;
}

/** Despesas por categoria (barras horizontais + lista textual). */
export function GraficoDespesas({ dados }: { dados: PontoCategoria[] }) {
  return (
    <div>
      <div className="w-full" style={{ height: Math.max(220, dados.length * 44) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={dados}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" horizontal={false} />
            <XAxis type="number" tick={EIXO} axisLine={false} tickLine={false} />
            <YAxis
              type="category"
              dataKey="rotulo"
              tick={{ ...EIXO, width: 130 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip {...DICA} formatter={(valor) => [formatarMoeda(Number(valor)), ""]} />
            <Bar
              dataKey="valor"
              name="Despesas"
              fill="var(--color-brand-600)"
              radius={[0, 6, 6, 0]}
              maxBarSize={22}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <ul className="mt-4 space-y-2 border-t border-line pt-4">
        {dados.map((ponto) => (
          <li key={ponto.rotulo} className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-fg-muted">
              {ponto.rotulo}
              <span className="ml-1 text-xs text-fg-subtle">
                ({formatarNumero(ponto.quantidade)})
              </span>
            </span>
            <span className="shrink-0 font-semibold text-fg tabular">{formatarMoeda(ponto.valor)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
