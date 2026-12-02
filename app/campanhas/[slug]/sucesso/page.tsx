import Link from "next/link";
import { notFound } from "next/navigation";
import { repositories } from "@/lib/repositories";
import { CampaignService } from "@/lib/services/campaign-service";

export const dynamic = "force-dynamic";

export default async function SuccessPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const campaignService = new CampaignService(repositories.campaigns);
  const campaign = await campaignService.findPublishedBySlug(slug);

  if (!campaign) notFound();

  return (
    <div className="p-6 lg:p-10">
      <div className="max-w-2xl mx-auto text-center">
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center">
            <span className="text-emerald-600 font-bold text-xl">✓</span>
          </div>
          <h1 className="text-2xl font-bold">Doação iniciada</h1>
        </div>

        <p className="text-lg text-[#60716b] mb-6">
          Sua doação para a campanha <strong>{campaign.title}</strong> foi encaminhada ao intermediador de pagamentos.
        </p>

        <div className="rounded-2xl border border-emerald-950/10 bg-[#f7f8f5] p-6 mb-8">
          <h3 className="text-lg font-bold mb-3">O que acontece agora?</h3>
          <ul className="text-left text-sm text-[#60716b] space-y-3">
            <li className="flex items-start gap-3">
              <span className="mt-1 text-emerald-600">1</span>
              <span>Complete o pagamento via Pix ou cartão no checkout do Asaas.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1 text-emerald-600">2</span>
              <span>Após a confirmação, sua doação será contabilizada na campanha.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1 text-emerald-600">3</span>
              <span>O dinheiro vai direto para a conta do Asaas do proprietário do projeto.</span>
            </li>
          </ul>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href={`/campanhas/${slug}`}
            className="flex-1 sm:w-auto rounded-full bg-[#18332c] px-6 py-3 font-bold text-white transition hover:bg-[#25483f]"
          >
            Voltar para a campanha
          </Link>
          <Link
            href="/campanhas"
            className="flex-1 sm:w-auto rounded-full border border-emerald-950/15 px-6 py-3 font-bold text-[#60716b] transition hover:bg-[#f7f8f5]"
          >
            Ver outras campanhas
          </Link>
        </div>

        <p className="mt-8 text-xs text-[#60716b]">
          O status da doação é atualizado automaticamente pelo webhook do Asaas. Se o pagamento não for confirmado, entre em contato pelo canal de suporte.
        </p>
      </div>
    </div>
  );
}
