"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Imprime a pagina atual (ficha do atendido). */
export function BotaoImprimir({ rotulo = "Imprimir" }: { rotulo?: string }) {
  return (
    <Button type="button" variant="secondary" size="sm" onClick={() => window.print()}>
      <Printer className="size-4" /> {rotulo}
    </Button>
  );
}
