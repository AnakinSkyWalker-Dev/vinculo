import type { NextConfig } from "next";

/**
 * Content Security Policy.
 *
 * Aplicada apenas em producao: em desenvolvimento o Turbopack usa `eval`
 * para o hot reload e a politica bloqueia o servidor local.
 *
 * `unsafe-inline` em script-src e necessario porque o Next injeta scripts
 * inline (bootstrap de hydrate e o script de tema em `src/app/layout.tsx`).
 * Migrar para nonce por requisicao exige middleware e esta fora do escopo
 * atual; o resto da politica ja restringe origins, frames e objetos.
 */
const CSP_PRODUCAO = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const ehProducao = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Nao anuncia a tecnologia do servidor.
  poweredByHeader: false,
  // `node:sqlite` e um modulo nativo do Node: precisa ficar fora do bundle.
  serverExternalPackages: ["node:sqlite"],
  experimental: {
    useTypeScriptCli: true,
    optimizePackageImports: ["lucide-react", "recharts", "date-fns"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          // Somente em HTTPS; ignorado por navegadores que acessam via HTTP.
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "X-DNS-Prefetch-Control", value: "off" },
          ...(ehProducao ? [{ key: "Content-Security-Policy", value: CSP_PRODUCAO }] : []),
        ],
      },
      {
        // O service worker controla a versao do PWA: nunca deve ficar preso em
        // cache do navegador, senao a equipe continua usando um app antigo.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
