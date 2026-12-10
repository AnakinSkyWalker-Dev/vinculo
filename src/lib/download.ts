/**
 * Download de arquivos gerados pelo servidor.
 *
 * A copia de seguranca chega do servidor em base64 (a Server Action nao tem
 * como enviar um arquivo em disco). Esta funcao transforma o base64 em um
 * arquivo e dispara o download no navegador.
 */

/** Converte base64 em bytes. */
export function base64ParaBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binario = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binario.length));
  for (let i = 0; i < binario.length; i += 1) {
    bytes[i] = binario.charCodeAt(i);
  }
  return bytes;
}

/**
 * Baixa um arquivo no dispositivo da pessoa.
 *
 * O objeto temporario e liberado depois do clique: sem isso, o arquivo ficaria
 * na memoria do navegador ate a aba ser fechada.
 */
export function baixarArquivo(nome: string, tipo: string, base64: string): void {
  const url = URL.createObjectURL(new Blob([base64ParaBytes(base64)], { type: tipo }));
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
