/**
 * Limitador de tentativas em memoria do processo.
 *
 * Protege o login contra forca bruta (e contra enumeracao de usuarios por
 * tentativas ilimitadas). O estado vive na memoria do processo: em uma
 * implantacao com varias instancias (serverless) o limite vale por instancia,
 * nao globalmente. Para uma unica maquina — o cenario de producao do Vínculo —
 * ele e efetivo.
 */

interface Registro {
  /** Quantidade de falhas dentro da janela atual. */
  falhas: number;
  /** Momento (ms) da primeira falha da janela. */
  inicio: number;
  /** Momento (ms) ate o qual novas tentativas ficam bloqueadas. */
  bloqueadoAte: number;
}

/** Duracao da janela de contagem: 15 minutos. */
const JANELA_MS = 15 * 60 * 1000;

/** Quantidade maxima de falhas antes do bloqueio temporario. */
const LIMITE_FALHAS = 8;

/** Tempo de bloqueio apos estourar o limite: 15 minutos. */
const BLOQUEIO_MS = 15 * 60 * 1000;

const registros = new Map<string, Registro>();

/** Remove registros antigos para nao crescer indefinidamente. */
function limparAntigos(): void {
  const agora = Date.now();
  for (const [chave, registro] of registros) {
    if (registro.bloqueadoAte < agora && agora - registro.inicio > JANELA_MS) {
      registros.delete(chave);
    }
  }
}

/** Indica se a chave esta bloqueada no momento. */
export function estaBloqueado(chave: string): boolean {
  const registro = registros.get(chave);
  if (!registro) return false;
  if (registro.bloqueadoAte > Date.now()) return true;
  if (Date.now() - registro.inicio > JANELA_MS) {
    registros.delete(chave);
    return false;
  }
  return false;
}

/** Registra uma falha e devolve quantas ainda restam na janela. */
export function registrarFalha(chave: string): number {
  const agora = Date.now();
  const registro = registros.get(chave);

  if (!registro || agora - registro.inicio > JANELA_MS) {
    registros.set(chave, { falhas: 1, inicio: agora, bloqueadoAte: 0 });
    return LIMITE_FALHAS - 1;
  }

  registro.falhas += 1;
  if (registro.falhas >= LIMITE_FALHAS) {
    registro.bloqueadoAte = agora + BLOQUEIO_MS;
  }
  return Math.max(0, LIMITE_FALHAS - registro.falhas);
}

/** Limpa o contador depois de um login bem-sucedido. */
export function limparFalhas(chave: string): void {
  registros.delete(chave);
}

/** Minutos restantes de bloqueio (0 quando nao ha bloqueio). */
export function minutosDeBloqueio(chave: string): number {
  const registro = registros.get(chave);
  if (!registro || registro.bloqueadoAte <= Date.now()) return 0;
  return Math.ceil((registro.bloqueadoAte - Date.now()) / 60_000);
}

/** Remove estados expirados (use em tarefas de manutencao). */
export function limparRegistrosExpirados(): void {
  limparAntigos();
}
