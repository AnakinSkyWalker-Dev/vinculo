"use client";

import * as React from "react";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/input";
import { atualizarStatusAtendimento } from "@/lib/acoes/pessoas";
import { SEQUENCIAS } from "@/lib/validacao";
import { rotuloStatusAtendimentoExibido } from "../../atendidos/components/rotulos";

/** Altera o status do atendimento diretamente na listagem. */
export function StatusAtendimento({
  id,
  status,
  nomeAtendido,
}: {
  id: number;
  status: string;
  nomeAtendido: string;
}) {
  const router = useRouter();
  const [erro, setErro] = React.useState("");
  const [pendente, iniciar] = useTransition();

  function alterar(novoStatus: string) {
    iniciar(async () => {
      const resultado = await atualizarStatusAtendimento(id, novoStatus);
      if (resultado.ok) {
        setErro("");
        router.refresh();
      } else {
        setErro(resultado.erro);
      }
    });
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Select
        aria-label={`Alterar o status do atendimento de ${nomeAtendido}`}
        value={status}
        disabled={pendente}
        onChange={(evento) => alterar(evento.target.value)}
        className="h-9 w-40 text-xs"
      >
        {SEQUENCIAS.statusAtendimento.map((valor) => (
          <option key={valor} value={valor}>
            {rotuloStatusAtendimentoExibido(valor)}
          </option>
        ))}
      </Select>
      {erro && (
        <span role="alert" className="text-xs font-semibold text-danger">
          {erro}
        </span>
      )}
    </span>
  );
}
