"use client";

import * as React from "react";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, FileText, Send } from "lucide-react";
import { salvarComunicacao } from "@/lib/acoes/comunicacao";
import { rotuloCanal, rotuloTipoComunicacao, SEQUENCIAS_COM, type ResultadoAcao } from "@/lib/validacao";
import type { Template } from "@/lib/consultas/comunicacao";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { useComunicacao } from "./contexto-comunicacao";
import { PainelQr } from "./painel-qr";
import { SeletorDestinatarios, type OpcaoResponsavel } from "./seletor-destinatarios";

const ESTADO_INICIAL = { ok: false, erro: "" } as ResultadoAcao;

export function DialogoComunicacao({
  templates,
  responsaveis,
  vinculos,
}: {
  templates: Template[];
  responsaveis: OpcaoResponsavel[];
  vinculos: Record<string, string>;
}) {
  const {
    titulo,
    corpo,
    canal,
    definirTitulo,
    definirCorpo,
    definirCanal,
    dialogAberto,
    setDialogAberto,
    limpar,
  } = useComunicacao();

  const [tipo, setTipo] = React.useState("aviso");
  const [selecionados, setSelecionados] = React.useState<number[]>([]);
  const [mostrarModelos, setMostrarModelos] = React.useState(false);

  const acaoSalvar = React.useCallback(
    async (estadoAnterior: ResultadoAcao, formData: FormData): Promise<ResultadoAcao> => {
      const resultado = await salvarComunicacao(estadoAnterior, formData);
      if (resultado.ok) {
        toast.success(resultado.mensagem ?? "Comunicação criada.");
        setSelecionados([]);
        limpar();
        setDialogAberto(false);
      }
      return resultado;
    },
    [limpar, setDialogAberto],
  );

  const [estado, formAction, pending] = React.useActionState(acaoSalvar, ESTADO_INICIAL);

  const erros = !estado.ok ? (estado.campos ?? {}) : {};
  const erroGeral = !estado.ok ? estado.erro : "";

  function alternarDestinatario(id: number, marcado: boolean) {
    setSelecionados((atuais) =>
      marcado ? [...new Set([...atuais, id])] : atuais.filter((item) => item !== id),
    );
  }

  function selecionarTodos(ids: number[]) {
    setSelecionados((atuais) => [...new Set([...atuais, ...ids])]);
  }

  const selecionadosResponsaveis = responsaveis.filter((item) => selecionados.includes(item.id));

  return (
    <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Send />
          Nova comunicação
        </Button>
      </DialogTrigger>

      <DialogContent size="xl">
        <DialogHeader>
          <DialogTitle>Nova comunicação</DialogTitle>
          <DialogDescription>
            Escreva o aviso, o lembrete ou a cobrança e escolha os responsáveis que recebem a
            mensagem.
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody>
            {erroGeral ? (
              <p
                role="alert"
                className="mb-4 rounded-lg border border-danger/20 bg-danger-bg px-3.5 py-3 text-sm font-medium text-danger"
              >
                {erroGeral}
              </p>
            ) : null}

            <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Título"
                    htmlFor="comunicacao-titulo"
                    error={erros.titulo}
                    required
                    className="sm:col-span-2"
                  >
                    <Input
                      id="comunicacao-titulo"
                      name="titulo"
                      value={titulo}
                      onChange={(evento) => definirTitulo(evento.target.value)}
                      maxLength={200}
                      placeholder="Reunião com as famílias"
                      required
                      aria-invalid={erros.titulo ? true : undefined}
                    />
                  </Field>

                  <Field label="Tipo" htmlFor="comunicacao-tipo" error={erros.tipo}>
                    <Select
                      id="comunicacao-tipo"
                      name="tipo"
                      value={tipo}
                      onChange={(evento) => setTipo(evento.target.value)}
                    >
                      {SEQUENCIAS_COM.tipoComunicacao.map((valor) => (
                        <option key={valor} value={valor}>
                          {rotuloTipoComunicacao[valor]}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field label="Canal" htmlFor="comunicacao-canal" error={erros.canal}>
                    <Select
                      id="comunicacao-canal"
                      name="canal"
                      value={canal}
                      onChange={(evento) => definirCanal(evento.target.value)}
                    >
                      {SEQUENCIAS_COM.canal.map((valor) => (
                        <option key={valor} value={valor}>
                          {rotuloCanal[valor]}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field
                    label="Data de envio"
                    htmlFor="comunicacao-data"
                    error={erros.data_envio}
                    hint="Opcional: usada no agendamento. Em branco, vale a data de hoje."
                    className="sm:col-span-2"
                  >
                    <Input
                      id="comunicacao-data"
                      name="data_envio"
                      type="date"
                      aria-invalid={erros.data_envio ? true : undefined}
                    />
                  </Field>
                </div>

                <Field
                  label="Mensagem"
                  htmlFor="comunicacao-corpo"
                  error={erros.corpo}
                  hint="Variáveis aceitas: {{nome}}, {{atendido}}, {{data}}, {{instituicao}}"
                  required
                >
                  <Textarea
                    id="comunicacao-corpo"
                    name="corpo"
                    rows={7}
                    maxLength={4000}
                    value={corpo}
                    onChange={(evento) => definirCorpo(evento.target.value)}
                    placeholder="Olá, {{nome}}! Informamos que o atendimento de {{atendido}} será em {{data}}."
                    aria-invalid={erros.corpo ? true : undefined}
                  />
                  <p className="text-right text-xs text-fg-subtle tabular">
                    {corpo.length}/4000 caracteres
                  </p>
                </Field>

                <div className="rounded-xl border border-line bg-surface-muted/50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-fg">Destinatários</p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setMostrarModelos((valor) => !valor)}
                      aria-expanded={mostrarModelos}
                    >
                      <FileText />
                      Inserir modelo
                      {mostrarModelos ? <ChevronUp /> : <ChevronDown />}
                    </Button>
                  </div>

                  {mostrarModelos ? (
                    <div className="mt-3 space-y-2">
                      {templates.length === 0 ? (
                        <p className="text-sm text-fg-muted">
                          Nenhum modelo cadastrado. Crie um modelo na seção &quot;Modelos de
                          mensagem&quot;.
                        </p>
                      ) : (
                        templates.map((modelo) => (
                          <div
                            key={modelo.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-fg">{modelo.titulo}</p>
                              <p className="truncate text-xs text-fg-muted">{modelo.conteudo}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variante="marca">{rotuloCanal[modelo.canal] ?? modelo.canal}</Badge>
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                  definirTitulo(modelo.titulo);
                                  definirCorpo(modelo.conteudo);
                                  definirCanal(modelo.canal);
                                  setMostrarModelos(false);
                                }}
                              >
                                Usar
                              </Button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  ) : null}

                  <div className="mt-4">
                    <SeletorDestinatarios
                      responsaveis={responsaveis}
                      vinculos={vinculos}
                      selecionados={selecionados}
                      aoAlternar={alternarDestinatario}
                      aoSelecionarTodos={selecionarTodos}
                      aoLimpar={() => setSelecionados([])}
                    />
                  </div>
                </div>
              </div>

              <aside className="space-y-3">
                <div className="rounded-xl border border-line bg-surface p-4">
                  <h3 className="text-sm font-bold text-fg">QR Code da família</h3>
                  <p className="mt-1 text-xs text-fg-muted">
                    Gere o QR Code com a mensagem que você está escrevendo. A família abre a conversa
                    oficial da instituição pelo WhatsApp.
                  </p>
                  <div className="mt-4">
                    <PainelQr
                      responsaveis={selecionadosResponsaveis}
                      mensagem={corpo}
                      aoAlterarMensagem={definirCorpo}
                      rotulo="Responsável selecionado"
                    />
                  </div>
                </div>
              </aside>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setDialogAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" name="status" value="rascunho" variant="outline" loading={pending}>
              Salvar rascunho
            </Button>
            <Button type="submit" name="status" value="agendado" variant="secondary" loading={pending}>
              Agendar envio
            </Button>
            <Button type="submit" name="status" value="enviado" loading={pending}>
              Salvar e enviar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
