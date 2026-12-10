"use client";

import { PainelQr } from "./painel-qr";
import { useComunicacao } from "./contexto-comunicacao";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** Painel de QR Code da página: usa a mensagem que está sendo composta no diálogo. */
export function CartaoQrFamilia({
  responsaveis,
}: {
  responsaveis: { id: number; nome: string; telefone: string }[];
}) {
  const { corpo, definirCorpo } = useComunicacao();

  return (
    // `min-w-0`: sem isso, a largura intrinseca do <select> (o texto da opção
    // mais longa) estica a coluna da grade e a página vaza na horizontal.
    <Card className="min-w-0">
      <CardHeader>
        <div>
          <CardTitle>QR Code para a família</CardTitle>
          <CardDescription>
            A família aponta a câmera e abre a conversa oficial da instituição no WhatsApp com a
            mensagem já preenchida.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <PainelQr
          responsaveis={responsaveis}
          mensagem={corpo}
          aoAlterarMensagem={definirCorpo}
        />
      </CardContent>
    </Card>
  );
}
