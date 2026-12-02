import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto bg-[#18332c] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 md:grid-cols-4 lg:px-10">
        <div>
          <p className="text-xl font-bold">Doe Mais</p>
          <p className="mt-3 max-w-xs text-sm leading-6 text-white/65">Conteúdo institucional provisório. Informações legais e contatos devem ser substituídos antes da publicação.</p>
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
            <Link href="/privacidade">Privacidade</Link>
            <Link href="/termos">Termos de uso</Link>
          </div>
        </div>
        <div>
          <p className="font-bold">Transparência</p>
          <p className="mt-4 text-sm leading-6 text-white/70">Os pagamentos são processados diretamente pelo intermediador contratado pelo proprietário do projeto.</p>
        </div>
      </div>
    </footer>
  );
}
