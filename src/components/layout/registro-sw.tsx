"use client";

import * as React from "react";

/**
 * Registra o service worker do PWA.
 * O instalador aparece no navegador quando os criterios de instalabilidade
 * (manifest + service worker + icones) estao atendidos.
 */
export function RegistroServiceWorker() {
  React.useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const registrar = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Falha silenciosa: o sistema continua funcionando sem modo offline.
      });
    };

    if (document.readyState === "complete") {
      registrar();
    } else {
      window.addEventListener("load", registrar);
      return () => window.removeEventListener("load", registrar);
    }
  }, []);

  return null;
}
