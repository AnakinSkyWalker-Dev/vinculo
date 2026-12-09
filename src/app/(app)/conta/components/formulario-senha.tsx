"use client";

import * as React from "react";
import { useActionState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { trocarMinhaSenha } from "@/lib/acoes/conta";
import type { ResultadoAcao } from "@/lib/validacao";

/** Formulario de troca da senha da pessoa usuaria. */
export function FormularioSenha() {
  const [estado, formAction, pending] = useActionState(
    async (prev: ResultadoAcao, formData: FormData) => {
      const resultado = await trocarMinhaSenha(prev, formData);
      if (resultado.ok) {
        toast.success(resultado.mensagem ?? "Senha alterada.");
      }
      return resultado;
    },
    { ok: false, erro: "" } as ResultadoAcao,
  );

  return (
    <form action={formAction} className="space-y-4">
      {estado && !estado.ok && estado.erro && (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger-bg px-3 py-2.5 text-sm font-medium text-danger"
        >
          {estado.erro}
        </div>
      )}

      <Field label="Senha atual" htmlFor="senha_atual" required>
        <Input
          id="senha_atual"
          name="senha_atual"
          type="password"
          autoComplete="current-password"
          required
          minLength={1}
        />
      </Field>

      <Field label="Nova senha" htmlFor="senha_nova" required>
        <Input
          id="senha_nova"
          name="senha_nova"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="Ao menos 8 caracteres"
        />
      </Field>

      <Field label="Confirmar nova senha" htmlFor="senha_confirmacao" required>
        <Input
          id="senha_confirmacao"
          name="senha_confirmacao"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
        />
      </Field>

      <Button type="submit" loading={pending}>
        Alterar senha
      </Button>
    </form>
  );
}
