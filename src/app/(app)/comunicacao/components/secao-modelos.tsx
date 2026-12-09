"use client";

import * as React from "react";
import { toast } from "sonner";
import { FilePlus, Trash, Wand } from "lucide-react";
import { excluirTemplate, salvarTemplate } from "@/lib/acoes/comunicacao";
import { rotuloCanal, SEQUENCIAS_COM, type ResultadoAcao } from "@/lib/validacao";
import type { Template } from "@/lib/consultas/comunicacao";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { useComunicacao } from "./contexto-comunicacao";

const ESTADO_INICIAL = { ok: false, erro: "" } as ResultadoAcao;

export function SecaoModelos({ templates }: { templates: Template[] }) {
  const { aplicarModelo, setDialogAberto } = useComunicacao();
  const [aberto, setAberto] = React.useState(false);
  const [pendente, iniciar] = React.useTransition();

  const acaoSalvar = React.useCallback(
    async (estadoAnterior: ResultadoAcao, formData: FormData): Promise<ResultadoAcao> => {
      const resultado = await salvarTemplate(estadoAnterior, formData);
      if (resultado.ok) {
        toast.success(resultado.mensagem ?? "Modelo salvo.");
        setAberto(false);
      }
      return resultado;
    },
    [],
  );

  const [estado, formAction, pending] = React.useActionState(acaoSalvar, ESTADO_INICIAL);

  const erros = !estado.ok ? (estado.campos ?? {}) : {};
  const erroGeral = !estado.ok ? estado.erro : "";

  async function excluir(modelo: Template) {
    const confirmado = window.confirm(
      `Excluir o modelo "${modelo.titulo}"? Esta ação não pode ser desfeita.`,
    );
    if (!confirmado) return;

    iniciar(async () => {
      const resultado = await excluirTemplate(modelo.id);
      if (resultado.ok) toast.success(resultado.mensagem ?? "Modelo removido.");
      else toast.error(resultado.erro);
    });
  }

  function usar(modelo: Template) {
    aplicarModelo({ titulo: modelo.titulo, canal: modelo.canal, conteudo: modelo.conteudo });
    setDialogAberto(true);
    toast.success(`Modelo "${modelo.titulo}" aplicado à nova comunicação.`);
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Modelos de mensagem</CardTitle>
          <CardDescription>
            Textos prontos com variáveis ({`{{nome}}`}, {`{{atendido}}`}, {`{{data}}`},{" "}
            {`{{instituicao}}`}) para reutilizar nas comunicações.
          </CardDescription>
        </div>

        <Dialog open={aberto} onOpenChange={setAberto}>
          <DialogTrigger asChild>
            <Button size="sm" variant="secondary">
              <FilePlus />
              Novo modelo
            </Button>
          </DialogTrigger>

          <DialogContent size="md">
            <DialogHeader>
              <DialogTitle>Novo modelo</DialogTitle>
              <DialogDescription>
                Crie um texto reutilizável para avisos, lembretes e cobranças.
              </DialogDescription>
            </DialogHeader>

            <form action={formAction} noValidate className="flex min-h-0 flex-1 flex-col">
              <DialogBody className="space-y-4">
                {erroGeral ? (
                  <p
                    role="alert"
                    className="rounded-lg border border-danger/20 bg-danger-bg px-3.5 py-3 text-sm font-medium text-danger"
                  >
                    {erroGeral}
                  </p>
                ) : null}

                <Field label="Título" htmlFor="modelo-titulo" error={erros.titulo} required>
                  <Input
                    id="modelo-titulo"
                    name="titulo"
                    maxLength={200}
                    placeholder="Aviso de fechamento"
                    required
                    aria-invalid={erros.titulo ? true : undefined}
                  />
                </Field>

                <Field label="Canal" htmlFor="modelo-canal" error={erros.canal}>
                  <Select id="modelo-canal" name="canal" defaultValue="whatsapp">
                    {SEQUENCIAS_COM.canal.map((canal) => (
                      <option key={canal} value={canal}>
                        {rotuloCanal[canal]}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field
                  label="Conteúdo"
                  htmlFor="modelo-conteudo"
                  error={erros.conteudo}
                  hint="Use {{nome}}, {{atendido}}, {{data}} e {{instituicao}} para personalizar."
                  required
                >
                  <Textarea
                    id="modelo-conteudo"
                    name="conteudo"
                    rows={6}
                    maxLength={4000}
                    placeholder="Olá, {{nome}}! Informamos que {{instituicao}} estará fechada em {{data}}."
                    required
                    aria-invalid={erros.conteudo ? true : undefined}
                  />
                </Field>

                <Field label="Categoria" htmlFor="modelo-categoria" error={erros.categoria}>
                  <Input
                    id="modelo-categoria"
                    name="categoria"
                    maxLength={200}
                    placeholder="Avisos, lembretes..."
                  />
                </Field>
              </DialogBody>

              <DialogFooter>
                <Button type="button" variant="secondary" onClick={() => setAberto(false)}>
                  Cancelar
                </Button>
                <Button type="submit" loading={pending}>
                  Salvar modelo
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>

      <CardContent>
        {templates.length === 0 ? (
          <EmptyState
            icon={FilePlus}
            title="Nenhum modelo cadastrado"
            description="Cadastre modelos para padronizar as mensagens enviadas às famílias e reduzir o tempo de trabalho da secretaria."
            action={
              <Button type="button" variant="primary" onClick={() => setAberto(true)}>
                <FilePlus />
                Criar modelo
              </Button>
            }
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {templates.map((modelo) => (
              <li
                key={modelo.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-line bg-surface p-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-sm font-bold text-fg">{modelo.titulo}</h3>
                    <Badge variante="marca">{rotuloCanal[modelo.canal] ?? modelo.canal}</Badge>
                  </div>
                  {modelo.categoria ? (
                    <p className="mt-0.5 text-xs text-fg-subtle">{modelo.categoria}</p>
                  ) : null}
                  <p className="mt-2 line-clamp-3 text-sm text-fg-muted">{modelo.conteudo}</p>
                </div>

                <div className="flex items-center gap-2">
                  <Button type="button" variant="secondary" size="sm" onClick={() => usar(modelo)}>
                    <Wand />
                    Usar
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Excluir o modelo ${modelo.titulo}`}
                    title="Excluir modelo"
                    disabled={pendente}
                    onClick={() => excluir(modelo)}
                  >
                    <Trash />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
