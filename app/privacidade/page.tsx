import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";

export const metadata: Metadata = { title: "Política de Privacidade" };

export default function PrivacyPage() {
  return (
    <>
      <Header />
      <main className="mx-auto min-h-[70vh] max-w-4xl px-6 py-16 lg:px-10">
        <h1 className="text-4xl font-bold">Política de privacidade</h1>
        <p className="mt-6 leading-8 text-[#60716b]">Documento provisório. Deve ser revisado por responsável jurídico e adaptado ao tratamento real de dados da plataforma.</p>
      </main>
      <Footer />
    </>
  );
}
