import Link from "next/link";
import { FileQuestion } from "lucide-react";

export const metadata = { title: "Página não encontrada" };

/** Pagina 404 do sistema. */
export default function PaginaNaoEncontrada() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-sm">
        <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-300">
          <FileQuestion className="size-6" aria-hidden />
        </span>
        <h1 className="text-lg font-extrabold text-fg">Página não encontrada</h1>
        <p className="mt-2 text-sm leading-relaxed text-fg-muted">
          O endereço acessado não existe ou foi movido. Use o menu para continuar.
        </p>
        <Link
          href="/painel"
          className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
        >
          Ir para o painel
        </Link>
      </div>
    </div>
  );
}
