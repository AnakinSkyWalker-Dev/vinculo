"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { BarChart3, HeartHandshake, Lock, LogIn, UserCog, Users, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

const DESTAQUES = [
  {
    icone: Users,
    titulo: "Registros centralizados",
    texto: "Cadastros, atendimentos e documentos em um só lugar, sem duplicidade.",
  },
  {
    icone: Wallet,
    titulo: "Doações e despesas",
    texto: "Entradas, saídas, estoque e prestação de contas sempre atualizados.",
  },
  {
    icone: HeartHandshake,
    titulo: "Comunicação com famílias",
    texto: "Avisos, lembretes e QR Code para WhatsApp em um único fluxo.",
  },
  {
    icone: BarChart3,
    titulo: "Indicadores de qualidade",
    texto: "Métricas que comparam a linha de base com o uso real do sistema.",
  },
];

const MARCA_SVG = (
  <svg viewBox="0 0 512 512" className="size-8" aria-hidden>
    <path
      d="M136 366 C 118 268, 186 194, 256 194"
      fill="none"
      stroke="#fff"
      strokeWidth="46"
      strokeLinecap="round"
    />
    <path
      d="M376 366 C 394 268, 326 194, 256 194"
      fill="none"
      stroke="#5EEAD4"
      strokeWidth="46"
      strokeLinecap="round"
    />
    <circle cx="256" cy="172" r="44" fill="#fff" />
    <circle cx="256" cy="172" r="26" fill="#4A38D8" />
  </svg>
);

export function FormularioLogin({
  avisoSemAcesso = false,
  exibirCredenciaisDemo = false,
}: {
  /** Nenhum usuario pode ser criado: nenhum acesso esta configurado. */
  avisoSemAcesso?: boolean;
  exibirCredenciaisDemo?: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [senha, setSenha] = React.useState("");
  const [erro, setErro] = React.useState<string | null>(null);
  const [enviando, setEnviando] = React.useState(false);

  async function enviar(event: React.FormEvent) {
    event.preventDefault();
    setErro(null);
    setEnviando(true);

    try {
      const resposta = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, senha }),
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        setErro(dados.erro ?? "Não foi possível entrar. Verifique os dados.");
        return;
      }

      toast.success(`Bem-vindo(a), ${dados.nome?.split(" ")[0] ?? ""}!`);
      router.push("/painel");
      router.refresh();
    } catch {
      setErro("Falha de conexão. Verifique a rede e tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="grid lg:grid-cols-2 min-h-screen">
      {/* Painel de apresentação */}
      <section className="hidden lg:block relative bg-brand-900 dark:bg-brand-950 overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(1000px 520px at 12% 8%, #4A38D8 0%, transparent 62%), radial-gradient(760px 460px at 88% 92%, #0EA5A4 0%, transparent 58%)",
          }}
          aria-hidden
        />
        <div
          className="absolute inset-0 opacity-70 dark:opacity-30 pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)",
            backgroundSize: "52px 52px",
          }}
          aria-hidden
        />

        <div className="z-10 relative flex flex-col justify-between p-10 xl:p-14 h-full">
          <div className="max-w-xl">
            <h1 className="font-extrabold text-white xl:text-[44px] text-4xl text-balance leading-tight tracking-tight">
              Organização que aproxima a instituição, as famílias e a equipe.
            </h1>
            <p className="mt-5 text-brand-100/85 text-base text-pretty leading-relaxed">
              Uma plataforma única para registros administrativos, controle de doações e despesas,
              comunicação com famílias e acompanhamento de indicadores de qualidade.
            </p>

            <ul className="gap-4 grid sm:grid-cols-2 mt-9">
              {DESTAQUES.map((item) => {
                const Icone = item.icone;
                return (
                  <li
                    key={item.titulo}
                    className="bg-white/10 backdrop-blur-sm p-4 border border-white/15 rounded-2xl"
                  >
                    <span className="flex justify-center items-center bg-white/15 rounded-xl size-10 text-white">
                      <Icone className="size-5" />
                    </span>
                    <p className="mt-3 font-bold text-white text-sm">{item.titulo}</p>
                    <p className="mt-1 text-brand-100/80 text-xs leading-relaxed">{item.texto}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      {/* Formulário */}
      <section className="flex justify-center items-center bg-canvas px-4 sm:px-8 py-10">
        <div className="w-full max-w-105">
          <div className="flex justify-center items-center gap-3 mb-8">
            <span className="flex justify-center items-center shadow-sm rounded-xl size-12 brand-gradient">
              {MARCA_SVG}
            </span>
            <div>
              <h1 className="font-extrabold text-fg text-xl tracking-tight">Vínculo</h1>
              <p className="font-medium text-fg-muted text-xs">APAE de Manoel Ribas</p>
            </div>
          </div>

          <Card className="shadow-md">
            <CardContent className="p-6 sm:p-7">
              <h2 className="font-extrabold text-fg text-xl tracking-tight">Entrar na plataforma</h2>
              <p className="mt-1.5 text-fg-muted text-sm">
                Use as credenciais fornecidas pela administração da instituição.
              </p>

              {avisoSemAcesso && (
                <div
                  role="status"
                  className="flex items-start gap-2 bg-warning-bg px-3 py-2.5 mb-4 border border-warning/30 rounded-lg font-medium text-warning text-sm"
                >
                  <UserCog className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>
                    Nenhum usuário está cadastrado neste ambiente. Defina{" "}
                    <code className="font-mono text-xs">VINCULO_ADMIN_EMAIL</code> e{" "}
                    <code className="font-mono text-xs">VINCULO_ADMIN_SENHA</code> no servidor e
                    recarregue a página.
                  </span>
                </div>
              )}

              <form onSubmit={enviar} className="space-y-4 mt-6" noValidate>
                <Field label="E-mail" htmlFor="email" required>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu.email@apaemr.org.br"
                    aria-invalid={erro ? true : undefined}
                  />
                </Field>

                <Field label="Senha" htmlFor="senha" required>
                  <Input
                    id="senha"
                    name="senha"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="••••••••"
                    aria-invalid={erro ? true : undefined}
                  />
                </Field>

                {erro && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 bg-danger-bg px-3 py-2.5 border border-danger/30 rounded-lg font-medium text-danger text-sm"
                  >
                    <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <span>{erro}</span>
                  </div>
                )}

                <Button type="submit" size="lg" loading={enviando} className="w-full">
                  {!enviando && <LogIn />}
                  Entrar
                </Button>
              </form>

              {exibirCredenciaisDemo && (
                <div className="bg-brand-50/70 dark:bg-brand-950/40 mt-6 p-3.5 border border-brand-300 dark:border-brand-800 border-dashed rounded-xl">
                  <p className="font-bold text-brand-700 dark:text-brand-300 text-xs uppercase tracking-wide">
                    Acesso de demonstração
                  </p>
                  <p className="mt-1 text-fg-muted text-xs leading-relaxed">
                    Use <code className="font-mono font-semibold text-fg">direcao@apae.pr</code> com a
                    senha <code className="font-mono font-semibold text-fg">vinculo@2026</code>.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <p className="mt-6 text-fg-subtle text-xs text-center leading-relaxed">
            Sistema de apoio administrativo. Não substitui prontuários clínicos, sistemas oficiais
            do SUS ou decisões técnico-profissionais.
          </p>
        </div>
      </section>
    </div>
  );
}
