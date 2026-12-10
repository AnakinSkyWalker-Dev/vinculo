"use client";

import * as React from "react";

/**
 * Preferencias visuais persistidas em localStorage.
 *
 * O valor vive fora do React (localStorage) e a leitura usa useSyncExternalStore,
 * que evita setState dentro de effect e ainda reage a mudancas feitas em
 * outra aba do navegador.
 */

export type Tema = "claro" | "escuro";
export type Escala = "normal" | "lg" | "xl";

const CHAVE_TEMA = "vinculo-tema";
const CHAVE_ESCALA = "vinculo-escala";

const ouvintes = new Set<() => void>();

function assinar(callback: () => void): () => void {
  ouvintes.add(callback);
  const aoMudar = (evento: StorageEvent) => {
    if (evento.key === CHAVE_TEMA || evento.key === CHAVE_ESCALA) callback();
  };
  window.addEventListener("storage", aoMudar);
  return () => {
    ouvintes.delete(callback);
    window.removeEventListener("storage", aoMudar);
  };
}

function notificar(): void {
  for (const callback of ouvintes) callback();
}

function lerTema(): Tema {
  if (typeof window === "undefined") return "claro";
  return localStorage.getItem(CHAVE_TEMA) === "escuro" ? "escuro" : "claro";
}

function lerEscala(): Escala {
  if (typeof window === "undefined") return "normal";
  const valor = localStorage.getItem(CHAVE_ESCALA);
  return valor === "lg" || valor === "xl" ? valor : "normal";
}

/** Aplica e persiste o tema da interface. */
export function aplicarTema(novo: Tema): void {
  localStorage.setItem(CHAVE_TEMA, novo);
  document.documentElement.dataset.theme = novo;
  notificar();
}

/** Aplica e persiste a escala de texto. */
export function aplicarEscala(nova: Escala): void {
  localStorage.setItem(CHAVE_ESCALA, nova);
  document.documentElement.dataset.scale = nova;
  notificar();
}

/** Tema em uso ("claro" ou "escuro"). */
export function useTema(): Tema {
  return React.useSyncExternalStore(assinar, lerTema, () => "claro" as Tema);
}

/** Escala de texto em uso ("normal", "lg" ou "xl"). */
export function useEscala(): Escala {
  return React.useSyncExternalStore(assinar, lerEscala, () => "normal" as Escala);
}
