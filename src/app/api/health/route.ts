import { NextResponse } from "next/server";
import { dbEhEfemero, driverDoBanco, origemBanco } from "@/lib/db/client";
import { totalUsuarios } from "@/lib/db/bootstrap";

export const dynamic = "force-dynamic";

/**
 * Verificacao de saude do servico.
 *
 * Usada por monitoracao e por pipelines de deploy. Nao expoe dados do banco:
 * apenas se o acesso funciona, qual banco esta em uso, onde ele foi aberto,
 * se o armazenamento e efemero e quantos usuarios existem.
 */
export async function GET() {
  try {
    return NextResponse.json(
      {
        ok: true,
        servico: "vinculo",
        banco: {
          acessivel: true,
          driver: await driverDoBanco(),
          efemero: await dbEhEfemero(),
          origem: await origemBanco(),
          usuarios: await totalUsuarios(),
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (erro) {
    return NextResponse.json(
      {
        ok: false,
        servico: "vinculo",
        erro: "banco indisponivel",
        detalhe: erro instanceof Error ? erro.message : "erro desconhecido",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
