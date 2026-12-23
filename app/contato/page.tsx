import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";

export const metadata: Metadata = { title: "Contato" };

export default function ContactPage() {
  return (
    <>
      <Header />
      <main className="mx-auto min-h-[70vh] max-w-4xl px-6 py-16 lg:px-10">
        <h1 className="text-4xl font-bold">Contato</h1>
        <p className="mt-6 leading-8 text-[#60716b]">
          Tem alguma dúvida sobre uma campanha, sobre a sua doação ou quer falar com a nossa
          equipe? Envie um e-mail para o canal oficial do Movidos pela Fé. Respondemos assim
          que possível, em dias úteis.
        </p>

        <div className="mt-10 rounded-[1.5rem] border border-emerald-950/10 bg-white p-6 sm:p-8">
          <p className="text-sm font-bold text-[#18332c]">E-mail oficial</p>
          <a
            href="mailto:contatomovidospelafe@gmail.com"
            className="mt-2 block break-all text-lg font-bold text-emerald-700 hover:underline sm:text-xl"
          >
            contatomovidospelafe@gmail.com
          </a>
          <a
            href="mailto:contatomovidospelafe@gmail.com"
            className="mt-5 inline-block rounded-full bg-[#18332c] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#25483f]"
          >
            Enviar e-mail
          </a>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          <div className="rounded-[1.5rem] border border-emerald-950/10 bg-white p-6">
            <p className="font-bold text-[#18332c]">Dúvidas sobre doações</p>
            <p className="mt-2 text-sm leading-6 text-[#60716b]">
              Se você fez uma doação e precisa de ajuda, envie o nome da campanha e a data da
              contribuição para localizarmos mais rápido.
            </p>
          </div>
          <div className="rounded-[1.5rem] border border-emerald-950/10 bg-white p-6">
            <p className="font-bold text-[#18332c]">Parcerias e campanhas</p>
            <p className="mt-2 text-sm leading-6 text-[#60716b]">
              Quer apoiar uma causa ou propor uma parceria? Conte um pouco da sua ideia no
              e-mail e nossa equipe avalia com carinho.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
