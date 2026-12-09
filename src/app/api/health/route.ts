import { NextResponse } from "next/server";
import { dbEhEfemero } from "@/lib/db/client";
import { totalUsuarios } from "@/lib/db/bootstrap";

export const dynamic = "force-dynamic";

/**
 * Verificacao de saude do servico.
 *
 * Usada por monitoracao e por pipelines de deploy. Nao expoe dados do banco:
 * apenas se o acesso funciona, se o armazenamento e efemero e quantos usuarios
 * existem.
 */
export function GET() {
  try {
    return NextResponse.json(
      {
        ok: true,
        servico: "vinculo",
        banco: {
          acessivel: true,
          efemero: dbEhEfemero(),
          usuarios: totalUsuarios(),
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { ok: false, servico: "vinculo", erro: "banco indisponivel" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
