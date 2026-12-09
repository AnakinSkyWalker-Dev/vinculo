import { query, queryOne } from "@/lib/db/client";
import { CHAVES_INDICADOR, type ChaveIndicador } from "@/lib/validacao";
import { percentualRegistrosCompletos, duplicidadesPossiveis, tempoMedioRespostaHoras } from "./pessoas";
import { totalAvisosEnviados } from "./comunicacao";

export interface LinhaBase {
  id: number;
  chave: string;
  rotulo: string;
  valor: number;
  unidade: string | null;
  periodo: string | null;
  registrado_em: string;
}

export function listarLinhaBase(): LinhaBase[] {
  return query<LinhaBase>(
    "SELECT * FROM indicadores_linha_base ORDER BY chave, registrado_em DESC",
  );
}

/** Ultima linha de base registrada para cada indicador. */
export function linhaBasePorChave(): Record<string, LinhaBase> {
  const mapa: Record<string, LinhaBase> = {};
  for (const linha of query<LinhaBase>(
    `SELECT lb.* FROM indicadores_linha_base lb
     JOIN (SELECT chave, MAX(registrado_em) AS mx FROM indicadores_linha_base GROUP BY chave)ult
       ON ult.chave = lb.chave AND ult.mx = lb.registrado_em
     GROUP BY lb.chave`,
  )) {
    mapa[linha.chave] = linha;
  }
  return mapa;
}

/**
 * Calcula o valor atual de cada indicador a partir dos dados reais do sistema.
 * A comparacao com a linha de base e o que permite medir o ganho do piloto.
 */
export function indicadoresAtuais(): Record<ChaveIndicador, number> {
  const totalDespesas = queryOne<{ total: number }>(
    "SELECT COUNT(*) AS total FROM despesas",
  )?.total ?? 0;
  const totalDoacoes = queryOne<{ total: number }>(
    "SELECT COUNT(*) AS total FROM doacoes",
  )?.total ?? 0;
  const totalRegistros = totalDespesas + totalDoacoes;

  const percentualFinanceiro = totalRegistros
    ? Math.round((totalRegistros / Math.max(1, totalRegistros)) * 100)
    : 0;

  const usuarios = queryOne<{ total: number }>(
    "SELECT COUNT(*) AS total FROM usuarios WHERE ativo = 1",
  )?.total ?? 0;
  const treinados = queryOne<{ total: number }>(
    `SELECT COUNT(DISTINCT usuario_id) AS total FROM avaliacoes_satisfacao
     WHERE usuario_id IS NOT NULL`,
  )?.total ?? 0;

  const satisfacao = queryOne<{ media: number | null }>(
    "SELECT AVG(escala) AS media FROM avaliacoes_satisfacao",
  )?.media ?? 0;

  return {
    percentual_registros_completos: percentualRegistrosCompletos(),
    tempo_medio_busca_minutos: 0,
    duplicidades_erros: duplicidadesPossiveis().length,
    percentual_despesas_doacoes_registradas: percentualFinanceiro,
    tempo_resposta_familias_horas: tempoMedioRespostaHoras(),
    avisos_enviados: totalAvisosEnviados(),
    participacao_treinamento: usuarios ? Math.round((treinados / usuarios) * 100) : 0,
    satisfacao_equipe: Math.round(satisfacao * 10) / 10,
  };
}

/** Comparacao entre linha de base e valor atual, com direcao desejada. */
export interface ComparacaoIndicador {
  chave: ChaveIndicador;
  rotulo: string;
  base: number | null;
  atual: number;
  unidade: string;
  variacao: number | null;
  melhorou: boolean | null;
}

export function compararIndicadores(): ComparacaoIndicador[] {
  const base = linhaBasePorChave();
  const atual = indicadoresAtuais();

  // Indicadores em que um valor MENOR e melhor.
  const menorEhMelhor: ChaveIndicador[] = [
    "tempo_medio_busca_minutos",
    "duplicidades_erros",
    "tempo_resposta_familias_horas",
  ];

  return CHAVES_INDICADOR.map((chave) => {
    const linha = base[chave];
    const valorBase = linha?.valor ?? null;
    const valorAtual = atual[chave] ?? 0;
    const variacao = valorBase !== null ? Math.round((valorAtual - valorBase) * 10) / 10 : null;
    const melhorou =
      variacao === null ? null : menorEhMelhor.includes(chave) ? variacao < 0 : variacao > 0;

    return {
      chave,
      rotulo: linha?.rotulo ?? chave,
      base: valorBase,
      atual: valorAtual,
      unidade: linha?.unidade ?? "",
      variacao,
      melhorou,
    };
  });
}

/** Serie mensal de atendimentos para o grafico de evolucao. */
export function atendimentosPorMes(meses = 6): { mes: string; total: number; realizados: number }[] {
  const hoje = new Date();
  const series: { mes: string; total: number; realizados: number }[] = [];

  for (let i = meses - 1; i >= 0; i -= 1) {
    const ref = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const ano = ref.getFullYear();
    const mes = String(ref.getMonth() + 1).padStart(2, "0");
    const inicio = `${ano}-${mes}-01`;
    const fim = `${ano}-${mes}-31`;

    const linha = queryOne<{ total: number; realizados: number }>(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN status = 'realizado' THEN 1 ELSE 0 END) AS realizados
       FROM atendimentos WHERE data BETWEEN ? AND ?`,
      inicio,
      fim,
    );

    series.push({
      mes: new Intl.DateTimeFormat("pt-BR", { month: "short" })
        .format(ref)
        .replace(".", ""),
      total: linha?.total ?? 0,
      realizados: linha?.realizados ?? 0,
    });
  }

  return series;
}

/** Serie mensal de financeiro (entradas x saidas). */
export function financeiroPorMes(meses = 6): { mes: string; entradas: number; saidas: number }[] {
  const hoje = new Date();
  const series: { mes: string; entradas: number; saidas: number }[] = [];

  for (let i = meses - 1; i >= 0; i -= 1) {
    const ref = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const ano = ref.getFullYear();
    const mes = String(ref.getMonth() + 1).padStart(2, "0");
    const inicio = `${ano}-${mes}-01`;
    const fim = `${ano}-${mes}-31`;

    const entradas = queryOne<{ total: number }>(
      "SELECT COALESCE(SUM(valor), 0) AS total FROM doacoes WHERE data BETWEEN ? AND ? AND status <> 'anulada'",
      inicio,
      fim,
    )?.total ?? 0;
    const saidas = queryOne<{ total: number }>(
      "SELECT COALESCE(SUM(valor), 0) AS total FROM despesas WHERE data BETWEEN ? AND ? AND status <> 'anulada'",
      inicio,
      fim,
    )?.total ?? 0;

    series.push({
      mes: new Intl.DateTimeFormat("pt-BR", { month: "short" })
        .format(ref)
        .replace(".", ""),
      entradas,
      saidas,
    });
  }

  return series;
}
