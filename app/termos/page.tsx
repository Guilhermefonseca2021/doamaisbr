import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";

export const metadata: Metadata = { title: "Termos de Uso" };

export default function TermsPage() {
  return (
    <>
      <Header />
      <main className="mx-auto min-h-[70vh] max-w-4xl px-6 py-16 lg:px-10">
        <h1 className="text-4xl font-bold">Termos de uso</h1>
        <p className="mt-6 leading-8 text-[#60716b]">Documento provisório. Deve ser revisado por responsável jurídico antes da operação em produção.</p>
      </main>
      <Footer />
    </>
  );
}
