import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { RegistroServiceWorker } from "@/components/layout/registro-sw";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "Vínculo | Gestão e Comunicação — APAE de Manoel Ribas",
    template: "%s | Vínculo",
  },
  description:
    "Sistema de gestão administrativa e comunicação da APAE de Manoel Ribas: registros, doações, despesas, agenda e indicadores de desempenho.",
  applicationName: "Vínculo",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Vínculo",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/brand/vinculo-mark.svg", type: "image/svg+xml" },
      { url: "/brand/vinculo-icone-192.png", sizes: "192x192", type: "image/png" },
      { url: "/brand/vinculo-icone-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/brand/vinculo-icone-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#4a38d8" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0d16" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${jakarta.variable} h-full antialiased`}
    >
      <head>
        {/* Aplica tema e escala antes da pintura: evita piscada ao recarregar. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var d=document.documentElement;var t=localStorage.getItem("vinculo-tema");var e=localStorage.getItem("vinculo-escala");d.dataset.theme=(t==="escuro"||t==="claro")?t:"claro";if(e)d.dataset.scale=e}catch(x){}',
          }}
        />
      </head>
      <body className="min-h-full">
        <a href="#conteudo-principal" className="skip-link">
          Pular para o conteúdo principal
        </a>
        {children}
        <RegistroServiceWorker />
        <Toaster
          position="bottom-center"
          richColors
          closeButton
          // Embaixo do cabecalho: no celular o aviso nao cobre mais o topo.
          offset={{ bottom: "calc(1rem + env(safe-area-inset-bottom, 0px))" }}
          mobileOffset={{ bottom: "calc(1rem + env(safe-area-inset-bottom, 0px))" }}
          toastOptions={{
            classNames: {
              toast: "!rounded-xl !border-line !bg-surface !text-fg !shadow-lg",
              description: "!text-fg-muted",
              actionButton: "!bg-brand-600 !text-white !rounded-lg",
            },
          }}
        />
      </body>
    </html>
  );
}
