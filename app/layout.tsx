import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import Header from "@/components/Header";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Dashboard Cobranzas · Houm",
  description:
    "Seguimiento operativo del equipo de Cobranzas Canon Chile · Houm",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // TODO Auth0: cuando se enchufe `@auth0/nextjs-auth0` v4, leer la sesión
  // aquí con `await auth0.getSession()` y redirigir a `/auth/login` si no
  // hay sesión. El Header recibirá el email del usuario por props.
  return (
    <html
      lang="es"
      className={`${nunito.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 font-sans">
        <Header />
        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}
