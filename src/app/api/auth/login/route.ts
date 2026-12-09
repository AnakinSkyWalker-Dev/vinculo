import { NextResponse } from "next/server";
import { z } from "zod";
import { autenticar, criarSessao, definirCookieSessao } from "@/lib/auth";
import { garantirUsuarioInicial, manutencaoPeriodica } from "@/lib/db/bootstrap";
import {
  estaBloqueado,
  limparFalhas,
  minutosDeBloqueio,
  registrarFalha,
} from "@/lib/rate-limit";

const esquema = z.object({
  email: z.string().min(1, "Informe o e-mail").email("E-mail inválido"),
  senha: z.string().min(1, "Informe a senha"),
});

/**
 * Chave de bloqueio: combina IP e e-mail, para que um ataque mirado em uma
 * conta nao seja barrado pelo mesmo endereco de outra pessoa.
 */
function chaveDoCliente(request: Request, email: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "desconhecido";
  return `${ip}:${email.trim().toLowerCase()}`;
}

export async function POST(request: Request) {
  let corpo: unknown;
  try {
    corpo = await request.json();
  } catch {
    return NextResponse.json({ erro: "Requisição inválida." }, { status: 400 });
  }

  const validado = esquema.safeParse(corpo);
  if (!validado.success) {
    return NextResponse.json(
      { erro: validado.error.issues[0]?.message ?? "Dados inválidos." },
      { status: 400 },
    );
  }

  const { email, senha } = validado.data;
  const chave = chaveDoCliente(request, email);

  if (estaBloqueado(chave)) {
    const minutos = minutosDeBloqueio(chave);
    return NextResponse.json(
      { erro: `Muitas tentativas de acesso. Tente novamente em ${minutos} minuto(s).` },
      { status: 429 },
    );
  }

  // Implantacao nova: garante que exista um usuario inicial configurado por
  // VINCULO_ADMIN_EMAIL / VINCULO_ADMIN_SENHA antes de tentar autenticar.
  await garantirUsuarioInicial();

  const usuario = await autenticar(email, senha);

  if (!usuario) {
    registrarFalha(chave);
    // Mensagem unica para e-mail inexistente, senha errada e conta inativa:
    // nao revela quais e-mails existem no sistema.
    return NextResponse.json(
      { erro: "E-mail ou senha incorretos, ou conta inativa." },
      { status: 401 },
    );
  }

  limparFalhas(chave);

  // Higiene do banco: sessoes expiradas sao removidas a cada login.
  await manutencaoPeriodica();

  const { token, expiraEm } = await criarSessao(
    usuario,
    request.headers.get("user-agent") ?? undefined,
  );
  await definirCookieSessao(token, expiraEm);

  return NextResponse.json({ ok: true, nome: usuario.nome, papel: usuario.papel });
}
