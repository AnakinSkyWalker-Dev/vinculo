import { Badge, type VarianteBadge } from "@/components/ui/badge";
import { cn, iniciais } from "@/lib/utils";
import {
  ROTULO_ENTIDADE,
  rotuloCondicaoExibido,
  rotuloSituacaoExibido,
  rotuloStatusAtendimentoExibido,
  rotuloTipoAtendimentoExibido,
} from "./rotulos";

/** Situacao do atendido: ativo (sucesso), inativo (neutro), egresso (perigo). */
export function BadgeSituacao({ situacao }: { situacao: string }) {
  const variante: VarianteBadge =
    situacao === "ativo" ? "sucesso" : situacao === "egresso" ? "perigo" : "neutro";
  return <Badge variante={variante}>{rotuloSituacaoExibido(situacao)}</Badge>;
}

export function BadgeCondicao({ condicao }: { condicao: string }) {
  return <Badge variante="marca">{rotuloCondicaoExibido(condicao)}</Badge>;
}

export function BadgeTipoAtendimento({ tipo }: { tipo: string }) {
  return <Badge variante="info">{rotuloTipoAtendimentoExibido(tipo)}</Badge>;
}

/** Status do atendimento: realizado (sucesso), agendado (neutro), cancelado/faltou (perigo). */
export function BadgeStatusAtendimento({ status }: { status: string }) {
  const variante: VarianteBadge =
    status === "realizado" ? "sucesso" : status === "cancelado" || status === "faltou" ? "perigo" : "neutro";
  return <Badge variante={variante}>{rotuloStatusAtendimentoExibido(status)}</Badge>;
}

export function BadgeEntidade({ tipo }: { tipo: string }) {
  const variante: VarianteBadge =
    tipo === "atendido" ? "marca" : tipo === "doacao" ? "teal" : tipo === "despesa" ? "ambar" : "neutro";
  return <Badge variante={variante}>{ROTULO_ENTIDADE[tipo] ?? tipo}</Badge>;
}

const PALETA_AVATAR = [
  "bg-brand-600",
  "bg-teal-600",
  "bg-amber-600",
  "bg-ink-600",
  "bg-brand-800",
  "bg-teal-700",
];

/** Cor estavel derivada do nome — usada apenas como apoio visual. */
export function corAvatar(nome: string): string {
  let soma = 0;
  for (let i = 0; i < nome.length; i += 1) {
    soma = (soma + nome.charCodeAt(i) * (i + 1)) % 9973;
  }
  return PALETA_AVATAR[soma % PALETA_AVATAR.length];
}

/** Avatar com iniciais (texto, nunca cor isolada como unico indicador). */
export function AvatarPessoa({ nome, className }: { nome: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white",
        corAvatar(nome),
        className,
      )}
    >
      {iniciais(nome)}
    </span>
  );
}
