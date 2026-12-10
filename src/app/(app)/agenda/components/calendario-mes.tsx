"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { rotuloTipoAtendimento, rotuloTipoEvento } from "@/lib/validacao";
import type { ItemAgenda } from "./tipos";

const DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

/** Cores dos chips por tipo de evento (nunca são o único indicador: há rótulo em texto). */
const ESTILO_CHIP: Record<string, string> = {
  atendimento:
    "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-800",
  reuniao:
    "bg-brand-50 text-brand-700 border-brand-200 dark:bg-brand-950/60 dark:text-brand-200 dark:border-brand-800",
  evento:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800",
  campanha: "bg-info-bg text-info border-info/20",
  capacitacao: "bg-success-bg text-success border-success/20",
  visita: "bg-surface-muted text-fg-muted border-line",
};

const COR_POR_TIPO: Record<string, string> = {
  atendimento: "bg-teal-500",
  reuniao: "bg-brand-500",
  evento: "bg-amber-500",
  campanha: "bg-info",
  capacitacao: "bg-success",
  visita: "bg-ink-400",
};

function estiloDoItem(item: ItemAgenda): string {
  if (item.origem === "atendimento") return ESTILO_CHIP.atendimento;
  return ESTILO_CHIP[item.tipo] ?? ESTILO_CHIP.evento;
}

function rotuloDoItem(item: ItemAgenda): string {
  if (item.origem === "atendimento") {
    return rotuloTipoAtendimento[item.tipo] ?? "Atendimento";
  }
  return rotuloTipoEvento[item.tipo] ?? item.tipo;
}

function pad(valor: number): string {
  return String(valor).padStart(2, "0");
}

function paraIso(data: Date): string {
  return `${data.getFullYear()}-${pad(data.getMonth() + 1)}-${pad(data.getDate())}`;
}

function deIso(iso: string): Date {
  const [ano, mes, dia] = iso.split("-").map(Number);
  return new Date(ano, (mes ?? 1) - 1, dia ?? 1);
}

function somarDias(iso: string, dias: number): string {
  const data = deIso(iso);
  data.setDate(data.getDate() + dias);
  return paraIso(data);
}

function diaDaSemana(iso: string): number {
  return deIso(iso).getDay();
}

function hojeIso(): string {
  return paraIso(new Date());
}

/** Grade de 6 semanas (42 dias) cobrindo o mês e as bordas dos meses vizinhos. */
function gradeDoMes(ano: number, mes: number): string[] {
  const primeiro = `${ano}-${pad(mes)}-01`;
  const inicio = somarDias(primeiro, -diaDaSemana(primeiro));
  return Array.from({ length: 42 }, (_, indice) => somarDias(inicio, indice));
}

