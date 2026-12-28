import type { Metadata, Viewport } from "next";
import { Merriweather } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import { NotificacoesProvider } from "@/context/notificacao";
import "./globals.css";

const merriweather = Merriweather({
  subsets: ["latin"],
  weight: ["400", "700", "900"],
  variable: "--font-merriweather",
});

const descricao =
  "Plataforma web desenvolvida para automatizar, centralizar e otimizar a gestão operacional de hipermercados.";

// endereco do site, para os links partilhados mostrarem a imagem e a descricao
const site = process.env.NEXT_PUBLIC_SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3001");

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: "Tinany Market",
  description: descricao,
  openGraph: {
    title: "Tinany Market",
    description: descricao,
    url: "/",
    siteName: "Tinany Market",
    locale: "pt_AO",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Tinany Market",
    description: descricao,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  // o menu do telemovel vai ate ao fundo do ecra
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt" className={merriweather.variable}>
      <body className={`font-[family-name:var(--font-merriweather)] antialiased bg-gray-50`}>
        <AuthProvider>
          <NotificacoesProvider>
            {children}
          </NotificacoesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}