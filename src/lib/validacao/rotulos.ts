import type { ChaveIndicador } from "./sequencias";

/* -------------------------------------------------------------------------- */
/* Rotulos                                                                     */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* Módulo 1 — Registros administrativos                                        */
/* -------------------------------------------------------------------------- */

export const rotuloSexo: Record<string, string> = {
  feminino: "Feminino",
  masculino: "Masculino",
  outro: "Outro",
  nao_informado: "Não informado",
};

export const rotuloCondicao: Record<string, string> = {
  deficiencia_intelectual: "Deficiência intelectual",
  deficiencia_multiple: "Deficiência múltipla",
  autismo: "Autismo",
  paralisia_cerebral: "Paralisia cerebral",
  deficiencia_auditiva: "Deficiência auditiva",
  deficiencia_visual: "Deficiência visual",
  atraso_do_desenvolvimento: "Atraso do desenvolvimento",
  outra: "Outra condição",
};

export const rotuloVinculo: Record<string, string> = {
  mae: "Mãe",
  pai: "Pai",
  responsavel_legal: "Responsável legal",
  avo: "Avô/avó",
  tutor: "Tutor",
  outro: "Outro",
};

export const rotuloSituacao: Record<string, string> = {
  ativo: "Ativo",
  inativo: "Inativo",
  egresso: "Egresso",
};

export const rotuloTipoAtendimento: Record<string, string> = {
  pedagogico: "Atendimento pedagógico",
  fonoaudiologico: "Fonoaudiológico",
  psicopedagogico: "Psicopedagógico",
  fisioterapia: "Fisioterapia",
  terapia_ocupacional: "Terapia ocupacional",
  psicologico: "Psicológico",
  assistencia_social: "Assistência social",
  outro: "Outro",
};

export const rotuloStatusAtendimento: Record<string, string> = {
  agendado: "Agendado",
  realizado: "Realizado",
  cancelado: "Cancelado",
  faltou: "Faltou",
};

/* -------------------------------------------------------------------------- */
/* Módulo 2 — Doações, despesas e estoque                                       */
/* -------------------------------------------------------------------------- */

export const rotuloTipoDoacao: Record<string, string> = {
  financeira: "Financeira",
  material: "Material",
  servico: "Serviço",
};

export const rotuloDoadorTipo: Record<string, string> = {
  pessoa_fisica: "Pessoa física",
  pessoa_juridica: "Pessoa jurídica",
  anonimo: "Anônimo",
  campanha: "Campanha",
  governo: "Governo",
};

export const rotuloStatusDoacao: Record<string, string> = {
  registrada: "Registrada",
  confirmada: "Confirmada",
  anulada: "Anulada",
};

export const rotuloCategoriaDespesa: Record<string, string> = {
  material_consumivel: "Material de consumo",
  alimentacao: "Alimentação",
  manutencao: "Manutenção",
  transporte: "Transporte",
  equipamento: "Equipamento",
  evento: "Evento",
  capacitacao: "Capacitação",
  servicos: "Serviços",
  outros: "Outros",
};

export const rotuloStatusDespesa: Record<string, string> = {
  registrada: "Registrada",
  paga: "Paga",
  anulada: "Anulada",
};

export const rotuloFormaPagamento: Record<string, string> = {
  dinheiro: "Dinheiro",
  pix: "Pix",
  transferencia: "Transferência",
  cartao: "Cartão",
  cheque: "Cheque",
  outro: "Outro",
};

/* -------------------------------------------------------------------------- */
/* Módulo 3 — Agenda e comunicação                                              */
/* -------------------------------------------------------------------------- */

export const rotuloTipoEvento: Record<string, string> = {
  atendimento: "Atendimento",
  reuniao: "Reunião",
  evento: "Evento",
  campanha: "Campanha",
  capacitacao: "Capacitação",
  visita: "Visita",
};

export const rotuloTipoComunicacao: Record<string, string> = {
  aviso: "Aviso",
  lembrete: "Lembrete",
  convite: "Convite",
  cobranca: "Cobrança",
  pesquisa: "Pesquisa",
  relatorio: "Relatório",
};

export const rotuloCanal: Record<string, string> = {
  whatsapp: "WhatsApp",
  email: "E-mail",
  sms: "SMS",
  presencial: "Presencial",
};

export const rotuloStatusComunicacao: Record<string, string> = {
  rascunho: "Rascunho",
  agendado: "Agendado",
  enviado: "Enviado",
};

export const rotuloStatusDestinatario: Record<string, string> = {
  pendente: "Pendente",
  enviado: "Enviado",
  lido: "Lido",
  respondido: "Respondido",
  falhou: "Falhou",
};

/* -------------------------------------------------------------------------- */
/* Indicadores e configurações                                                  */
/* -------------------------------------------------------------------------- */

export const ROTULO_INDICADOR: Record<ChaveIndicador, string> = {
  percentual_registros_completos: "Registros completos",
  tempo_medio_busca_minutos: "Tempo médio para localizar uma informação",
  duplicidades_erros: "Duplicidades e erros",
  percentual_despesas_doacoes_registradas: "Despesas e doações registradas",
  tempo_resposta_familias_horas: "Tempo de resposta às famílias",
  avisos_enviados: "Avisos enviados",
  participacao_treinamento: "Participação no treinamento",
  satisfacao_equipe: "Satisfação da equipe",
};

export const UNIDADE_INDICADOR: Record<ChaveIndicador, string> = {
  percentual_registros_completos: "%",
  tempo_medio_busca_minutos: "min",
  duplicidades_erros: "registros",
  percentual_despesas_doacoes_registradas: "%",
  tempo_resposta_familias_horas: "h",
  avisos_enviados: "avisos",
  participacao_treinamento: "%",
  satisfacao_equipe: "1 a 5",
};
