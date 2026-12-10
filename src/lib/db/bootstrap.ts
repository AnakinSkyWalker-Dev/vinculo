import { queryOne, run, now } from "./client";
import { gerarHashSenha } from "@/lib/auth/senha";
import {
  ADMIN_INICIAL_EMAIL,
  ADMIN_INICIAL_SENHA,
  ADMIN_INICIAL_SENHA_HASH,
  IS_PRODUCTION,
} from "@/lib/env";
import { limparSessoesExpiradas } from "@/lib/auth";

/**
 * Bootstrap do banco: garante que exista pelo menos um usuario capaz de entrar.
 *
 * Em uma implantacao nova o banco nasem tem usuarios. Sem um usuario
 * inicial ninguem consegue entrar, e a senha padrao de demonstracao nao pode
 * ser usada em producao.
 *
 * Por isso o usuario inicial e criado a partir de variaveis de ambiente
 * (`VINCULO_ADMIN_EMAIL` / `VINCULO_ADMIN_SENHA_HASH` ou `VINCULO_ADMIN_SENHA`).
 * Sem elas o sistema sobe normalmente, mas a tela de login avisa que nenhum
 * acesso esta configurado.
 */

/** Quantidade de usuarios cadastrados (usado para detectar banco vazio). */
export async function totalUsuarios(): Promise<number> {
  const resultado = await queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM usuarios");
  return Number(resultado?.total ?? 0);
}

/**
 * Manutencao periodica: remove sessoes expiradas do banco.
 *
 * Chamada a cada login — e uma operacao barata e mantem a tabela `sessoes`
 * enxuta sem depender de um agendador externo.
 */
export async function manutencaoPeriodica(): Promise<void> {
  try {
    const removidas = await limparSessoesExpiradas();
    if (removidas > 0) {
      console.info(`[vinculo] ${removidas} sessao(oes) expirada(s) removida(s).`);
    }
  } catch {
    // A manutencao nunca pode derrubar o login.
  }
}

/**
 * Confere se o hash tem o formato aceito pelo banco (`scrypt$<salt>$<hash>`).
 *
 * Um hash invalido nao pode ser gravado: o usuario ficaria sem conseguir entrar
 * e sem nenhuma pista do motivo.
 */
function hashTemFormatoValido(hash: string): boolean {
  const partes = hash.split("$");
  if (partes.length !== 3) return false;
  const [algoritmo, salt, digest] = partes;
  return algoritmo === "scrypt" && salt.length > 0 && digest.length > 0;
}

/**
 * Cria o usuario inicial quando o banco ainda nao tem nenhum usuario.
 *
 * Idempotente e seguro para chamadas concorrentes: o `ON CONFLICT DO
 * NOTHING` impede duplicidade quando duas requisicoes chegam ao mesmo
 * tempo.
 *
 * A senha vem do ambiente em uma de duas formas:
 *
 * - `VINCULO_ADMIN_SENHA_HASH`: o hash e gravado direto, sem que a senha em
 *   texto puro exista em memoria. E o caminho recomendado;
 * - `VINCULO_ADMIN_SENHA`: alternativa legada, com a senha em texto puro no
 *   ambiente — o hash e gerado aqui, em memoria.
 */
export async function garantirUsuarioInicial(): Promise<{ criado: boolean; email?: string }> {
  if ((await totalUsuarios()) > 0) return { criado: false };

  const email = ADMIN_INICIAL_EMAIL.trim().toLowerCase();
  const hashConfigurado = ADMIN_INICIAL_SENHA_HASH.trim();
  const senha = ADMIN_INICIAL_SENHA;

  if (!email || (!hashConfigurado && !senha)) {
    console.warn(
      "[vinculo] Banco sem usuarios e sem VINCULO_ADMIN_EMAIL/VINCULO_ADMIN_SENHA_HASH: " +
        "nenhum acesso pode ser feito ate que um usuario seja cadastrado.",
    );
    return { criado: false };
  }

  let hashSenha: string;

  if (hashConfigurado) {
    if (!hashTemFormatoValido(hashConfigurado)) {
      console.warn(
        "[vinculo] Usuario inicial nao criado: VINCULO_ADMIN_SENHA_HASH precisa estar no " +
          "formato scrypt$<salt>$<hash>. Gere um hash valido com `pnpm gen:hash`.",
      );
      return { criado: false };
    }
    hashSenha = hashConfigurado;
  } else {
    if (senha.length < 8) {
      console.warn(
        "[vinculo] Usuario inicial nao criado: VINCULO_ADMIN_SENHA precisa de ao menos 8 caracteres.",
      );
      return { criado: false };
    }

    if (IS_PRODUCTION) {
      console.warn(
        "[vinculo] Atencao: o usuario inicial foi criado a partir de VINCULO_ADMIN_SENHA " +
          "(senha em texto puro no ambiente). Guarde VINCULO_ADMIN_SENHA_HASH no lugar — " +
          "veja `pnpm gen:hash`.",
      );
    }

    hashSenha = gerarHashSenha(senha);
  }

  try {
    const resultado = await run(
      `INSERT INTO usuarios (nome, email, senha_hash, papel, ativo, criado_em)
       VALUES (?, ?, ?, 'direcao', 1, ?)
       ON CONFLICT (email) DO NOTHING`,
      "Direção (inicial)",
      email,
      hashSenha,
      now(),
    );

    // Conflito com um e-mail ja cadastrado: nada foi criado.
    if (resultado.changes === 0) return { criado: false };

    console.info(`[vinculo] Usuario inicial criado: ${email}`);
    return { criado: true, email };
  } catch (erro) {
    console.error(
      `[vinculo] Nao foi possivel criar o usuario inicial: ${
        erro instanceof Error ? erro.message : "erro desconhecido"
      }`,
    );
    return { criado: false };
  }
}
