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
import { formatarMoeda } from "@/lib/utils";
import { DICA, EIXO, ListaPontos } from "@/components/comuns/graficos";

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

      <ListaPontos pontos={dados} />
    </div>
  );
}
