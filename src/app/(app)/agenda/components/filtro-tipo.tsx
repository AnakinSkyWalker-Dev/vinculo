"use client";

import { useRouter } from "next/navigation";
import { Label, Select } from "@/components/ui/input";

export function FiltroTipo({
  tipo,
  mes,
  ano,
  tipos,
}: {
  tipo: string;
  mes: number;
  ano: number;
  tipos: { valor: string; rotulo: string }[];
}) {
  const router = useRouter();

  function aplicar(valor: string) {
    router.push(`/agenda?mes=${mes}&ano=${ano}&tipo=${encodeURIComponent(valor)}`);
  }

  return (
    <div className="flex items-center gap-2">
      <Label htmlFor="agenda-filtro-tipo" className="text-xs uppercase tracking-wide text-fg-subtle">
        Tipo
      </Label>
      <Select
        id="agenda-filtro-tipo"
        value={tipo}
        onChange={(evento) => aplicar(evento.target.value)}
        className="h-9 w-48 text-sm"
      >
        <option value="todos">Todos os tipos</option>
        {tipos.map((item) => (
          <option key={item.valor} value={item.valor}>
            {item.rotulo}
          </option>
        ))}
      </Select>
    </div>
  );
}
