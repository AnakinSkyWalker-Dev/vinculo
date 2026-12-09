"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { KeyRound, Pencil, Power } from "lucide-react";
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
import {
  alternarStatusUsuario,
  atualizarUsuario,
  resetarSenhaUsuario,
} from "@/lib/acoes/administracao";
import { PAPEL_ROTULO, PAPEIS, type Papel } from "@/lib/rbac";
import type { ResultadoAcao } from "@/lib/validacao";

export interface UsuarioAdministracao {
  id: number;
  nome: string;
  email: string;
  papel: Papel;
  telefone: string | null;
  ativo: number;
}

/**
 * Controles de gestao de uma conta: editar os dados, ativar/desativar e
 * redefinir a senha.
 *
 * Cada controle destrutivo (desativar e redefinir a senha) pede confirmacao
 * antes de gravar, e toda acao deixa registro na trilha de auditoria.
 */
export function AcoesUsuario({
  usuario,
  proprio,
}: {
  usuario: UsuarioAdministracao;
  proprio: boolean;
}) {
  const router = useRouter();
  const [editando, setEditando] = React.useState(false);
  const [resetando, setResetando] = React.useState(false);
  const [etapaSenha, setEtapaSenha] = React.useState<"confirmar" | "definir">("confirmar");
  const [alternando, setAlternando] = React.useState(false);

  const [estadoEdicao, formActionEdicao, pendenteEdicao] = useActionState(
    async (_anterior: ResultadoAcao, dados: FormData) => {
      const resultado = await atualizarUsuario(usuario.id, dados);
      if (resultado.ok) {
        toast.success(resultado.mensagem ?? "Usuário atualizado.");
        setEditando(false);
        router.refresh();
      }
      return resultado;
    },
    { ok: false, erro: "" } as ResultadoAcao,
  );

  const [estadoSenha, formActionSenha, pendenteSenha] = useActionState(
    async (_anterior: ResultadoAcao, dados: FormData) => {
      const resultado = await resetarSenhaUsuario(usuario.id, dados);
      if (resultado.ok) {
        toast.success(resultado.mensagem ?? "Senha redefinida.");
        setResetando(false);
        setEtapaSenha("confirmar");
        router.refresh();
      }
      return resultado;
    },
    { ok: false, erro: "" } as ResultadoAcao,
  );

  const erroEdicao = estadoEdicao.ok ? undefined : estadoEdicao.erro || undefined;
  const erroSenha = estadoSenha.ok ? undefined : estadoSenha.erro || undefined;

  async function alternarSituacao() {
    setAlternando(true);
    try {
      const resultado = await alternarStatusUsuario(usuario.id);
      if (resultado.ok) {
        toast.success(resultado.mensagem ?? "Situação do usuário atualizada.");
        router.refresh();
      } else {
        toast.error(resultado.erro);
      }
    } catch {
      toast.error("Não foi possível alterar a situação do usuário.");
    } finally {
      setAlternando(false);
    }
  }

  const ativo = usuario.ativo === 1;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Editar dados */}
      <Dialog open={editando} onOpenChange={setEditando}>
        <DialogTrigger asChild>
          <Button variant="secondary" size="sm">
            <Pencil className="size-4" aria-hidden /> Editar
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar usuário</DialogTitle>
            <DialogDescription>
              Ajuste os dados de acesso de {usuario.nome}. Toda alteração fica registrada na trilha
              de auditoria.
              {proprio ? " Você pode editar a própria conta, mas não desativá-la." : ""}
            </DialogDescription>
          </DialogHeader>
          <form
            key={`${usuario.nome}|${usuario.email}|${usuario.papel}|${usuario.telefone ?? ""}|${
              usuario.ativo
            }`}
            action={formActionEdicao}
          >
            <div className="space-y-4 px-6 py-5">
              <Field
                label="Nome completo"
                htmlFor={`nome-${usuario.id}`}
                error={estadoEdicao.ok ? undefined : estadoEdicao.campos?.nome}
                required
              >
                <Input
                  id={`nome-${usuario.id}`}
                  name="nome"
                  required
                  defaultValue={usuario.nome}
                  placeholder="Maria Silva"
                />
              </Field>

              <Field
                label="E-mail"
                htmlFor={`email-${usuario.id}`}
                error={estadoEdicao.ok ? undefined : estadoEdicao.campos?.email}
                required
              >
                <Input
                  id={`email-${usuario.id}`}
                  name="email"
                  type="email"
                  required
                  defaultValue={usuario.email}
                  placeholder="maria@apaemr.org.br"
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Papel" htmlFor={`papel-${usuario.id}`} required>
                  <Select id={`papel-${usuario.id}`} name="papel" required defaultValue={usuario.papel}>
                    {PAPEIS.map((papel) => (
                      <option key={papel} value={papel}>
                        {PAPEL_ROTULO[papel]}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Telefone" htmlFor={`telefone-${usuario.id}`}>
                  <Input
                    id={`telefone-${usuario.id}`}
                    name="telefone"
                    defaultValue={usuario.telefone ?? ""}
                    placeholder="(43) 99999-9999"
                  />
                </Field>
              </div>

              <Field
                label="Situação"
                htmlFor={`ativo-${usuario.id}`}
                hint={proprio ? "A própria conta não pode ser desativada." : undefined}
              >
                <Select
                  id={`ativo-${usuario.id}`}
                  name="ativo"
                  defaultValue={ativo ? "true" : "false"}
                  disabled={proprio}
                >
                  <option value="true">Ativo</option>
                  <option value="false">Inativo</option>
                </Select>
              </Field>

              {erroEdicao && (
                <p
                  role="alert"
                  className="rounded-lg border border-danger/30 bg-danger-bg px-3 py-2 text-sm font-medium text-danger"
                >
                  {erroEdicao}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setEditando(false)}>
                Cancelar
              </Button>
              <Button type="submit" loading={pendenteEdicao}>
                Salvar alterações
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Ativar / desativar */}
      <Button
        variant={ativo ? "ghost" : "secondary"}
        size="sm"
        loading={alternando}
        disabled={proprio}
        title={proprio ? "Você não pode desativar a própria conta." : undefined}
        onClick={alternarSituacao}
      >
        {!alternando && <Power className="size-4" aria-hidden />}
        {ativo ? "Desativar" : "Ativar"}
      </Button>

      {/* Redefinir senha */}
      <Dialog
        open={resetando}
        onOpenChange={(aberto) => {
          setResetando(aberto);
          if (aberto) setEtapaSenha("confirmar");
        }}
      >
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <KeyRound className="size-4" aria-hidden /> Redefinir senha
          </Button>
        </DialogTrigger>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Redefinir senha</DialogTitle>
            <DialogDescription>Confirme a redefinição da senha de {usuario.nome}.</DialogDescription>
          </DialogHeader>

          {etapaSenha === "confirmar" ? (
            <div className="space-y-4 px-6 py-5">
              <p className="rounded-lg border border-danger/30 bg-danger-bg px-3 py-2 text-sm leading-relaxed text-danger">
                A redefinição define uma nova senha e encerra as sessões abertas desta conta. A
                pessoa usuária precisará entrar novamente com a nova senha.
              </p>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setResetando(false)}>
                  Cancelar
                </Button>
                <Button type="button" variant="danger" onClick={() => setEtapaSenha("definir")}>
                  Continuar
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form action={formActionSenha}>
              <div className="space-y-4 px-6 py-5">
                <Field
                  label="Nova senha"
                  htmlFor={`senha-${usuario.id}`}
                  error={estadoSenha.ok ? undefined : estadoSenha.campos?.senha}
                  hint="Mínimo de 8 caracteres. Informe a senha por um canal seguro."
                  required
                >
                  <Input
                    id={`senha-${usuario.id}`}
                    name="senha"
                    type="password"
                    required
                    minLength={8}
                  />
                </Field>

                {erroSenha && (
                  <p
                    role="alert"
                    className="rounded-lg border border-danger/30 bg-danger-bg px-3 py-2 text-sm font-medium text-danger"
                  >
                    {erroSenha}
                  </p>
                )}
              </div>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setEtapaSenha("confirmar")}>
                  Voltar
                </Button>
                <Button type="submit" variant="danger" loading={pendenteSenha}>
                  Redefinir senha
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
