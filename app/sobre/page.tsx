import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";

export const metadata: Metadata = { title: "Sobre nós" };

export default function AboutPage() {
  return (
    <>
      <Header />
      <main className="mx-auto min-h-[70vh] max-w-5xl px-6 py-14 lg:px-10 lg:py-20">
        <header className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">
            Sobre nós
          </p>
          <h1 className="mt-4 text-4xl font-bold leading-tight text-[#18332c] sm:text-5xl">
            Acreditamos na força de uma comunidade unida.
          </h1>
          <p className="mt-6 text-lg leading-8 text-[#60716b]">
            Somos uma iniciativa comunitária criada a partir de um propósito em comum:
            transformar solidariedade em ações concretas e oferecer apoio a quem precisa.
          </p>
        </header>

        <section className="mt-12 grid gap-8 rounded-[2rem] border border-emerald-950/10 bg-white p-6 sm:p-8 lg:grid-cols-[0.9fr_1.1fr] lg:p-10">
          <div className="rounded-[1.5rem] bg-[#edf4ed] p-8">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">
              Pequenos gestos
            </p>
            <p className="mt-4 text-2xl font-bold leading-snug text-[#18332c]">
              Grandes mudanças podem começar em uma simples decisão de ajudar.
            </p>
          </div>
          <div>
            <p className="text-lg leading-8 text-[#60716b]">
              Acreditamos que pequenas atitudes podem gerar grandes mudanças. Por isso,
              desenvolvemos este espaço para aproximar pessoas, conectar boas intenções e
              tornar possível uma rede de apoio construída por meio da solidariedade.
            </p>
            <p className="mt-5 leading-8 text-[#60716b]">
              Por respeito à privacidade de todos os envolvidos, optamos por preservar
              identidades e informações pessoais. Nosso compromisso é manter o foco na causa,
              na responsabilidade e no impacto positivo que buscamos construir.
            </p>
          </div>
        </section>

        <section className="mt-16">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">
            Nossa história
          </p>
          <h2 className="mt-3 text-3xl font-bold text-[#18332c]">
            Solidariedade precisa de união e participação.
          </h2>
          <div className="mt-6 max-w-3xl space-y-5 text-lg leading-8 text-[#60716b]">
            <p>
              Esta iniciativa nasceu da percepção de que muitas situações precisam de mais
              do que palavras: precisam de união, participação e pessoas dispostas a fazer
              a diferença.
            </p>
            <p>
              Com esse propósito, decidimos criar um ambiente digital onde a solidariedade
              pudesse encontrar um caminho mais simples, acessível e organizado.
            </p>
          </div>
        </section>

        <section className="mt-16 grid gap-8 md:grid-cols-2">
          <article className="rounded-[1.5rem] border border-emerald-950/10 bg-[#18332c] p-8 text-white">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#efb35f]">
              Nossa missão
            </p>
            <p className="mt-5 text-xl leading-8">
              Promover a solidariedade por meio de uma plataforma acessível, aproximando
              pessoas que desejam contribuir de iniciativas que precisam de apoio.
            </p>
          </article>

          <article className="rounded-[1.5rem] border border-emerald-950/10 bg-white p-8">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">
              Nossa convicção
            </p>
            <p className="mt-5 text-xl leading-8 text-[#60716b]">
              Queremos facilitar a participação de cada pessoa, independentemente do valor
              que possa oferecer, porque acreditamos que toda contribuição tem importância.
            </p>
          </article>
        </section>

        <section className="mt-16">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">
            Nossos valores
          </p>
          <h2 className="mt-3 text-3xl font-bold text-[#18332c]">
            Princípios que orientam nossa iniciativa.
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Solidariedade", "Acreditamos que ninguém precisa enfrentar dificuldades sozinho."],
              ["Transparência", "Valorizamos informações claras e responsabilidade na condução das iniciativas."],
              ["Respeito", "Preservamos a dignidade e a privacidade de todas as pessoas envolvidas."],
              ["Compromisso", "Tratamos cada contribuição com seriedade e responsabilidade."],
              ["União", "Acreditamos no poder de uma comunidade que se mobiliza por um objetivo comum."],
            ].map(([title, text]) => (
              <article
                key={title}
                className="rounded-[1.25rem] border border-emerald-950/10 bg-white p-6"
              >
                <h3 className="text-lg font-bold text-[#18332c]">{title}</h3>
                <p className="mt-3 leading-7 text-[#60716b]">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-16 rounded-[1.5rem] border border-emerald-950/10 bg-[#f7f8f5] p-6 sm:p-8 lg:p-10">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">
            Compromisso com a transparência
          </p>
          <h2 className="mt-3 text-3xl font-bold text-[#18332c]">
            A confiança é fundamental.
          </h2>
          <div className="mt-6 max-w-3xl space-y-5 text-lg leading-8 text-[#60716b]">
            <p>
              A confiança é fundamental em qualquer iniciativa de arrecadação.
            </p>
            <p>
              Por isso, buscamos oferecer uma experiência de contribuição simples e segura,
              com atenção à proteção das informações pessoais e ao correto processamento
              dos pagamentos.
            </p>
            <p>
              Cada contribuição representa um gesto de confiança, e entendemos a
              responsabilidade que acompanha esse gesto.
            </p>
          </div>
        </section>

        <section className="mt-16 rounded-[2rem] bg-[#ef8e61] px-6 py-10 text-center text-white sm:px-10">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-white/80">
            Faça parte dessa iniciativa
          </p>
          <h2 className="mx-auto mt-4 max-w-3xl text-3xl font-bold leading-tight">
            Juntos, podemos transformar solidariedade em esperança e esperança em mudança.
          </h2>
          <p className="mx-auto mt-5 max-w-2xl leading-7 text-white/90">
            Seja compartilhando nossa iniciativa ou realizando uma contribuição, você
            também pode fazer parte dessa corrente de solidariedade.
          </p>
          <p className="mt-6 font-bold">Obrigado por acreditar nessa iniciativa.</p>
        </section>
      </main>
      <Footer />
    </>
  );
}
