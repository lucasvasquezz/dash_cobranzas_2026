"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const HOUM_ORANGE = "#FF6701";

const TABS = [
  { href: "/", label: "Cobranzas" },
  { href: "/siniestros", label: "Siniestros" },
  { href: "/recovery-rate", label: "Recovery Rate" },
  { href: "/mora-mes-1", label: "Mora Mes 1" },
] as const;

export default function Header() {
  const pathname = usePathname() ?? "/";

  return (
    <header
      style={{ backgroundColor: HOUM_ORANGE }}
      className="sticky top-0 z-50 border-b border-orange-700 text-white"
    >
      <div className="mx-auto flex max-w-screen-xl items-center gap-6 px-6 py-3">
        {/* Logo Houm oficial (kit branding) */}
        <Link href="/" className="flex items-center" aria-label="Houm">
          <Image
            src="/brand/Logo-Blanco.png"
            alt="Houm"
            width={84}
            height={28}
            priority
            className="h-7 w-auto"
          />
        </Link>

        {/* Tabs */}
        <nav className="flex items-center gap-1">
          {TABS.map((tab) => {
            const active =
              tab.href === "/"
                ? pathname === "/"
                : pathname.startsWith(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={
                  active
                    ? "rounded-md bg-white px-3 py-1.5 text-xs font-bold text-[#FF6701]"
                    : "rounded-md px-3 py-1.5 text-xs font-semibold text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                }
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        {/* Usuario + logout — TODO Auth0 */}
        <div className="ml-auto flex items-center gap-3 text-xs">
          {/*
            TODO Auth0: cuando se enchufe `@auth0/nextjs-auth0` v4, mostrar el
            email del usuario (`session.user.email`) y un link a /auth/logout.
            Por ahora dejamos un placeholder discreto para mantener la grilla.
          */}
          <span className="text-white/60">Auth0 pendiente · Fase 2</span>
        </div>
      </div>
    </header>
  );
}
