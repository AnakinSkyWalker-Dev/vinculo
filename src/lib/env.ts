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
 *
 * So e usado quando `DATABASE_URL` nao esta definida.
 */
export const DB_PATH = process.env.VINCULO_DB_PATH;

/**
 * Endereco do banco PostgreSQL (Neon).
 *
 * Quando esta definida, o sistema passa a usar o PostgreSQL hospedado: os
 * dados sobrevivem a novos deploys, ficam acessiveis de qualquer lugar e
 * passam a ter backup gerenciado.
 *
 * Quando esta ausente, o sistema usa o SQLite local (`data/vinculo.db`),
 * que e o modo da maquina da instituicao.
 *
 * Formato (o que o painel do Neon mostra em "Connection string"):
 * `postgresql://USUARIO:SENHA@host/DATABASE?sslmode=require`
 */
export const DATABASE_URL = process.env.DATABASE_URL?.trim() ?? "";

/**
 * Credenciais do usuario inicial, usadas SOMENTE quando o banco ainda nao
 * tem nenhum usuario (primeira execucao em uma implantacao nova).
 *
 * Sem essas variaveis o sistema sobe sem usuarios e ninguem consegue entrar —
 * o que e intencional: nao existe senha padrao em producao.
 *
 * `VINCULO_ADMIN_SENHA_HASH` e a forma recomendada: o ambiente guarda apenas
 * o hash da senha (formato `scrypt$<salt>$<hash>`), nunca a senha em texto
 * puro. Gere o hash com `pnpm gen:hash`.
 *
 * `VINCULO_ADMIN_SENHA` continua existindo como alternativa legada (senha em
 * texto puro). Se as duas estiverem definidas, o hash tem preferencia.
 */
export const ADMIN_INICIAL_EMAIL = process.env.VINCULO_ADMIN_EMAIL ?? "";
export const ADMIN_INICIAL_SENHA = process.env.VINCULO_ADMIN_SENHA ?? "";
export const ADMIN_INICIAL_SENHA_HASH = process.env.VINCULO_ADMIN_SENHA_HASH?.trim() ?? "";

/**
 * Segredo compartilhado entre as instancias do servidor.
 *
 * Assina a sessao sem estado (cookie com os dados da pessoa, assinado por
 * HMAC). Sem esse segredo, a sessao fica guardada no banco — o que funciona
 * em uma maquina unica, mas quebra em serverless com varias instancias: cada
 * uma tem seu proprio banco e a pessoa e devolvida para a tela de login.
 *
 * Use um valor aleatorio de 32 caracteres ou mais. Gere com:
 * `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
 */
export const SEGREDO_SESSAO = process.env.VINCULO_SESSION_SECRET?.trim() ?? "";

/**
 * Senha dos usuarios de demonstracao criados pelo script `pnpm db:seed`.
 *
 * Em desenvolvimento vale `vinculo@2026`; em producao precisa vir do
 * ambiente (`VINCULO_SENHA_SEED`).
 */
export const SENHA_SEED = process.env.VINCULO_SENHA_SEED?.trim() ?? "";

/**
 * Exibe as credenciais de demonstracao na tela de login.
 *
 * Em producao ficam ocultas por padrao (a tela fica publica na internet);
 * em desenvolvimento aparecem para facilitar os testes.
 */
export const EXIBIR_CREDENCIAIS_DEMO =
  process.env.NEXT_PUBLIC_VINCULO_EXIBIR_DEMO === "true" ||
  (!IS_PRODUCTION && process.env.NEXT_PUBLIC_VINCULO_EXIBIR_DEMO !== "false");
