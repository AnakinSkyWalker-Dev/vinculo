/**
 * Traducao de SQL entre SQLite e PostgreSQL.
 *
 * O codigo de negocio escreve um unico SQL, valido nos dois bancos. As
 * diferencas de dialeto sao resolvidas aqui, em um lugar so:
 *
 * | SQLite                          | PostgreSQL                          |
 * | ------------------------------- | ----------------------------------- |
 * | `?` (marcador de parametro)     | `$1`, `$2`, ...                     |
 * | `LIKE` (sem distincao de caixa) | `ILIKE`                             |
 * | `julianday(x)` (dias desde ...) | `EXTRACT(EPOCH FROM (x::timestamptz))` |
 * | `datetime('now')`               | `now()::text`                       |
 * | `INSERT OR IGNORE`              | `INSERT ... ON CONFLICT DO NOTHING` |
 *
 * Alem disso, o SQLite ordena os nulos primeiro em ordem crescente; o
 * PostgreSQL os coloca por ultimo. Como a ordem da agenda e da listagem
 * depende disso, a traducao tambem explicita `NULLS FIRST`/`NULLS LAST`.
 */

/** Marcador usado para esconder literais durante a traducao. */
const MARCADOR = "\u0000";

/**
 * Separa o SQL em codigo e literais.
 *
 * Literais de texto (`'...'`), identificadores (`"..."`) e comentarios sao
 * escondidos para que a traducao nunca mexa neles: um `?` dentro de um
 * texto, por exemplo, precisa continuar sendo texto.
 */
function esconderLiterais(sql: string): { codigo: string; literais: string[] } {
  const literais: string[] = [];
  let codigo = "";
  let i = 0;

  while (i < sql.length) {
    const caractere = sql[i];
    const proximo = sql[i + 1];

    // Comentario de linha.
    if (caractere === "-" && proximo === "-") {
      const fim = sql.indexOf("\n", i);
      const trecho = fim === -1 ? sql.slice(i) : sql.slice(i, fim);
      literais.push(trecho);
      codigo += `${MARCADOR}L${literais.length - 1}${MARCADOR}`;
      i = fim === -1 ? sql.length : fim;
      continue;
    }

    // Comentario de bloco.
    if (caractere === "/" && proximo === "*") {
      const fim = sql.indexOf("*/", i + 2);
      const trecho = fim === -1 ? sql.slice(i) : sql.slice(i, fim + 2);
      literais.push(trecho);
      codigo += `${MARCADOR}L${literais.length - 1}${MARCADOR}`;
      i = fim === -1 ? sql.length : fim + 2;
      continue;
    }

    // Texto ('...') e identificador ("...").
    if (caractere === "'" || caractere === '"') {
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === caractere) {
          // Delimitador duplicado e escape.
          if (sql[j + 1] === caractere) {
            j += 2;
            continue;
          }
          break;
        }
        j += 1;
      }
      const trecho = sql.slice(i, Math.min(j + 1, sql.length));
      literais.push(trecho);
      codigo += `${MARCADOR}L${literais.length - 1}${MARCADOR}`;
      i = j + 1;
      continue;
    }

    codigo += caractere;
    i += 1;
  }

  return { codigo, literais };
}

/** Devolve o SQL original, recolocando os literais escondidos. */
function restaurarLiterais(codigo: string, literais: string[]): string {
  return codigo.replace(
    new RegExp(`${MARCADOR}L(\\d+)${MARCADOR}`, "g"),
    (_correspondencia, indice: string) => literais[Number(indice)] ?? "",
  );
}

/** Procura um par de parenteses que abre na posicao informada. */
function fechaParenteses(codigo: string, abertura: number): number {
  let nivel = 0;
  for (let i = abertura; i < codigo.length; i += 1) {
    if (codigo[i] === "(") nivel += 1;
    else if (codigo[i] === ")") {
      nivel -= 1;
      if (nivel === 0) return i;
    }
  }
  return -1;
}

/** Converte os marcadores `?` em `$1`, `$2`, ... (numeracao do PostgreSQL). */
function traduzirMarcadores(codigo: string): string {
  let contador = 0;
  let resultado = "";
  for (const caractere of codigo) {
    if (caractere === "?") {
      contador += 1;
      resultado += `$${contador}`;
    } else {
      resultado += caractere;
    }
  }
  return resultado;
}

