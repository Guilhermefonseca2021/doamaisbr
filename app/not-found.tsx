import Link from "next/link";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="mx-auto min-h-[70vh] max-w-4xl px-6 py-16 lg:px-10 text-center">
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="h-12 w-12 rounded-full bg-[#18332c] flex items-center justify-center">
            <span className="text-[#efb35f] font-bold text-xl">!</span>
          </div>
          <h1 className="text-4xl font-bold text-[#18332c]">Página não encontrada</h1>
        </div>
        <p className="text-lg leading-8 text-[#60716b] mb-8">
          Essa campanha ou página não está disponível no momento. Pode ser que ela ainda não foi publicada ou que o endereço esteja incorreto.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/campanhas" className="rounded-full bg-[#18332c] px-6 py-3 font-bold text-white transition hover:bg-[#25483f]">
            Ver campanhas
          </Link>
          <Link href="/" className="rounded-full border border-[#18332c]/15 px-6 py-3 font-bold text-[#60716b] transition hover:bg-[#f7f8f5]">
            Página inicial
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
