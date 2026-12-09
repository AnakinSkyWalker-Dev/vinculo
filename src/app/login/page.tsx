import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { totalUsuarios } from "@/lib/db/bootstrap";
import { ADMIN_INICIAL_EMAIL, EXIBIR_CREDENCIAIS_DEMO } from "@/lib/env";
import { FormularioLogin } from "@/components/auth/formulario-login";

export const metadata = { title: "Entrar" };

export default async function PaginaLogin() {
  const usuario = await usuarioAtual();
  if (usuario) redirect("/painel");

  // Em implantacao nova o banco nasem tem usuarios. O aviso so aparece quando
  // nao ha como criar o usuario inicial: se as variaveis de ambiente estao
  // definidas, o primeiro acesso ja cria a conta.
  let semUsuarios = false;
  try {
    semUsuarios = (await totalUsuarios()) === 0;
  } catch {
    semUsuarios = false;
  }
  const avisoSemAcesso = semUsuarios && !ADMIN_INICIAL_EMAIL;

  return (
    <FormularioLogin
      avisoSemAcesso={avisoSemAcesso}
      exibirCredenciaisDemo={EXIBIR_CREDENCIAIS_DEMO}
    />
  );
}