/** Troca a palavra `LIKE` por `ILIKE` (comparacao sem distincao de caixa). */
function traduzirLike(codigo: string): string {
  return codigo.replace(/\bLIKE\b/gi, "ILIKE");
}

/** Troca `datetime('now')` por `now()`. */
function traduzirDatetime(sql: string): string {
  return sql.replace(/\bdatetime\s*\(\s*'now'\s*\)/gi, "now()");
}

/** Marca as chamadas de `julianday` para a expansao posterior. */
function marcarJulianday(codigo: string): string {
  return codigo.replace(/\bjulianday\s*\(/gi, "__JULIANDAY__(");
}

/**
 * Converte `julianday(x)` no equivalente do PostgreSQL.
 *
 * `julianday` devolve dias desde o inicio do calendario juliano; a
 * conversao usada aqui devolve a mesma unidade (dias), preservando as
 * operacoes aritmeticas escritas no SQL.
 */
function expandirJulianday(codigo: string): string {
  let resultado = "";
  let i = 0;

  while (i < codigo.length) {
    const posicao = codigo.indexOf("__JULIANDAY__(", i);
    if (posicao === -1) {
      resultado += codigo.slice(i);
      break;
    }

    const abertura = posicao + "__JULIANDAY__".length;
    const fechamento = fechaParenteses(codigo, abertura);
    if (fechamento === -1) {
      resultado += codigo.slice(i);
      break;
    }

    const argumento = codigo.slice(abertura + 1, fechamento);
    resultado += codigo.slice(i, posicao);
    resultado += `(EXTRACT(EPOCH FROM (${argumento.trim()}::timestamptz)) / 86400.0)`;
    i = fechamento + 1;
  }

  return resultado;
}

/**
 * Reescreve `INSERT OR IGNORE` como `INSERT ... ON CONFLICT DO NOTHING`.
 *
 * O `ON CONFLICT DO NOTHING` e aceito pelos dois bancos, mas fica escrito
 * aqui para que um `INSERT OR IGNORE` legado continue funcionando.
 */
function traduzirInsertOrIgnore(codigo: string): string {
  const padrao = /\bINSERT\s+OR\s+IGNORE\s+INTO\b/gi;
  let resultado = "";
  let resto = codigo;

  for (;;) {
    padrao.lastIndex = 0;
    const correspondencia = padrao.exec(resto);
    if (!correspondencia) {
      resultado += resto;
      break;
    }

    const inicio = correspondencia.index;
    resultado += resto.slice(0, inicio);
    resultado += "INSERT INTO";
    resto = resto.slice(inicio + correspondencia[0].length);

    // A clausula `ON CONFLICT DO NOTHING` vai no fim do comando: procuramos
    // o fecha-parenteses da lista de valores.
    const abreValores = resto.toUpperCase().indexOf("VALUES");
    const abreLista = abreValores === -1 ? -1 : resto.indexOf("(", abreValores);
    const fechaLista = abreLista === -1 ? -1 : fechaParenteses(resto, abreLista);
    if (fechaLista === -1) {
      resultado += resto;
      break;
    }

    resultado += resto.slice(0, fechaLista + 1);
    resultado += " ON CONFLICT DO NOTHING";
    resto = resto.slice(fechaLista + 1);
  }

  return resultado;
}

/**
 * Explicita a ordem dos nulos no `ORDER BY`.
 *
 * O SQLite trata nulos como o menor valor (ficam primeiro em ordem
 * crescente); o PostgreSQL faz o contrario. Sem esta correcao, eventos sem
 * hora marcada mudariam de lugar na agenda.
 */
function traduzirOrdenacaoNulos(codigo: string): string {
  const achados: { inicio: number; comprimento: number }[] = [];
  const padrao = /\bORDER\s+BY\b/gi;
  let correspondencia = padrao.exec(codigo);

  while (correspondencia) {
    achados.push({ inicio: correspondencia.index, comprimento: correspondencia[0].length });
    correspondencia = padrao.exec(codigo);
  }

  // Traduz ao contrario: assim as posicoes ja processadas continuam validas.
  for (let i = achados.length - 1; i >= 0; i -= 1) {
    const achado = achados[i];
    const inicioLista = achado.inicio + achado.comprimento;

    // Espaco entre "ORDER BY" e a primeiro termo.
    let cursor = inicioLista;
    while (cursor < codigo.length && /\s/.test(codigo[cursor])) cursor += 1;
    const prefixo = codigo.slice(inicioLista, cursor);

    const fimLista = fimDaOrdenacao(codigo, cursor);

    // Espaco entre o ultimo termo e o que vem depois (LIMIT, OFFSET, ...).
    let fimTermos = fimLista;
    while (fimTermos > cursor && /\s/.test(codigo[fimTermos - 1])) fimTermos -= 1;
    const sufixo = codigo.slice(fimTermos, fimLista);

    const termos = dividirVirgulas(codigo, cursor, fimTermos);
    if (termos.length === 0) continue;

    const traduzidos = termos.map((termo) => {
      const texto = termo.trim();
      if (!texto) return texto;
      if (/\bNULLS\b/i.test(texto)) return texto;
      const descendente = /\bDESC\b/i.test(texto);
      return `${texto} ${descendente ? "NULLS LAST" : "NULLS FIRST"}`;
    });

    codigo =
      codigo.slice(0, inicioLista) +
      prefixo +
      traduzidos.join(", ") +
      sufixo +
      codigo.slice(fimLista);
  }

  return codigo;
}

/** Profundidade de parenteses em uma posicao do codigo. */
function profundidade(codigo: string, posicao: number): number {
  let nivel = 0;
  for (let i = 0; i < posicao; i += 1) {
    if (codigo[i] === "(") nivel += 1;
    else if (codigo[i] === ")") nivel -= 1;
  }
  return nivel;
}

/** Onde termina a lista de `ORDER BY` (antes de `LIMIT`, `OFFSET` ou fim). */
function fimDaOrdenacao(codigo: string, inicio: number): number {
  const base = profundidade(codigo, inicio);
  let nivel = base;
  for (let i = inicio; i < codigo.length; i += 1) {
    const caractere = codigo[i];
    if (caractere === "(") nivel += 1;
    else if (caractere === ")") {
      if (nivel === base) return i;
      nivel -= 1;
    } else if (nivel === base) {
      const resto = codigo.slice(i).toUpperCase();
      if (/^(LIMIT|OFFSET|FOR)\b/.test(resto)) return i;
    }
  }
  return codigo.length;
}

/** Divide a lista de `ORDER BY` por virgulas do nivel em que ela esta. */
function dividirVirgulas(codigo: string, inicio: number, fim: number): string[] {
  const base = profundidade(codigo, inicio);
  const termos: string[] = [];
  let nivel = base;
  let inicioTermo = inicio;

  for (let i = inicio; i < fim; i += 1) {
    const caractere = codigo[i];
    if (caractere === "(") nivel += 1;
    else if (caractere === ")") nivel -= 1;
    else if (caractere === "," && nivel === base) {
      termos.push(codigo.slice(inicioTermo, i));
      inicioTermo = i + 1;
    }
  }

  termos.push(codigo.slice(inicioTermo, fim));
  return termos;
}

/**
 * Traduz um comando SQL para o dialeto do PostgreSQL.
 *
 * O comando recebido e o mesmo nos dois bancos; o que muda e apenas a
 * forma como ele e escrito.
 */
export function traduzirSql(sql: string): string {
  // `datetime('now')` contem um literal: e resolvido antes de mascarar.
  const { codigo, literais } = esconderLiterais(traduzirDatetime(sql));

  let traduzido = traduzirMarcadores(codigo);
  traduzido = traduzirLike(traduzido);
  traduzido = marcarJulianday(traduzido);
  traduzido = traduzirInsertOrIgnore(traduzido);
  traduzido = expandirJulianday(traduzido);
  traduzido = traduzirOrdenacaoNulos(traduzido);

  return restaurarLiterais(traduzido, literais);
}

/**
 * Devolve o comando pronto para o PostgreSQL, com `RETURNING id` quando for
 * um INSERT.
 *
 * O `RETURNING id` e o que substitui o `lastInsertRowid` do SQLite: o
 * proprio banco devolve o id gerado.
 */
export function traduzirComRetorno(sql: string): string {
  const comando = traduzirSql(sql);
  const inicio = comando.trimStart();
  if (!/^insert\b/i.test(inicio)) return comando;
  if (/\breturning\b/i.test(comando)) return comando;
  return `${comando} RETURNING id`;
}
