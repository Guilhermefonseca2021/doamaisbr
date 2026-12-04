import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CampaignService } from "@/lib/services/campaign-service";
import { repositories } from "@/lib/repositories";

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const campaignService = new CampaignService(repositories.campaigns);
    const campaign = await campaignService.findPublishedBySlug(slug);
    return { title: campaign?.title ?? "Campanha não encontrada" };
  } catch {
    return { title: "Campanha" };
  }
}

export default async function CampaignPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const campaignService = new CampaignService(repositories.campaigns);
  const campaign = await campaignService.findPublishedBySlug(slug);
  if (!campaign) notFound();

  const progress = Math.min(100, Math.round((campaign.netRaisedAmount / campaign.goalAmount) * 100));

  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-6 py-12 lg:px-10">
        <Link href="/campanhas" className="text-sm font-bold text-emerald-700">← Todas as campanhas</Link>
        <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_350px]">
          <article>
            <div className="grid h-[420px] place-items-center rounded-[2rem] bg-[#dce8d9]">
              {campaign.coverImage ? (
                <img src={campaign.coverImage} alt={campaign.title} className="rounded-[2rem] w-full h-full object-cover" />
              ) : (
                <span className="rounded-full bg-white/70 px-4 py-2 text-sm font-semibold text-[#4d645d]">Imagem principal provisória</span>
              )}
            </div>
            <h1 className="mt-8 text-4xl font-bold">{campaign.title}</h1>
            <p className="mt-5 text-lg leading-8 text-[#60716b]">{campaign.description}</p>
            <h2 className="mt-10 text-2xl font-bold">Nossa história</h2>
            <p className="mt-4 leading-8 text-[#60716b]">Este texto é provisório e será substituído pelo conteúdo completo cadastrado no painel administrativo. Ele demonstra a estrutura de história, atualizações e transparência da campanha.</p>
          </article>
          <aside className="h-fit rounded-[1.5rem] border border-emerald-950/10 bg-white p-6 lg:sticky lg:top-28">
            <p className="text-3xl font-bold">{currency.format(campaign.netRaisedAmount)}</p>
            <p className="mt-1 text-sm text-[#60716b]">
              estimativa líquida de uma meta de {currency.format(campaign.goalAmount)}
            </p>
            <p className="mt-3 text-xs leading-5 text-[#60716b]">
              Para esta estimativa, os primeiros R$ 500 são considerados integralmente. Sobre o excedente, 30% é reservado para tributos e custos operacionais da plataforma, incluindo manutenção, marketing e equipe.
            </p>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#e8ede7]">
              <div className="h-full rounded-full bg-[#ef8e61]" style={{ width: `${progress}%` }} />
            </div>
            <Link href={`/campanhas/${slug}/doar`} className="mt-6 block w-full rounded-full bg-[#ef8e61] px-5 py-4 font-bold text-white text-center transition hover:bg-[#df7d50]">
              Fazer uma doação
            </Link>
            <p className="mt-4 text-center text-xs leading-5 text-[#60716b]">Checkout seguro fornecido pelo intermediador de pagamentos.</p>
          </aside>
        </div>
      </main>
      <Footer />
    </>
  );
}
