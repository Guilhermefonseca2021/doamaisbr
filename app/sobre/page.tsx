import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";

export const metadata: Metadata = { title: "Sobre nós" };

export default function AboutPage() {
  return (
    <>
      <Header />
      <main className="mx-auto min-h-[70vh] max-w-4xl px-6 py-16 lg:px-10">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">Institucional</p>
        <h1 className="mt-3 text-4xl font-bold">Sobre nós</h1>
        <p className="mt-6 text-lg leading-8 text-[#60716b]">Esta é uma descrição institucional provisória. Antes da publicação, substitua este conteúdo pelas informações reais da organização responsável pela plataforma.</p>
      </main>
      <Footer />
    </>
  );
}
