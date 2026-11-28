"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/review", label: "Review" },
  { href: "/review/prepare", label: "Prepare" },
  { href: "/grants", label: "Grants" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <>
      <header className="app-header">
        <div className="header-inner">
          <p className="eyebrow">Mantra4Change · synthetic assessment data</p>
          <h1>PBL Program Intelligence</h1>
          <nav className="nav">
            {LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link key={link.href} href={link.href} className={active ? "active" : undefined}>
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="page">{children}</main>
    </>
  );
}
