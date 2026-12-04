import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CampaignCard } from "@/components/campaign-card";
import { CampaignService } from "@/lib/services/campaign-service";
import { repositories } from "@/lib/repositories";

export const metadata: Metadata = { title: "Campanhas" };
export const dynamic = "force-dynamic";

export default async function CampaignsPage() {
  const campaignService = new CampaignService(repositories.campaigns);
  const campaigns = await campaignService.listPublished();

  return (
    <>
      <Header />
      <main className="mx-auto min-h-[70vh] max-w-7xl px-6 py-14 lg:px-10">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">Doe com propósito</p>
        <h1 className="mt-3 text-4xl font-bold">Campanhas publicadas</h1>
        <p className="mt-4 max-w-2xl leading-7 text-[#60716b]">Escolha uma causa e acompanhe a estimativa líquida de arrecadação, calculada após a reserva informada para custos operacionais.</p>
        <div className="mt-9 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {campaigns.map((campaign) => <CampaignCard key={campaign.id} campaign={campaign} />)}
        </div>
      </main>
      <Footer />
    </>
  );
}
