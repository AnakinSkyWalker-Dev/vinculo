import { exigirUsuario } from "@/lib/auth";
import { permissoesDoPapel, PAPEL_ROTULO } from "@/lib/rbac";
import { EstruturaApp } from "@/components/layout/estrutura-app";

export default async function LayoutApp({ children }: LayoutProps<"/">) {
  const usuario = await exigirUsuario();

  return (
    <EstruturaApp
      permissoes={permissoesDoPapel(usuario.papel)}
      usuario={{
        nome: usuario.nome,
        email: usuario.email,
        papelRotulo: PAPEL_ROTULO[usuario.papel],
      }}
    >
      {children}
    </EstruturaApp>
  );
}
