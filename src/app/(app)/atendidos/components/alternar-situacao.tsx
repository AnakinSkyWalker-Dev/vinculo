"use client";

import * as React from "react";
import { useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/input";
import { alternarSituacaoAtendido } from "@/lib/acoes/pessoas";
import { SEQUENCIAS } from "@/lib/validacao";
import { rotuloSituacaoExibido } from "@/components/comuns/rotulos";

/** Altera a situacao do atendido (ativo, inativo ou egresso). */
export function AlternarSituacao({
  id,
  situacaoAtual,
}: {
  id: number;
  situacaoAtual: string;
}) {
  const [situacao, setSituacao] = React.useState(situacaoAtual);
  const [erro, setErro] = React.useState("");
  const [pendente, iniciar] = useTransition();

  function aplicar() {
    iniciar(async () => {
      const resultado = await alternarSituacaoAtendido(id, situacao);
      setErro(resultado.ok ? "" : resultado.erro);
    });
  }

  return (
    <div className="flex flex-wrap items-end gap-2">
      <Field label="Situação" htmlFor={`situacao-${id}`} className="w-44">
        <Select
          id={`situacao-${id}`}
          value={situacao}
          onChange={(evento) => setSituacao(evento.target.value)}
        >
          {SEQUENCIAS.situacao.map((valor) => (
            <option key={valor} value={valor}>
              {rotuloSituacaoExibido(valor)}
            </option>
          ))}
        </Select>
      </Field>
      <Button
        type="button"
        variant="secondary"
        size="md"
        onClick={aplicar}
        loading={pendente}
        disabled={situacao === situacaoAtual}
      >
        <RefreshCw className="size-4" /> Alterar situação
      </Button>
      {erro && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {erro}
        </p>
      )}
    </div>
  );
}
