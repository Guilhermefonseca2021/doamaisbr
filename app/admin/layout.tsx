"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const navItems = [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/campanhas", label: "Campanhas" },
    { href: "/admin/artigos", label: "Artigos" },
    { href: "/admin/doacoes", label: "Doações" },
  ];

  const isActive = (href: string) => {
    if (href === "/admin") {
      return pathname === "/admin";
    }
    return pathname === href || pathname.startsWith(href + "/");
  };

  return (
    <div className="min-h-screen bg-[#f7f8f5]">
      <aside className="fixed left-0 top-0 z-40 h-screen w-64 flex-col bg-[#18332c] text-white lg:static lg:h-auto lg:w-full lg:flex-row lg:border-b lg:border-emerald-950/10">
        <div className="p-6 flex items-center gap-3 border-b border-emerald-950/20 lg:border-none lg:px-10 lg:py-4">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-[#efb35f] text-xl font-bold text-[#18332c]">D</span>
          <span className="text-xl font-bold tracking-tight lg:block hidden">Doe Mais</span>
          <span className="text-lg font-bold text-[#efb35f] lg:hidden">D</span>
        </div>
        <nav className="flex-1 flex-col gap-1 p-4 lg:flex-row lg:gap-0 lg:px-10 lg:py-4 overflow-x-auto lg:overflow-visible lg:whitespace-nowrap">
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition ${
                  active
                    ? "bg-emerald-600 text-white shadow-md"
                    : "text-emerald-100 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-emerald-950/20 lg:p-6 lg:border-t-0 lg:border-r lg:border-emerald-950/10">
          <form action="/api/auth/signout" method="POST" className="w-full">
            <button type="submit" className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-600 text-white font-semibold text-sm transition hover:bg-red-700">
              <span>Sair</span>
            </button>
          </form>
        </div>
      </aside>
      <main className="lg:pl-0 lg:pt-0 min-h-screen">
        {children}
      </main>
    </div>
  );
}
