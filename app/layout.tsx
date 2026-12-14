import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const cai = localFont({ src: "./UbuntuSans.ttf", variable: "--font-cai", weight: "100 900", display: "swap" });

const site = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: "Checklist anti-golpe da família (grátis) · Caí Não",
  description: "PDF gratuito do canal Caí Não: as 5 regras de ouro contra golpes, o checklist da família e o que fazer nas primeiras 2 horas se alguém cair.",
  icons: { icon: "/img/emblema-transparente.png" },
  openGraph: { title: "Checklist anti-golpe da família (grátis)", description: "Imprima, cole na geladeira e mande no grupo da família.", images: ["/img/capa-pdf.jpg"], locale: "pt_BR", type: "website" },
};
export const viewport: Viewport = { themeColor: "#0b0b0e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={cai.variable}>
      <head>
        {/* sem JavaScript, nada fica escondido esperando a animação */}
        <noscript><style>{`[style*="opacity:0"]{opacity:1!important;transform:none!important}`}</style></noscript>
      </head>
      <body className="min-h-screen font-cai antialiased grade-fundo">{children}</body>
    </html>
  );
}
