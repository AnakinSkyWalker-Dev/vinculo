/**
 * Esqueleto exibido enquanto uma rota autenticada carrega.
 *
 * Sem ele, as paginas que fazem varias consultas (painel, comunicacao,
 * agenda) ficariam em branco até o servidor responder.
 */
export default function Carregando() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Carregando conteúdo…</span>

      <div className="space-y-2">
        <div className="skeleton h-7 w-56 rounded-lg" />
        <div className="skeleton h-4 w-full max-w-xl rounded" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, indice) => (
          <div key={indice} className="skeleton h-28 rounded-xl" />
        ))}
      </div>

      <div className="skeleton h-72 rounded-xl" />
    </div>
  );
}
