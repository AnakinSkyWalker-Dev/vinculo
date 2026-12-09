import { NextResponse } from "next/server";
import { z } from "zod";
import { autenticar, criarSessao, definirCookieSessao } from "@/lib/auth";

const esquema = z.object({
  email: z.string().min(1, "Informe o e-mail").email("E-mail inválido"),
  senha: z.string().min(1, "Informe a senha"),
});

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
  const usuario = autenticar(email, senha);

  if (!usuario) {
    return NextResponse.json(
      { erro: "E-mail ou senha incorretos, ou conta inativa." },
      { status: 401 },
    );
  }

  const { token, expiraEm } = criarSessao(
    usuario.id,
    request.headers.get("user-agent") ?? undefined,
  );
  await definirCookieSessao(token, expiraEm);

  return NextResponse.json({ ok: true, nome: usuario.nome, papel: usuario.papel });
}
