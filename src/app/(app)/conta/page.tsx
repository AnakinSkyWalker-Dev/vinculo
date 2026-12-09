import { CabecalhoPagina } from "@/components/comuns/cabecalho-pagina";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { usuarioAtual } from "@/lib/auth";
import { FormularioSenha } from "./components/formulario-senha";

export const metadata = { title: "Minha conta" };

/**
 * Pagina de autoatendimento: troca da propria senha.
 *
 * Fica disponivel para qualquer papel — as demais areas do sistema sao
 * restritas pela matriz de permissoes, mas a senha e de cada pessoa.
 */
export default async function PaginaConta() {
  const usuario = await usuarioAtual();

  return (
    <>
      <CabecalhoPagina
        titulo="Minha conta"
        descricao="Atualize seus dados de acesso. A troca de senha encerra as demais sessões abertas."
      />

      <div className="mx-auto w-full max-w-xl space-y-6">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Alterar senha</CardTitle>
              <CardDescription>
                Use uma senha que somente voce conhece. As sessoes abertas em outros aparelhos
                serão encerradas.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-fg-muted">
              Conectado como <strong className="text-fg">{usuario?.email}</strong>.
            </p>
            <FormularioSenha />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
