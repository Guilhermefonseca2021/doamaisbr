import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";

export const metadata: Metadata = { title: "Sobre nós | Movidos pela Fé" };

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
            Cada gesto importa. Cada vida transformada vale tudo.
          </h1>
          <p className="mt-6 text-lg leading-8 text-[#60716b]">
            Acreditamos que ninguém deveria enfrentar dificuldades sozinho. Por isso,
            criamos este canal para conectar pessoas solidárias com quem mais precisa de apoio,
            transformando solidariedade em ações concretas e reais.
          </p>
        </header>

        <section className="mt-12 grid gap-8 rounded-[2rem] border border-emerald-950/10 bg-white p-6 sm:p-8 lg:grid-cols-[0.9fr_1.1fr] lg:p-10">
          <div className="rounded-[1.5rem] bg-[#edf4ed] p-8">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">
              Pequenos gestos
            </p>
            <p className="mt-4 text-2xl font-bold leading-snug text-[#18332c]">
              Uma só doação pode mudar toda uma história.
            </p>
          </div>
          <div>
            <p className="text-lg leading-8 text-[#60716b]">
              Entendemos que muitas causas precisam de mais do que boas intenções:
              precisam de união, participação e pessoas dispostas a fazer a diferença.
              Desenvolvemos este espaço para aproximar quem quer ajudar com quem precisa
              de apoio, construindo uma rede de apoio baseada na confiança e na
              solidariedade.
            </p>
            <p className="mt-5 leading-8 text-[#60716b]">
              Cada campanha aqui publicada representa uma história real, um sonho em risco
              ou uma necessidade urgente. Ao doar, você não está apenas transferindo um valor:
              você está devolvendo dignidade, esperança e perspectiva para quem mais precisa.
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
              Esta iniciativa nasceu da percepção de que, por trás de cada número, há uma
              pessoa com sonhos, medos e esperanças. Muitas situações precisam de mais do
              que palavras: precisam de atitude, de gente disposta a estender a mão.
            </p>
            <p>
              Com esse propósito, decidimos criar um ambiente digital onde a solidariedade
              encontrasse um caminho mais simples, acessível e organizado para chegar até
              quem precisa. Cada campanha publicada aqui é uma oportunidade de transformar
              compaixão em apoio concreto.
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
              pessoas que desejam contribuir de iniciativas que precisam de apoio. Acreditamos
              que todo gesto de generosidade, independentemente do tamanho, tem o poder de
              transformar realidades.
            </p>
          </article>

          <article className="rounded-[1.5rem] border border-emerald-950/10 bg-white p-8">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">
              Nossa convicção
            </p>
            <p className="mt-5 text-xl leading-8 text-[#60716b]">
              Queremos facilitar a participação de cada pessoa, independentemente do valor
              que possa oferecer, porque acreditamos que toda contribuição tem importância.
              Não existem doações pequenas quando o impacto é real na vida de alguém.
            </p>
          </article>
        </section>

        <section className="mt-16">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">
            Nossos valores
          </p>
          <h2 className="mt-3 text-3xl font-bold text-[#18332c]">
            Princípios que orientam cada ação.
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              [
                "Solidariedade",
                "Acreditamos que ninguém precisa enfrentar dificuldades sozinho. Estender a mão é o primeiro passo para mudar uma história.",
              ],
              [
                "Transparência",
                "Valorizamos informações claras e responsabilidade na condução de cada iniciativa, para que quem doa saiba exatamente para onde sua contribuição vai.",
              ],
              [
                "Respeito",
                "Preservamos a dignidade e a privacidade de todas as pessoas envolvidas, tratando cada história com o cuidado e a seriedade que merecem.",
              ],
              [
                "Compromisso",
                "Tratamos cada contribuição com seriedade. Cada valor arrecadado é destinado com responsabilidade, respeitando a confiança depositada em nossa iniciativa.",
              ],
              [
                "União",
                "Acreditamos no poder de uma comunidade que se mobiliza por um objetivo comum. Juntos, somos capazes de construir redes de apoio mais fortes e duradouras.",
              ],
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
            Compromisso com a confiança
          </p>
          <h2 className="mt-3 text-3xl font-bold text-[#18332c]">
            A confiança é a base de tudo o que fazemos.
          </h2>
          <div className="mt-6 max-w-3xl space-y-5 text-lg leading-8 text-[#60716b]">
            <p>
              Sabemos que doar envolve confiança. Por isso, buscamos oferecer uma experiência
              simples, segura e transparente, com atenção à proteção das informações
              pessoais e ao correto processamento das contribuições.
            </p>
            <p>
              Cada doação representa um gesto de esperança, e entendemos a responsabilidade
              que acompanha esse gesto. Trabalhamos para que sua solidariedade chegue onde
              é mais necessária, com clareza e integridade.
            </p>
          </div>
        </section>

        <section className="mt-16 rounded-[2rem] bg-[#ef8e61] px-6 py-10 text-center text-white sm:px-10">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-white/80">
            Faça parte dessa corrente
          </p>
          <h2 className="mx-auto mt-4 max-w-3xl text-3xl font-bold leading-tight">
            Juntos, podemos transformar solidariedade em esperança e esperança em mudança.
          </h2>
          <p className="mx-auto mt-5 max-w-2xl leading-7 text-white/90">
            Seja compartilhando nossas campanhas ou realizando uma contribuição, você também
            pode fazer parte dessa corrente de solidariedade. Cada pessoa mobilizada é mais
            uma vida impactada positivamente.
          </p>
          <p className="mt-6 font-bold">Obrigado por acreditar e fazer parte disso.</p>
        </section>
      </main>
      <Footer />
    </>
  );
}
