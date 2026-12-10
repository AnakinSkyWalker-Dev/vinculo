"use client";

import * as React from "react";
import { toast } from "sonner";
import type { ResultadoAcao } from "@/lib/validacao";
import { AlertaErro } from "./alerta";
import { Button } from "./button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";

/**
 * Dialogo com formulario, usado por todos os modulos.
 *
 * Antes, cada tela reescrevia a mesma estrutura: estado de abertura, submissao,
 * toast de sucesso, bloco de erro e rodape com "Cancelar". Alem da repeticao,
 * o `<form>` ficava entre o conteudo e o rodape do dialogo e quebrava o
 * layout flex — o rodape saia da area visivel e os botões ficavam cortados.
 *
 * Aqui o formulario e o proprio container flex: o corpo rola, o rodape fica
 * sempre visivel (no celular, os botoes ocupam a largura da tela).
 */

/** Contexto entregue aos campos do formulario. */
export interface ContextoFormulario {
  /** Resultado da ultima submissao (erro geral e erros por campo). */
  estado: ResultadoAcao;
  /** Verdadeiro enquanto a Server Action esta em andamento. */
  pending: boolean;
  /** Erro geral da ultima submissao (ou `null`). */
  erro: string | null;
  /** Erro de um campo especifico (ou `undefined`). */
  erroDoCampo: (campo: string) => string | undefined;
}

export interface DialogoFormularioProps {
  /** Botao que abre o dialogo. */
  trigger: React.ReactNode;
  /** Titulo do dialogo. */
  titulo: React.ReactNode;
  /** Texto de apoio abaixo do titulo. */
  descricao?: React.ReactNode;
  /** Largura maxima do dialogo. */
  tamanho?: "sm" | "md" | "lg" | "xl";
  /** Server Action executada na submissao. */
  acao: (estado: ResultadoAcao, formData: FormData) => Promise<ResultadoAcao>;
  /** Rotulo do botao de envio. */
  rotuloEnviar?: string;
  /** Mensagem de sucesso quando a acao nao devolve uma. */
  mensagemSucesso?: string;
  /** Chamado depois do sucesso (recarregar a lista, fechar, ...). */
  aoConcluir?: (mensagem: string) => void;
  /** Chamado quando o dialogo abre, antes de o formulario ser exibido. */
  aoAbrir?: () => void;
  /** Conteudo dos campos: elementos ou uma funcao que recebe o contexto. */
  children: React.ReactNode | ((contexto: ContextoFormulario) => React.ReactNode);
  /** Classes extras no rodape (quando o botao de envio nao e o padrao). */
  className?: string;
}

/** Controle imperativo do dialogo (usado por botoes fora do cabecalho). */
export interface DialogoFormularioHandle {
  /** Abre o dialogo com o formulario limpo. */
  abrir: () => void;
  /** Fecha o dialogo. */
  fechar: () => void;
}

export const DialogoFormulario = React.forwardRef<
  DialogoFormularioHandle,
  DialogoFormularioProps
>(function DialogoFormulario(
  {
    trigger,
    titulo,
    descricao,
    tamanho = "md",
    acao,
    rotuloEnviar = "Salvar",
    mensagemSucesso,
    aoConcluir,
    aoAbrir,
    children,
    className,
  },
  ref,
) {
  const [aberto, setAberto] = React.useState(false);
  const [estado, setEstado] = React.useState<ResultadoAcao>({ ok: false, erro: "" });
  const [pending, iniciar] = React.useTransition();
  const formRef = React.useRef<HTMLFormElement>(null);

  /**
   * Reabre o dialogo com o formulario limpo: nem o erro da tentativa anterior
   * nem os valores digitados ficam para tras.
   */
  function mudarAbertura(novo: boolean) {
    setAberto(novo);
    if (novo) {
      setEstado({ ok: false, erro: "" });
      formRef.current?.reset();
      aoAbrir?.();
    }
  }

  React.useImperativeHandle(ref, () => ({
    abrir: () => mudarAbertura(true),
    fechar: () => setAberto(false),
  }));

  async function submeter(formData: FormData) {
    iniciar(async () => {
      const resultado = await acao(estado, formData);
      setEstado(resultado);

      if (!resultado.ok) return;

      const aviso = resultado.mensagem ?? mensagemSucesso ?? "Salvo com sucesso.";
      toast.success(aviso);
      formRef.current?.reset();
      setEstado({ ok: false, erro: "" });
      setAberto(false);
      aoConcluir?.(aviso);
    });
  }

  const erro = estado.ok ? null : estado.erro;
  const contexto: ContextoFormulario = {
    estado,
    pending,
    erro,
    erroDoCampo: (campo) => (estado.ok ? undefined : estado.campos?.[campo]),
  };

  return (
    <Dialog open={aberto} onOpenChange={mudarAbertura}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>

      <DialogContent size={tamanho} className={className}>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          {descricao ? <DialogDescription>{descricao}</DialogDescription> : null}
        </DialogHeader>

        {/* O formulario e o container flex: o corpo rola e o rodape fica fixo. */}
        <form ref={formRef} action={submeter} className="flex min-h-0 flex-1 flex-col">
          <DialogBody className="space-y-4">
            <AlertaErro erro={erro} />
            {typeof children === "function" ? children(contexto) : children}
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={pending}>
              {rotuloEnviar}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
});