export function CalendarioMes({
  ano,
  mes,
  itens,
}: {
  ano: number;
  mes: number;
  itens: ItemAgenda[];
}) {
  const chaveMes = `${ano}-${pad(mes)}`;
  const [foco, setFoco] = React.useState<string>(() =>
    hojeIso().startsWith(chaveMes) ? hojeIso() : `${chaveMes}-01`,
  );
  const celulas = React.useRef(new Map<string, HTMLButtonElement>());
  const moverFoco = React.useRef(false);

  const dias = React.useMemo(() => gradeDoMes(ano, mes), [ano, mes]);
  const semanas = React.useMemo(() => {
    const blocos: string[][] = [];
    for (let i = 0; i < dias.length; i += 7) blocos.push(dias.slice(i, i + 7));
    return blocos;
  }, [dias]);

  const porDia = React.useMemo(() => {
    const mapa = new Map<string, ItemAgenda[]>();
    for (const item of itens) {
      const lista = mapa.get(item.data);
      if (lista) lista.push(item);
      else mapa.set(item.data, [item]);
    }
    return mapa;
  }, [itens]);

  // Celular: a grade de 7 colunas nao cabe na tela. A versao mobile lista
  // os compromissos dia a dia, em uma coluna.
  const diasComCompromissos = React.useMemo(
    () =>
      dias
        .filter((data) => data.startsWith(chaveMes) && (porDia.get(data)?.length ?? 0) > 0)
        .map((data) => ({ data, itens: porDia.get(data) ?? [] })),
    [dias, porDia, chaveMes],
  );

  React.useEffect(() => {
    if (!moverFoco.current) return;
    moverFoco.current = false;
    celulas.current.get(foco)?.focus();
  }, [foco]);

  function aoPressionar(evento: React.KeyboardEvent<HTMLButtonElement>, data: string) {
    let destino: string | null = null;
    switch (evento.key) {
      case "ArrowLeft":
        destino = somarDias(data, -1);
        break;
      case "ArrowRight":
        destino = somarDias(data, 1);
        break;
      case "ArrowUp":
        destino = somarDias(data, -7);
        break;
      case "ArrowDown":
        destino = somarDias(data, 7);
        break;
      case "Home":
        destino = somarDias(data, -diaDaSemana(data));
        break;
      case "End":
        destino = somarDias(data, 6 - diaDaSemana(data));
        break;
      default:
        return;
    }
    evento.preventDefault();
    moverFoco.current = true;
    setFoco(destino);
  }

  const hoje = hojeIso();

  return (
    <div>
      {/* Celular: lista vertical por dia (a grade de 7 colunas nao cabe). */}
      <div className="space-y-3 sm:hidden">
        {diasComCompromissos.length === 0 ? (
          <p className="rounded-xl border border-line bg-surface-muted/60 px-4 py-6 text-center text-sm text-fg-muted">
            Nenhum compromisso neste mês.
          </p>
        ) : (
          diasComCompromissos.map(({ data, itens: doDia }) => (
            <section
              key={data}
              className="overflow-hidden rounded-xl border border-line bg-surface"
            >
              <header className="flex items-center justify-between gap-2 border-b border-line bg-surface-muted/60 px-3 py-2">
                <h3 className="text-sm font-bold text-fg">
                  {DIAS_SEMANA[diaDaSemana(data)]}, {Number(data.slice(-2))} de{" "}
                  {MESES[mes - 1]}
                </h3>
                {data === hoje && (
                  <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[11px] font-bold text-white">
                    Hoje
                  </span>
                )}
              </header>
              <ul className="divide-y divide-line">
                {doDia.map((item) => (
                  <li key={item.chave} className="flex items-start gap-2.5 px-3 py-2.5">
                    <span className="w-11 shrink-0 text-xs font-semibold tabular text-fg-muted">
                      {item.hora_inicio ?? ""}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-fg">{item.titulo}</span>
                      <span className="block text-xs text-fg-subtle">
                        {rotuloDoItem(item)}
                        {item.local ? ` — ${item.local}` : ""}
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        "mt-1 size-2.5 shrink-0 rounded-full",
                        COR_POR_TIPO[
                          item.origem === "atendimento" ? "atendimento" : item.tipo
                        ] ?? COR_POR_TIPO.evento,
                      )}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>

      {/* Telas maiores: grade mensal de 7 colunas. */}
      <div className="hidden overflow-x-auto sm:block">
        <div
          role="grid"
          aria-label="Calendário mensal"
          className="min-w-[42rem] sm:min-w-[38rem] lg:min-w-0"
        >
          <div className="grid grid-cols-7 border-b border-line" role="row">
            {DIAS_SEMANA.map((dia) => (
              <div
                key={dia}
                role="columnheader"
                aria-label={dia}
                className="px-2 py-2 text-center text-[11px] font-bold uppercase tracking-wide text-fg-subtle"
              >
                {dia}
              </div>
            ))}
          </div>

          {semanas.map((semana, indice) => (
            <div key={indice} role="row" className="grid grid-cols-7">
              {semana.map((data) => {
                const doMes = data.startsWith(chaveMes);
                const doDia = porDia.get(data) ?? [];
                const dia = Number(data.slice(-2));
                const selecionado = foco === data;

                return (
                  <div
                    key={data}
                    role="gridcell"
                    aria-selected={selecionado}
                    className={cn(
                      "min-h-[92px] border-b border-r border-line p-1.5 align-top",
                      !doMes && "bg-surface-muted/50",
                    )}
                  >
                    <button
                      type="button"
                      ref={(elemento) => {
                        if (elemento) celulas.current.set(data, elemento);
                        else celulas.current.delete(data);
                      }}
                      tabIndex={selecionado ? 0 : -1}
                      onKeyDown={(evento) => aoPressionar(evento, data)}
                      aria-current={data === hoje ? "date" : undefined}
                      aria-label={`${dia} de ${doMes ? "mês selecionado" : "mês adjacente"}: ${
                        doDia.length
                      } ${doDia.length === 1 ? "compromisso" : "compromissos"}`}
                      className={cn(
                        "flex w-full flex-col gap-1 rounded-lg p-1 text-left transition-colors",
                        "hover:bg-brand-50/70 focus-visible:bg-brand-50/70 dark:hover:bg-brand-950/40",
                      )}
                    >
                      <span
                        className={cn(
                          "inline-flex size-6 items-center justify-center rounded-full text-xs font-bold tabular",
                          data === hoje
                            ? "bg-brand-600 text-white"
                            : doMes
                              ? "text-fg"
                              : "text-fg-subtle",
                        )}
                      >
                        {dia}
                      </span>

                      {doDia.slice(0, 2).map((item) => (
                        <span
                          key={item.chave}
                          className={cn(
                            "block truncate rounded-md border px-1.5 py-0.5 text-[11px] font-semibold leading-tight",
                            estiloDoItem(item),
                          )}
                        >
                          <span className="sr-only">{rotuloDoItem(item)}: </span>
                          {item.titulo}
                        </span>
                      ))}

                      {doDia.length > 2 && (
                        <span className="px-1 text-[11px] font-semibold text-fg-muted">
                          +{doDia.length - 2} mais
                        </span>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <ul className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        {Object.entries(rotuloTipoEvento).map(([tipo, rotulo]) => (
          <li key={tipo} className="flex items-center gap-1.5 text-xs text-fg-muted">
            <span
              aria-hidden
              className={cn("size-2.5 rounded-full", COR_POR_TIPO[tipo] ?? COR_POR_TIPO.evento)}
            />
            {rotulo}
          </li>
        ))}
        <li className="flex items-center gap-1.5 text-xs text-fg-muted">
          <span aria-hidden className={cn("size-2.5 rounded-full", COR_POR_TIPO.atendimento)} />
          Atendimentos do módulo de registros
        </li>
      </ul>

      <p className="mt-3 hidden text-xs text-fg-subtle sm:block">
        Navegação por teclado: setas para mover o foco entre os dias, Home e End para o início e o
        fim da semana.
      </p>
    </div>
  );
}
