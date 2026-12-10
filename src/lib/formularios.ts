/**
 * Ajustes aplicados ao FormData antes de enviar para as Server Actions.
 *
 * Os schemas usam `z.coerce.number()`: uma string vazia seria convertida para
 * 0 e reprovada pela validacao de inteiro positivo. Campos numericos
 * opcionais vazios sao removidos para que o schema use o valor padrao.
 */
export function prepararFormulario(formData: FormData): FormData {
  const dados = new FormData();
  for (const [chave, valor] of formData.entries()) {
    dados.append(chave, valor);
  }
  for (const chave of ["responsavel_id", "entidade_id"]) {
    const valor = dados.get(chave);
    if (valor === null || String(valor).trim() === "") dados.delete(chave);
  }
  return dados;
}

/** Le o primeiro valor de um parametro de busca (pode chegar como array). */
export function primeiroValor(valor: string | string[] | undefined): string {
  if (Array.isArray(valor)) return valor[0] ?? "";
  return valor ?? "";
}

/**
 * Converte o FormData em um objeto para o zod.
 *
 * As chaves comecadas por "_" sao internas do formulario e nao fazem parte do
 * schema — por isso ficam de fora.
 */
export function dadosDoFormulario(formData: FormData): Record<string, unknown> {
  const saida: Record<string, unknown> = {};
  for (const [chave, valor] of formData.entries()) {
    if (chave.startsWith("_")) continue;
    saida[chave] = valor;
  }
  return saida;
}
