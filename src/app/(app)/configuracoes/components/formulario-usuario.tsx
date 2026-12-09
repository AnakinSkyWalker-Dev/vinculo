"use client";

import * as React from "react";
import { useActionState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { salvarUsuario } from "@/lib/acoes/administracao";
import { PAPEL_DESCRICAO, PAPEL_ROTULO, PAPEIS } from "@/lib/rbac";
import type { ResultadoAcao } from "@/lib/validacao";

export function FormularioUsuario() {
  const [aberto, setAberto] = React.useState(false);
  const [estado, formAction, pending] = useActionState(
    async (prev: ResultadoAcao, formData: FormData) => {
      const resultado = await salvarUsuario(prev, formData);
      if (resultado.ok) {
        toast.success(resultado.mensagem ?? "Usuário criado.");
        setAberto(false);
      }
      return resultado;
    },
    { ok: false, erro: "" } as ResultadoAcao,
  );

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button>Novo usuário</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo usuário</DialogTitle>
          <DialogDescription>
            O papel define exatamente o que a pessoa pode ver e fazer no sistema.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction}>
          <div className="space-y-4">
            <Field label="Nome completo" htmlFor="nome" required>
              <Input id="nome" name="nome" required placeholder="Maria Silva" />
            </Field>

            <Field label="E-mail" htmlFor="email" required>
              <Input
                id="email"
                name="email"
                type="email"
                required
                placeholder="maria@apaemr.org.br"
                aria-invalid={estado && !estado.ok && estado.campos?.email ? true : undefined}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Papel" htmlFor="papel" required>
                <Select id="papel" name="papel" required defaultValue="secretaria">
                  {PAPEIS.map((papel) => (
                    <option key={papel} value={papel}>
                      {PAPEL_ROTULO[papel]}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Telefone" htmlFor="telefone">
                <Input id="telefone" name="telefone" placeholder="(43) 99999-9999" />
              </Field>
            </div>

            <Field
              label="Senha provisória"
              htmlFor="senha"
              required
              hint="Mínimo de 6 caracteres. Troque na primeira utilização."
            >
              <Input id="senha" name="senha" type="password" required minLength={6} />
            </Field>

            <input type="hidden" name="ativo" value="true" />

            {estado && !estado.ok && (
              <p
                role="alert"
                className="rounded-lg border border-danger/30 bg-danger-bg px-3 py-2 text-sm font-medium text-danger"
              >
                {estado.erro}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={pending}>
              Criar usuário
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export { PAPEL_DESCRICAO };
