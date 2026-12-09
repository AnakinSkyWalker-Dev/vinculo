"use client";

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
import { formatarMoeda } from "@/lib/utils";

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

/** Evolucao mensal de atendimentos (agendados x realizados). */
export function GraficoAtendimentos({ dados }: { dados: { mes: string; total: number; realizados: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={dados} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
        <XAxis dataKey="mes" tick={EIXO} axisLine={false} tickLine={false} />
        <YAxis tick={EIXO} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip {...DICA} />
        <Legend
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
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
  return (
    <ResponsiveContainer width="100%" height={260}>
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
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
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
  return (
    <ResponsiveContainer width="100%" height={Math.max(200, dados.length * 42)}>
      <BarChart data={dados} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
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
        <Bar dataKey="valor" fill={cor} radius={[0, 6, 6, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}
