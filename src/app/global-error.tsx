"use client";

import * as React from "react";

/**
 * Fronteira de erro raiz: entra em acao quando a propria `error.tsx` falha
 * (ou quando o erro acontece no layout raiz). Precisa renderizar <html> e
 * <body> porque substitui a pagina inteira.
 */
export default function ErroGlobal({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("[vinculo] erro global:", error.digest ?? error.message);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f7f7fb",
          color: "#16161f",
          fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
          padding: "1.5rem",
        }}
      >
        <main style={{ maxWidth: "28rem", textAlign: "center" }}>
          <h1 style={{ fontSize: "1.25rem", fontWeight: 800, margin: 0 }}>
            O Vínculo encontrou um problema
          </h1>
          <p style={{ marginTop: "0.75rem", lineHeight: 1.6, color: "#4b4b5a" }}>
            Recarregue a página para continuar. Se o problema persistir, fale com a administração
            da instituição.
          </p>
          {error.digest && (
            <p style={{ marginTop: "1rem", fontSize: "0.75rem", fontFamily: "monospace", color: "#8a8a99" }}>
              Código do erro: {error.digest}
            </p>
          )}
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "1.5rem",
              padding: "0.625rem 1.25rem",
              borderRadius: "0.5rem",
              border: 0,
              background: "#4a38d8",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Tentar novamente
          </button>
        </main>
      </body>
    </html>
  );
}
