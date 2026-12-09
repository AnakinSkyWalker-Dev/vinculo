/**
 * Configuracao centralizada do ambiente.
 *
 * Todas as variaveis de ambiente usadas pelo Vínculo ficam declaradas aqui,
 * para que a lista de chaves exigidas na implantacao (Vercel, Docker ou a
 * maquina da instituição) esteja em um único lugar e seja fácil de auditar.
 *
 * Ver `.env.example` para o modelo e `docs/DEPLOY.md` para o passo a passo.
 */

/** "production" | "development" | "test" */
export const NODE_ENV = process.env.NODE_ENV ?? "development";

export const IS_PRODUCTION = NODE_ENV === "production";

/**
 * Caminho do arquivo do banco SQLite.
 *
 * Padrao: `data/vinculo.db` dentro da raiz do projeto. Relative ao ambiente,
 * um caminho absoluto pode ser usado para apontar para um disco persistente
 * (por exemplo, o volume montado em uma VPS).
 */
export const DB_PATH = process.env.VINCULO_DB_PATH;

/**
 * Credenciais do usuario inicial, usadas SOMENTE quando o banco ainda nao
 * tem nenhum usuario (primeira execucao em uma implantacao nova).
 *
 * Sem essas variaveis o sistema sobe sem usuarios e ninguem consegue entrar —
 * o que e intencional: nao existe senha padrao em producao.
 */
export const ADMIN_INICIAL_EMAIL = process.env.VINCULO_ADMIN_EMAIL ?? "";
export const ADMIN_INICIAL_SENHA = process.env.VINCULO_ADMIN_SENHA ?? "";

/**
 * Exibe as credenciais de demonstracao na tela de login.
 *
 * Em producao ficam ocultas por padrao (a tela fica publica na internet);
 * em desenvolvimento aparecem para facilitar os testes.
 */
export const EXIBIR_CREDENCIAIS_DEMO =
  process.env.NEXT_PUBLIC_VINCULO_EXIBIR_DEMO === "true" ||
  (!IS_PRODUCTION && process.env.NEXT_PUBLIC_VINCULO_EXIBIR_DEMO !== "false");
