import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Formata valores em Real brasileiro. */
export function formatarMoeda(valor: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor ?? 0);
}

/** Formata numeros decimais de forma compacta (ex.: 1.234,5). */
export function formatarNumero(valor: number, casas = 0): string {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  }).format(valor ?? 0);
}

/** Formata uma data ISO (YYYY-MM-DD) no padrao brasileiro. */
export function formatarData(iso: string | null | undefined): string {
  if (!iso) return "—";
  const [ano, mes, dia] = iso.split("-");
  if (!ano || !mes || !dia) return iso;
  return `${dia}/${mes}/${ano}`;
}

/** Formata data e hora no padrao brasileiro. */
export function formatarDataHora(iso: string | null | undefined): string {
  if (!iso) return "—";
  const data = new Date(iso.includes("T") ? iso : `${iso}T00:00:00`);
  if (Number.isNaN(data.getTime())) return iso;
  return data.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Converte o nome completo para as iniciais usadas nos avatares.
 *
 * Ignora palavras que nao comecam por letra — o usuario administrativo inicial
 * se chama "Direção (inicial)" e as iniciais precisam ser "DI", nao "D(".
 */
export function iniciais(nome: string): string {
  const partes = nome
    .trim()
    .split(/\s+/)
    .filter((parte) => /^[A-Za-zÀ-ÿ]/.test(parte));
  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

/** Remove acentos e normaliza para busca tolerante. */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Gera um codigo sequencial do tipo ATD-0001. */
export function gerarCodigo(prefixo: string, sequencia: number, tamanho = 4): string {
  return `${prefixo}-${String(sequencia).padStart(tamanho, "0")}`;
}

/** Monta o link do WhatsApp com mensagem pre-preenchida. */
export function linkWhatsApp(telefone: string, mensagem: string): string {
  const digitos = telefone.replace(/\D/g, "");
  const comPrefixo = digitos.startsWith("55") ? digitos : `55${digitos}`;
  return `https://wa.me/${comPrefixo}?text=${encodeURIComponent(mensagem)}`;
}

/** Substitui placeholders {{nome}} no corpo de um modelo de comunicacao. */
export function aplicarVariaveis(modelo: string, valores: Record<string, string>): string {
  return modelo.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, chave: string) => valores[chave] ?? `{{${chave}}}`);
}

/** Calcula a idade em anos a partir da data de nascimento. */
export function calcularIdade(dataNascimento: string | null | undefined): number | null {
  if (!dataNascimento) return null;
  const [ano, mes, dia] = dataNascimento.split("-").map(Number);
  if (!ano || !mes || !dia) return null;
  const hoje = new Date();
  let idade = hoje.getFullYear() - ano;
  const mesAtual = hoje.getMonth() + 1;
  if (mesAtual < mes || (mesAtual === mes && hoje.getDate() < dia)) idade -= 1;
  return idade >= 0 && idade < 130 ? idade : null;
}

/** Nomes dos meses em portugues — unica lista do sistema. */
export const NOMES_MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

/** Nome do mes em minusculas (1 a 12). */
export function nomeDoMes(mes: number): string {
  return (NOMES_MESES[mes - 1] ?? "").toLowerCase();
}

/** Numero com dois digitos, como nas datas AAAA-MM-DD. */
export function pad2(valor: number): string {
  return String(valor).padStart(2, "0");
}
