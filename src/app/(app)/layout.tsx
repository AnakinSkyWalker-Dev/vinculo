import { exigirUsuario } from "@/lib/auth";
import { permissoesDoPapel, PAPEL_ROTULO } from "@/lib/rbac";
import { dbEhEfemero } from "@/lib/db/client";
import { EstruturaApp } from "@/components/layout/estrutura-app";

export default async function LayoutApp({ children }: LayoutProps<"/">) {
  const usuario = await exigirUsuario();
  const efemero = await dbEhEfemero();

  return (
    <EstruturaApp
      permissoes={permissoesDoPapel(usuario.papel)}
      usuario={{
        nome: usuario.nome,
        email: usuario.email,
        papelRotulo: PAPEL_ROTULO[usuario.papel],
      }}
      ambienteEfemero={efemero}
    >
      {children}
    </EstruturaApp>
  );
}
