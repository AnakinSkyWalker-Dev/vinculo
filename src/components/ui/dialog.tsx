"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;

export const DialogOverlay = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-ink-950/50 backdrop-blur-[2px]",
      "data-[state=open]:animate-[fade-in_0.2s_ease-out]",
      className,
    )}
    {...props}
  />
));
DialogOverlay.displayName = "DialogOverlay";

export const DialogContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    size?: "sm" | "md" | "lg" | "xl";
  }
>(({ className, children, size = "md", ...props }, ref) => {
  const sizes = {
    sm: "max-w-md",
    md: "max-w-xl",
    lg: "max-w-3xl",
    xl: "max-w-5xl",
  };
  return (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          // No celular o dialogo ocupa praticamente toda a tela: sobra o que
          // importa para o formulario aparecer inteiro, sem a barra do
          // navegador comendo espaco util.
          "fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] -translate-x-1/2 -translate-y-1/2 flex-col",
          "overflow-hidden rounded-2xl border border-line bg-surface shadow-xl",
          "overscroll-contain sm:w-[calc(100%-2rem)]",
          "data-[state=open]:animate-[rise_0.28s_cubic-bezier(0.22,1,0.36,1)]",
          sizes[size],
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          className="absolute right-4 top-4 rounded-lg p-1.5 text-fg-subtle transition-colors hover:bg-surface-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
          aria-label="Fechar"
        >
          <X className="size-4" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
});
DialogContent.displayName = "DialogContent";

export function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "shrink-0 border-b border-line px-4 pb-3 pt-3 pr-12 sm:px-6 sm:pb-4 sm:pt-4 sm:pr-14",
        className,
      )}
      {...props}
    />
  );
}

export function DialogBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-6 sm:py-5", className)}
      {...props}
    />
  );
}

/**
 * Rodape do dialogo.
 *
 * No celular os botoes ficam lado a lado, ocupando a largura toda: empilhados
 * eles consumiam metade da altura da tela e o formulario acabava cortado. A
 * acao principal continua sendo a ultima do DOM — a ordem visual e a ordem de
 * leitura coincidem.
 *
 * O fundo e opaco de proposito: com transparencia, o campo que fica logo
 * acima do rodape aparece por baixo dele e parece cortado.
 */
export function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "shrink-0 flex flex-row items-center gap-2 border-t border-line bg-surface px-4 pt-3",
        "sombra-rodape pb-[calc(0.75rem+var(--safe-bottom))]",
        "[&>button]:min-w-0 [&>button]:flex-1",
        "sm:justify-end sm:gap-3 sm:px-6 sm:pt-4 sm:pb-[calc(1rem+var(--safe-bottom))]",
        "sm:[&>button]:w-auto sm:[&>button]:flex-none",
        className,
      )}
      {...props}
    />
  );
}

export const DialogTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("text-base font-bold tracking-tight text-fg sm:text-lg", className)}
    {...props}
  />
));
DialogTitle.displayName = "DialogTitle";

export const DialogDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("mt-1 text-sm text-fg-muted", className)}
    {...props}
  />
));
DialogDescription.displayName = "DialogDescription";
