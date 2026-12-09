"use client";

import * as React from "react";

export interface ModeloAplicavel {
  titulo: string;
  canal: string;
  conteudo: string;
}

/** Texto inicial da mensagem: garante que o QR Code sempre tenha conteúdo válido. */
export const MENSAGEM_PADRAO =
  "Olá! Fale com a APAE de Manoel Ribas. Este é um aviso oficial da instituição.";

interface ContextoComunicacao {
  titulo: string;
  corpo: string;
  canal: string;
  definirTitulo: (valor: string) => void;
  definirCorpo: (valor: string) => void;
  definirCanal: (valor: string) => void;
  aplicarModelo: (modelo: ModeloAplicavel) => void;
  limpar: () => void;
  dialogAberto: boolean;
  setDialogAberto: (valor: boolean) => void;
}

const Contexto = React.createContext<ContextoComunicacao | null>(null);

/**
 * Compartilha o estado do formulário de comunicação entre a lista de modelos
 * (botão "Usar"), o diálogo de nova comunicação e o painel de QR Code.
 */
export function ProvedorComunicacao({ children }: { children: React.ReactNode }) {
  const [titulo, setTitulo] = React.useState("");
  const [corpo, setCorpo] = React.useState(MENSAGEM_PADRAO);
  const [canal, setCanal] = React.useState("whatsapp");
  const [dialogAberto, setDialogAberto] = React.useState(false);

  const aplicarModelo = React.useCallback((modelo: ModeloAplicavel) => {
    setTitulo(modelo.titulo);
    setCorpo(modelo.conteudo);
    setCanal(modelo.canal);
  }, []);

  const limpar = React.useCallback(() => {
    setTitulo("");
    setCorpo(MENSAGEM_PADRAO);
  }, []);

  const valor = React.useMemo<ContextoComunicacao>(
    () => ({
      titulo,
      corpo,
      canal,
      definirTitulo: setTitulo,
      definirCorpo: setCorpo,
      definirCanal: setCanal,
      aplicarModelo,
      limpar,
      dialogAberto,
      setDialogAberto,
    }),
    [titulo, corpo, canal, dialogAberto, aplicarModelo, limpar],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useComunicacao(): ContextoComunicacao {
  const contexto = React.useContext(Contexto);
  if (!contexto) {
    throw new Error("useComunicacao precisa estar dentro de ProvedorComunicacao.");
  }
  return contexto;
}
