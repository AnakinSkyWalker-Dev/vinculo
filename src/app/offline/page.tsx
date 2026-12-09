import Link from "next/link";
import { WifiOff, RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = { title: "Sem conexão" };

export default function PaginaOffline() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <Card className="w-full max-w-lg shadow-md">
        <CardContent className="p-8 text-center">
          <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-warning-bg text-warning">
            <WifiOff className="size-8" />
          </span>
          <h1 className="mt-5 text-balance text-2xl font-extrabold tracking-tight text-fg">
            Você está sem conexão
          </h1>
          <p className="mx-auto mt-2 max-w-md text-pretty text-sm leading-relaxed text-fg-muted">
            O Vínculo precisa de internet para sincronizar os dados administrativos com o servidor
            da instituição. As informações já consultadas continuam disponíveis, mas novos registros
            exigem conexão.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button asChild>
              <Link href="/painel">
                <Home /> Ir para o painel
              </Link>
            </Button>
            <Button variant="secondary" onClick={undefined} asChild>
              <Link href="/painel">
                <RefreshCw /> Tentar novamente
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
