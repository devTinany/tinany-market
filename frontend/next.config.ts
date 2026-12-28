import type { NextConfig } from "next";

const emDesenvolvimento = process.env.NODE_ENV !== "production";
// a api e o unico sitio de fora com quem o site fala
const api = new URL(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000").origin;

// o que o navegador pode carregar: se alguem conseguir meter um script na pagina, nao corre nem envia dados para fora
const politica = [
  "default-src 'self'",
  // o next mete scripts na pagina; em desenvolvimento tambem precisa de eval para recarregar
  `script-src 'self' 'unsafe-inline'${emDesenvolvimento ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${api}`,
  "font-src 'self' data:",
  `connect-src 'self' ${api}${emDesenvolvimento ? " ws: wss:" : ""}`,
  // o recibo em pdf abre numa moldura escondida para imprimir
  "frame-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(api.startsWith("https:") ? ["upgrade-insecure-requests"] : []),
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{
    source: '/:caminho*',
    headers: [
      { key: 'Content-Security-Policy', value: politica },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'same-origin' },
      { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
      { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(), payment=()' },
    ],
  }],
};

export default nextConfig;
