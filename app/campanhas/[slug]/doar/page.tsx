import Link from "next/link";
import { notFound } from "next/navigation";
import { repositories } from "@/lib/repositories";
import { CampaignService } from "@/lib/services/campaign-service";
import { DonationForm } from "@/components/donation-form";

export const dynamic = "force-dynamic";

export default async function DonatePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const campaignService = new CampaignService(repositories.campaigns);
  const campaign = await campaignService.findPublishedBySlug(slug);

  if (!campaign) notFound();

  return (
    <div className="p-6 lg:p-10">
      <div className="max-w-3xl mx-auto">
        <LinkBack slug={slug} />
        <DonationForm
          campaignId={campaign.id}
          campaignSlug={campaign.slug}
          campaignTitle={campaign.title}
        />
      </div>
    </div>
  );
}

function LinkBack({ slug }: { slug: string }) {
  return (
    <div className="mb-6">
      <Link href={`/campanhas/${slug}`} className="text-sm font-bold text-emerald-700 hover:underline inline-flex items-center gap-1">
        ← ← Todas as campanhas
      </Link>
    </div>
  );
}
