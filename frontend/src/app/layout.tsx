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

export const metadata: Metadata = {
  title: "Sistema de Supermercado",
  description: "PDV Profissional",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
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