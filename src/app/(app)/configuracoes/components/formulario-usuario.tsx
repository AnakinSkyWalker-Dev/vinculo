"use client";

import { Button } from "@/components/ui/button";
import { DialogoFormulario } from "@/components/ui/dialogo-formulario";
import { Field, Input, Select } from "@/components/ui/input";
import { salvarUsuario } from "@/lib/acoes/administracao";
import { PAPEL_ROTULO, PAPEIS } from "@/lib/rbac";

export function FormularioUsuario() {
  return (
    <DialogoFormulario
      trigger={<Button>Novo usuário</Button>}
      titulo="Novo usuário"
      descricao="O papel define exatamente o que a pessoa pode ver e fazer no sistema."
      acao={salvarUsuario}
      rotuloEnviar="Criar usuário"
      mensagemSucesso="Usuário criado."
    >
      {({ erroDoCampo }) => (
        <>
          <Field label="Nome completo" htmlFor="nome" required>
            <Input id="nome" name="nome" required placeholder="Maria Silva" />
          </Field>

          <Field label="E-mail" htmlFor="email" required error={erroDoCampo("email")}>
            <Input
              id="email"
              name="email"
              type="email"
              required
              placeholder="maria@apaemr.org.br"
              aria-invalid={erroDoCampo("email") ? true : undefined}
              aria-describedby={erroDoCampo("email") ? "email-erro" : undefined}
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
        </>
      )}
    </DialogoFormulario>
  );
}
