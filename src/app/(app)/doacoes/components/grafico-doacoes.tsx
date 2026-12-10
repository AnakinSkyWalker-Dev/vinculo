"use client";

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatarMoeda } from "@/lib/utils";
import { ListaPontos } from "@/components/comuns/graficos";

const CORES = [
  "var(--color-brand-600)",
  "var(--color-teal-600)",
  "var(--color-amber-500)",
];

export interface PontoDoacao {
  rotulo: string;
  valor: number;
  quantidade: number;
}

/** Distribuicao das doacoes por tipo (grafico de pizza + lista textual). */
export function GraficoDoacoes({ dados }: { dados: PontoDoacao[] }) {
  return (
    <div>
      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={dados}
              dataKey="valor"
              nameKey="rotulo"
              innerRadius={55}
              outerRadius={95}
              paddingAngle={2}
              stroke="var(--color-surface)"
              strokeWidth={2}
            >
              {dados.map((ponto, indice) => (
                <Cell key={ponto.rotulo} fill={CORES[indice % CORES.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(valor) => [formatarMoeda(Number(valor)), ""]} />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ListaPontos pontos={dados} />
    </div>
  );
}
