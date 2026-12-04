import Link from "next/link";
import type { Campaign } from "@/types/domain";

export function CampaignCard({ campaign }: { campaign: Campaign }) {
  const progress = Math.min(100, Math.round((campaign.netRaisedAmount / campaign.goalAmount) * 100));
  const formatCurrency = (value: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

  return (
    <article className="overflow-hidden rounded-[1.5rem] border border-emerald-950/10 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="grid h-52 place-items-center bg-[#dce8d9]">
        {campaign.coverImage ? (
          <img src={campaign.coverImage} alt={campaign.title} className="w-full h-full object-cover" />
        ) : (
          <span className="rounded-full bg-white/70 px-4 py-2 text-sm font-semibold text-[#4d645d]">Imagem da campanha</span>
        )}
      </div>
      <div className="p-6">
        <h3 className="text-xl font-bold">{campaign.title}</h3>
        <p className="mt-3 min-h-12 text-sm leading-6 text-[#60716b]">{campaign.description}</p>
        <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#e8ede7]">
          <div className="h-full rounded-full bg-[#ef8e61]" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-3 flex justify-between text-sm">
          <span><strong>{formatCurrency(campaign.netRaisedAmount)}</strong> líquido estimado</span>
          <span className="font-bold">{progress}%</span>
        </div>
        <p className="mt-2 text-xs leading-5 text-[#60716b]">
          Estimativa líquida: 100% dos primeiros R$ 500; depois, 30% do excedente é reservado para tributos e custos operacionais.
        </p>
        <Link href={`/campanhas/${campaign.slug}`} className="mt-5 block w-full rounded-full border border-[#18332c]/15 py-3 text-center font-bold transition hover:bg-[#18332c] hover:text-white">
          Conhecer campanha
        </Link>
      </div>
    </article>
  );
}
