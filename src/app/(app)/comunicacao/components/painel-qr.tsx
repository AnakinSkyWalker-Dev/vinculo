"use client";

import * as React from "react";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";
import { Copy, ExternalLink, QrCode } from "lucide-react";
import { linkWhatsApp } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field, Select, Textarea } from "@/components/ui/input";

export interface OpcaoQr {
  id: number;
  nome: string;
  telefone: string;
}

/**
 * Gera o QR Code do WhatsApp (metodologia QR-Code + WhatsApp proposta no
 * relatório PIESC): a família lê o código e abre a conversa oficial da
 * instituição já com a mensagem preenchida.
 */
export function PainelQr({
  responsaveis,
  mensagem,
  aoAlterarMensagem,
  rotulo = "Responsável",
}: {
  responsaveis: OpcaoQr[];
  mensagem: string;
  aoAlterarMensagem?: (valor: string) => void;
  rotulo?: string;
}) {
  const [idSelecionado, setIdSelecionado] = React.useState<string>("");

  const atual = responsaveis.find((item) => String(item.id) === idSelecionado) ?? responsaveis[0];
  const link = atual ? linkWhatsApp(atual.telefone, mensagem) : "";

  function alterarMensagem(valor: string) {
    aoAlterarMensagem?.(valor);
  }

  async function copiar() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link do WhatsApp copiado.");
    } catch {
      toast.error("Não foi possível copiar o link. Selecione o endereço exibido abaixo.");
    }
  }

  if (responsaveis.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line-strong bg-surface-muted/40 px-4 py-8 text-center">
        <QrCode className="mx-auto size-6 text-fg-subtle" aria-hidden />
        <p className="mt-2 text-sm font-semibold text-fg">Nenhum destinatário selecionado</p>
        <p className="mt-1 text-xs text-fg-muted">
          Marque um ou mais responsáveis ao lado para gerar o QR Code da família.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col items-center gap-3 rounded-xl border border-line bg-surface-muted/40 p-4">
        <div className="rounded-xl border border-line bg-white p-3">
          <QRCodeSVG
            value={link}
            size={168}
            level="M"
            marginSize={1}
            title={`QR Code de conversa com ${atual?.nome ?? "a família"} no WhatsApp`}
          />
        </div>
        <p className="text-center text-xs text-fg-muted">
          {atual ? `${atual.nome} · ${atual.telefone}` : "Selecione um responsável"}
        </p>
      </div>

      <Field label={rotulo} htmlFor="qr-responsavel">
        <Select
          id="qr-responsavel"
          value={atual ? String(atual.id) : ""}
          onChange={(evento) => setIdSelecionado(evento.target.value)}
        >
          {responsaveis.map((item) => (
            <option key={item.id} value={String(item.id)}>
              {item.nome} — {item.telefone}
            </option>
          ))}
        </Select>
      </Field>

      <Field
        label="Mensagem do QR"
        htmlFor="qr-mensagem"
        hint="Variáveis aceitas: {{nome}}, {{atendido}}, {{data}}, {{instituicao}}"
      >
        <Textarea
          id="qr-mensagem"
          rows={4}
          maxLength={4000}
          value={mensagem}
          onChange={(evento) => alterarMensagem(evento.target.value)}
        />
      </Field>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={copiar} disabled={!link}>
          <Copy />
          Copiar link
        </Button>
        <Button asChild variant="outline" size="sm">
          <a href={link} target="_blank" rel="noopener noreferrer">
            <ExternalLink />
            Abrir WhatsApp
          </a>
        </Button>
      </div>

      <p className="break-all rounded-lg bg-surface-muted px-3 py-2 text-[11px] text-fg-subtle">
        {link}
      </p>

      <p className="text-xs leading-relaxed text-fg-muted">
        Metodologia <strong className="text-fg">QR-Code + WhatsApp</strong> proposta no relatório
        PIESC: a família aponta a câmera do celular e abre a conversa oficial da instituição com a
        mensagem já preenchida, sem precisar digitar o número.
      </p>
    </div>
  );
}
