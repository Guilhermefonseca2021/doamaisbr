import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto bg-[#18332c] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 md:grid-cols-4 lg:px-10">
        <div>
          <p className="text-xl font-bold">Movidos pela Fé</p>
          <p className="mt-3 max-w-xs text-sm leading-6 text-white/65">Conectamos quem quer ajudar a causas reais. Pequenos gestos, grandes mudanças — doe com fé e acompanhe o impacto da sua doação.</p>
        </div>
        <div>
          <p className="font-bold">Plataforma</p>
          <div className="mt-4 grid gap-3 text-sm text-white/70">
            <Link href="/campanhas">Campanhas</Link>
            <Link href="/artigos">Notícias</Link>
            <Link href="/sobre">Sobre nós</Link>
          </div>
        </div>
        <div>
          <p className="font-bold">Informações</p>
          <div className="mt-4 grid gap-3 text-sm text-white/70">
            <Link href="/contato">Contato</Link>
            <Link href="/politica-de-privacidade">Privacidade</Link>
            <Link href="/termos-de-uso">Termos de uso</Link>
          </div>
        </div>
        <div>
          <p className="font-bold">Transparência</p>
          <p className="mt-4 text-sm leading-6 text-white/70">Os pagamentos são processados diretamente pelo intermediador contratado pelo proprietário do projeto.</p>
          <a href="mailto:contatomovidospelafe@gmail.com" className="mt-3 block break-all text-sm font-semibold text-white/85 hover:underline">
            contatomovidospelafe@gmail.com
          </a>
        </div>
      </div>
    </footer>
  );
}
