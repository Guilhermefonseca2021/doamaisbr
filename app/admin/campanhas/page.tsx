import Link from "next/link";
import { CampaignService } from "@/lib/services/campaign-service";
import { repositories } from "@/lib/repositories";
import CampaignsTable from "@/components/admin/campaigns-table";
import { PageToast } from "@/components/ui/page-toast";

export const dynamic = "force-dynamic";

export default async function CampaignsPage({ searchParams }: { searchParams: { success?: string } }) {
  const campaignService = new CampaignService(repositories.campaigns);
  const campaigns = await campaignService.list();

  return (
    <div className="p-6 lg:p-10">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Campanhas</h1>
        <Link
          href="/admin/campanhas/novo"
          className="rounded-full bg-[#18332c] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#25483f]"
        >
          Nova campanha
        </Link>
      </div>

      <CampaignsTable campaigns={campaigns} />
      <PageToast success={searchParams.success} />
    </div>
  );
}
