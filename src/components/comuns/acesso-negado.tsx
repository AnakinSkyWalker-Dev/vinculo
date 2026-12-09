import { ShieldAlert } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

/**
 * Tela exibida quando o papel da pessoa usuaria nao tem permissao para a rota.
 *
 * A guarda de permissao acontece no servidor (a pagina nem chega a buscar os
 * dados), entao esta tela nunca substitui uma verificacao de seguranca —
 * ela apenas informa o motivo de a area estar indisponivel.
 */
export function AcessoNegado({
  descricao = "Você não tem permissão para acessar esta área. Fale com a administração da instituição caso precise deste acesso.",
}: {
  descricao?: string;
}) {
  return (
    <EmptyState
      icon={ShieldAlert}
      title="Acesso não autorizado"
      description={descricao}
    />
  );
}
