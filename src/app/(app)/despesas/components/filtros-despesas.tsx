import Link from "next/link";
import { Filter, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { rotuloCategoriaDespesa, rotuloStatusDespesa } from "@/lib/validacao";

export interface ValoresFiltroDespesa {
  q: string;
  categoria: string;
  status: string;
  dataInicio: string;
  dataFim: string;
}

/**
 * Filtros de despesas: formulario GET que devolve os parametros para a mesma
 * rota. Não depende de JavaScript, portanto funciona em qualquer contexto.
 */
export function FiltrosDespesas({ valores }: { valores: ValoresFiltroDespesa }) {
  return (
    <form action="/despesas" method="get" className="card p-5">
      <div className="mb-4 flex items-center gap-2">
        <Filter className="size-4 text-brand-600" aria-hidden />
        <h2 className="text-sm font-bold text-fg">Filtros</h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <Field
          label="Descrição, fornecedor ou documento"
          htmlFor="filtro-q"
          className="xl:col-span-2"
        >
          <Input
            id="filtro-q"
            name="q"
            type="search"
            defaultValue={valores.q}
            placeholder="Ex.: material de limpeza, papelaria"
          />
        </Field>

        <Field label="Categoria" htmlFor="filtro-categoria">
          <Select id="filtro-categoria" name="categoria" defaultValue={valores.categoria}>
            <option value="todos">Todas</option>
            {Object.entries(rotuloCategoriaDespesa).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>
                {rotulo}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Status" htmlFor="filtro-status">
          <Select id="filtro-status" name="status" defaultValue={valores.status}>
            <option value="todos">Todos</option>
            {Object.entries(rotuloStatusDespesa).map(([valor, rotulo]) => (
              <option key={valor} value={valor}>
                {rotulo}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Data inicial" htmlFor="filtro-data-inicio">
          <Input
            id="filtro-data-inicio"
            name="dataInicio"
            type="date"
            defaultValue={valores.dataInicio}
          />
        </Field>

        <Field label="Data final" htmlFor="filtro-data-fim">
          <Input id="filtro-data-fim" name="dataFim" type="date" defaultValue={valores.dataFim} />
        </Field>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <Button type="submit" size="sm">
          <Filter aria-hidden />
          Filtrar
        </Button>
        <Button asChild variant="ghost" size="sm">
          <Link href="/despesas">
            <RotateCcw aria-hidden />
            Limpar filtros
          </Link>
        </Button>
      </div>
    </form>
  );
}
