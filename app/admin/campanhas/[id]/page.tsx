import Link from "next/link";
import { notFound } from "next/navigation";
import { repositories } from "@/lib/repositories";
import { CampaignForm } from "@/components/admin/campaign-form";

export default async function EditCampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const campaign = await repositories.campaigns.findById(id);
  if (!campaign) notFound();

  return (
    <div className="p-6 lg:p-10">
      <div className="mb-6 flex items-center gap-2">
        <Link href="/admin/campanhas" className="text-sm font-bold text-emerald-700 hover:underline">
          ← Campanhas
        </Link>
        <h1 className="text-2xl font-bold">Editar campanha</h1>
      </div>

      <div className="rounded-2xl border border-emerald-950/10 bg-white p-6 lg:p-10 max-w-2xl">
        <CampaignForm campaignId={id} initialData={campaign} />
      </div>
    </div>
  );
}
