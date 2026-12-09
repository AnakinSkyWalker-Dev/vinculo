/** Item unificado exibido na agenda: evento do módulo 3 ou atendimento do módulo 1. */
export interface ItemAgenda {
  /** Identificador único (eventos e atendimentos têm tabelas diferentes). */
  chave: string;
  id: number;
  data: string;
  titulo: string;
  tipo: string;
  origem: "evento" | "atendimento";
  hora_inicio: string | null;
  hora_fim: string | null;
  local: string | null;
  status: string | null;
  detalhe: string | null;
}
