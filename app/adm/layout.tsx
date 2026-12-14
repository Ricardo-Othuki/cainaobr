import type { Metadata } from "next";

export const metadata: Metadata = { title: "Painel de leads · Caí Não", robots: { index: false, follow: false } };

export default function AdmLayout({ children }: { children: React.ReactNode }) {
  return children;
}
