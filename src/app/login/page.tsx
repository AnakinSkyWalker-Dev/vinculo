import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { FormularioLogin } from "@/components/auth/formulario-login";

export const metadata = { title: "Entrar" };

export default async function PaginaLogin() {
  const usuario = await usuarioAtual();
  if (usuario) redirect("/painel");
  return <FormularioLogin />;
}
