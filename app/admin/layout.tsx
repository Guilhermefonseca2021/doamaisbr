"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isExpanded, setIsExpanded] = useState(true);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);

  const navItems = [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/campanhas", label: "Campanhas" },
    { href: "/admin/artigos", label: "Artigos" },
    { href: "/admin/doacoes", label: "Doações" },
  ];

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const syncViewport = () => {
      setIsDesktop(desktopQuery.matches);
      if (desktopQuery.matches) setIsMobileOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !desktopQuery.matches && isMobileOpen) {
        setIsMobileOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (event.key === "Tab" && !desktopQuery.matches && isMobileOpen) {
        const focusable = sidebarRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled])',
        );
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    syncViewport();
    desktopQuery.addEventListener("change", syncViewport);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      desktopQuery.removeEventListener("change", syncViewport);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [isMobileOpen]);

  useEffect(() => {
    if (!isMobileOpen) return;
    window.requestAnimationFrame(() => sidebarRef.current?.querySelector<HTMLElement>("a[href]")?.focus());
  }, [isMobileOpen]);

  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  };
  const toggleNavigation = () => {
    if (isDesktop) setIsExpanded((expanded) => !expanded);
    else setIsMobileOpen((open) => !open);
  };
  const sidebarWidth = isExpanded ? "lg:w-64" : "lg:w-20";
  const contentOffset = isExpanded ? "lg:ml-64" : "lg:ml-20";

  return (
    <div className="min-h-screen bg-[#f7f8f5]">
      {isMobileOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => {
            setIsMobileOpen(false);
            menuButtonRef.current?.focus();
          }}
        />
      )}

      <aside
        ref={sidebarRef}
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#18332c] text-white shadow-xl transition-[transform,width] duration-200 lg:translate-x-0 ${sidebarWidth} ${
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#efb35f] text-xl font-bold text-[#18332c]">
            D
          </span>
          <span className={`text-xl font-bold tracking-tight ${!isExpanded ? "lg:hidden" : ""}`}>
            Movidos pela Fé
          </span>
        </div>

        <nav id="admin-navigation" aria-label="Navegação administrativa" className="flex-1 space-y-1 overflow-y-auto p-3">
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setIsMobileOpen(false)}
                title={!isExpanded ? item.label : undefined}
                className={`flex min-h-12 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#efb35f] ${
                  active
                    ? "bg-emerald-600 text-white shadow-md"
                    : "text-emerald-100 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center font-bold">
                  {item.label.charAt(0)}
                </span>
                <span className={!isExpanded ? "lg:hidden" : ""}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-3">
          <form action="/api/auth/signout" method="POST">
            <button
              type="submit"
              title={!isExpanded ? "Sair" : undefined}
              className="flex min-h-12 w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-100 transition hover:bg-red-600 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#efb35f]"
            >
              <span aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center font-bold">S</span>
              <span className={!isExpanded ? "lg:hidden" : ""}>Sair</span>
            </button>
          </form>
        </div>
      </aside>

      <div className={`min-h-screen transition-[margin] duration-200 ${contentOffset}`}>
        <header className={`fixed inset-x-0 top-0 z-30 flex h-16 items-center gap-4 border-b border-emerald-950/10 bg-white/95 px-4 backdrop-blur sm:px-6 ${contentOffset}`}>
          <button
            ref={menuButtonRef}
            type="button"
            aria-controls="admin-navigation"
            aria-expanded={isDesktop ? isExpanded : isMobileOpen}
            aria-label={isDesktop
              ? (isExpanded ? "Recolher menu lateral" : "Expandir menu lateral")
              : (isMobileOpen ? "Fechar menu" : "Abrir menu")}
            onClick={toggleNavigation}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-[#18332c] transition hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6 stroke-current" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h1 className="truncate text-base font-bold text-[#18332c] sm:text-lg">Painel administrativo</h1>
        </header>

        <main className="min-h-screen overflow-x-hidden px-4 pb-8 pt-20 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
