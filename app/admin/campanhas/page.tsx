import Link from "next/link";
import { CampaignService } from "@/lib/services/campaign-service";
import { repositories } from "@/lib/repositories";
import CampaignsTable from "@/components/admin/campaigns-table";
import { PageToast } from "@/components/ui/page-toast";
import { AdminPagination, ADMIN_PAGE_SIZE } from "@/components/admin/pagination";

export const dynamic = "force-dynamic";

export default async function CampaignsPage({ searchParams }: { searchParams: Promise<{ success?: string; page?: string }> }) {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const campaignService = new CampaignService(repositories.campaigns);
  const rows = await campaignService.list({ limit: ADMIN_PAGE_SIZE + 1, offset: (page - 1) * ADMIN_PAGE_SIZE });
  const hasNext = rows.length > ADMIN_PAGE_SIZE;
  const campaigns = rows.slice(0, ADMIN_PAGE_SIZE);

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
      <AdminPagination page={page} hasNext={hasNext} basePath="/admin/campanhas" />
      <PageToast success={params.success} />
    </div>
  );
}
