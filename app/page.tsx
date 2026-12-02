import Link from "next/link";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { CampaignCard } from "@/components/campaign-card";
import { CampaignService } from "@/lib/services/campaign-service";
import { repositories } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export default async function Home() {
  const campaignService = new CampaignService(repositories.campaigns);
  const featuredCampaigns = await campaignService.listPublished();
  return (
    <>
      <Header />
      <main>
        <section className="border-b border-emerald-950/10 bg-[#edf4ed]">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-16 lg:grid-cols-[1.1fr_.9fr] lg:px-10 lg:py-20">
            <div>
              <p className="mb-5 text-sm font-bold uppercase tracking-[0.18em] text-emerald-700">Juntos fazemos mais</p>
              <h1 className="max-w-3xl text-5xl font-bold leading-[1.02] tracking-tight text-[#18332c] sm:text-6xl">
                Pequenos gestos, grandes mudanças.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-[#4d645d]">
                Conheça histórias reais e transforme solidariedade em apoio concreto para quem mais precisa.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/campanhas" className="rounded-full bg-[#ef8e61] px-6 py-3.5 font-bold text-white shadow-lg shadow-orange-900/10 transition hover:bg-[#df7d50]">
                  Ajudar uma causa
                </Link>
                <Link href="/sobre" className="rounded-full border border-[#18332c]/20 px-6 py-3.5 font-bold transition hover:border-[#18332c]/40 hover:bg-white">
                  Conheça a plataforma
                </Link>
              </div>
            </div>
            <div className="relative min-h-96 overflow-hidden rounded-[2rem] bg-[#cbdcca] shadow-2xl">
              <div className="absolute inset-0 grid place-items-center p-10 text-center">
                <div>
                  <div className="mx-auto mb-5 h-24 w-24 rounded-full bg-[#efb35f]/90" />
                  <p className="text-xl font-semibold text-[#18332c]">Imagem de campanha provisória</p>
                  <p className="mt-2 text-sm text-[#4d645d]">Substituída pelo conteúdo cadastrado no painel.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">Em destaque</p>
              <h2 className="mt-2 text-3xl font-bold">Causas que precisam de você</h2>
            </div>
            <Link href="/campanhas" className="hidden font-bold text-[#18332c] underline decoration-[#ef8e61] decoration-2 underline-offset-8 sm:block">
              Ver todas
            </Link>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredCampaigns.map((campaign) => <CampaignCard key={campaign.id} campaign={campaign} />)}
          </div>
        </section>

        <section className="border-y border-emerald-950/10 bg-white">
          <div className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
            <div className="grid gap-10 md:grid-cols-3">
              {[
                ["1", "Escolha uma causa", "Conheça as campanhas e encontre uma história com a qual você se identifica."],
                ["2", "Faça sua doação", "Defina o valor e conclua o pagamento com segurança pelo intermediador."],
                ["3", "Acompanhe o impacto", "Veja atualizações e acompanhe o andamento de cada campanha."],
              ].map(([number, title, text]) => (
                <div key={number}>
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-[#18332c] text-sm font-bold text-white">{number}</span>
                  <h3 className="mt-5 text-xl font-bold">{title}</h3>
                  <p className="mt-3 leading-7 text-[#60716b]">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
