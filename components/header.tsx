import Link from "next/link";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-emerald-950/10 bg-[#f7f8f5]/95 backdrop-blur">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3" aria-label="Doe Mais - início">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-[#18332c] text-xl font-bold text-[#efb35f]">D</span>
          <span className="text-xl font-bold tracking-tight">Doe Mais</span>
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-semibold md:flex" aria-label="Navegação principal">
          <Link href="/campanhas" className="transition hover:text-emerald-700">Campanhas</Link>
          <Link href="/artigos" className="transition hover:text-emerald-700">Notícias</Link>
          <Link href="/sobre" className="transition hover:text-emerald-700">Sobre nós</Link>
          <Link href="/contato" className="transition hover:text-emerald-700">Contato</Link>
        </nav>
        <Link href="/campanhas" className="rounded-full bg-[#18332c] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#25483f]">
          Quero ajudar
        </Link>
      </div>
    </header>
  );
}
