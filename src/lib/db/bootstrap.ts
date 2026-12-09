import { queryOne, run, now } from "./client";
import { gerarHashSenha } from "@/lib/auth/senha";
import { ADMIN_INICIAL_EMAIL, ADMIN_INICIAL_SENHA } from "@/lib/env";
import { limparSessoesExpiradas } from "@/lib/auth";

/**
 * Bootstrap do banco: garante que exista pelo menos um usuario capaz de entrar.
 *
 * Em uma implantacao nova o banco nasem tem usuarios (os dados de demonstracao
 * ficam na maquina da instituicao, em `data/vinculo.db`). Sem um usuario
 * inicial ninguem consegue entrar, e a senha padrao de demonstracao nao pode
 * ser usada em producao.
 *
 * Por isso o usuario inicial e criado a partir de variaveis de ambiente
 * (`VINCULO_ADMIN_EMAIL` / `VINCULO_ADMIN_SENHA`). Sem elas o sistema sobe
 * normalmente, mas a tela de login avisa que nenhum acesso esta configurado.
 */

/** Quantidade de usuarios cadastrados (usado para detectar banco vazio). */
export function totalUsuarios(): number {
  const resultado = queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM usuarios");
  return Number(resultado?.total ?? 0);
}

/**
 * Manutencao periodica: remove sessoes expiradas do banco.
 *
 * Chamada a cada login — e uma operacao barata e mantem a tabela `sessoes`
 * enxuta sem depender de um agendador externo.
 */
export function manutencaoPeriodica(): void {
  try {
    const removidas = limparSessoesExpiradas();
    if (removidas > 0) {
      console.warn(`[vinculo] ${removidas} sessao(oes) expirada(s) removida(s).`);
    }
  } catch {
    // A manutencao nunca pode derrubar o login.
  }
}

/**
 * Cria o usuario inicial quando o banco ainda nao tem nenhum usuario.
 *
 * Idempotente e seguro para chamadas concorrentes: o `INSERT OR IGNORE`
 * impede duplicidade quando duas requisicoes chegam ao mesmo tempo.
 */
export function garantirUsuarioInicial(): { criado: boolean; email?: string } {
  if (totalUsuarios() > 0) return { criado: false };

  const email = ADMIN_INICIAL_EMAIL.trim().toLowerCase();
  const senha = ADMIN_INICIAL_SENHA;

  if (!email || !senha) {
    console.warn(
      "[vinculo] Banco sem usuarios e sem VINCULO_ADMIN_EMAIL/VINCULO_ADMIN_SENHA: " +
        "nenhum acesso pode ser feito ate que um usuario seja cadastrado.",
    );
    return { criado: false };
  }

  if (senha.length < 8) {
    console.warn(
      "[vinculo] Usuario inicial nao criado: VINCULO_ADMIN_SENHA precisa de ao menos 8 caracteres.",
    );
    return { criado: false };
  }

  try {
    run(
      `INSERT OR IGNORE INTO usuarios (nome, email, senha_hash, papel, ativo, criado_em)
       VALUES (?, ?, ?, 'direcao', 1, ?)`,
      "Direção (inicial)",
      email,
      gerarHashSenha(senha),
      now(),
    );
    console.warn(`[vinculo] Usuario inicial criado: ${email}`);
    return { criado: true, email };
  } catch (erro) {
    console.warn(
      `[vinculo] Nao foi possivel criar o usuario inicial: ${
        erro instanceof Error ? erro.message : "erro desconhecido"
      }`,
    );
    return { criado: false };
  }
}
