"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { Campaign } from "@/types/domain";
import { toggleCampaignStatusFormAction, toggleCampaignFeaturedFormAction, deleteCampaignFormAction } from "@/lib/actions/campaigns";

type CampaignsTableProps = {
  campaigns: Campaign[];
};

export default function CampaignsTable({ campaigns }: CampaignsTableProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function handleDelete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const id = formData.get("id") as string;
    if (!window.confirm(`Tem certeza que deseja excluir a campanha "${id}"? Esta ação não pode ser desfeita.`)) {
      return;
    }
    setDeletingId(id);
  }

  return (
    <div className="rounded-2xl border border-emerald-950/10 bg-white overflow-hidden">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-emerald-950/10 bg-[#eef1ec]">
            <th className="px-6 py-3 font-semibold text-[#60716b]">Título</th>
            <th className="px-6 py-3 font-semibold text-[#60716b]">Slug</th>
            <th className="px-6 py-3 font-semibold text-[#60716b]">Meta</th>
            <th className="px-6 py-3 font-semibold text-[#60716b]">Status</th>
            <th className="px-6 py-3 font-semibold text-[#60716b]">Destaque</th>
            <th className="px-6 py-3 font-semibold text-[#60716b]">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-emerald-950/10">
          {campaigns.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-6 py-8 text-center text-[#60716b]">
                Nenhuma campanha cadastrada.
              </td>
            </tr>
          ) : (
            campaigns.map((campaign) => (
              <tr key={campaign.id} className="hover:bg-[#f7f8f5]/50 transition">
                <td className="px-6 py-4 font-medium">{campaign.title}</td>
                <td className="px-6 py-4 text-[#60716b]">{campaign.slug}</td>
                <td className="px-6 py-4">
                  {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(campaign.goalAmount)}
                </td>
                <td className="px-6 py-4">
                  <form action={toggleCampaignStatusFormAction}>
                    <input type="hidden" name="id" value={campaign.id} />
                    <input type="hidden" name="status" value={campaign.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED"} />
                    <button
                      type="submit"
                      className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                        campaign.status === "PUBLISHED"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {campaign.status === "PUBLISHED" ? "Publicado" : "Rascunho"}
                    </button>
                  </form>
                </td>
                <td className="px-6 py-4">
                  <form action={toggleCampaignFeaturedFormAction}>
                    <input type="hidden" name="id" value={campaign.id} />
                    <input type="hidden" name="featured" value={(!campaign.featured).toString()} />
                    <button
                      type="submit"
                      className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                        campaign.featured ? "bg-amber-100 text-amber-700" : "bg-[#e8ede7] text-[#60716b]"
                      }`}
                    >
                      {campaign.featured ? "Destaque" : "Normal"}
                    </button>
                  </form>
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-2">
                    <Link href={`/admin/campanhas/${campaign.id}`} className="px-3 py-2 rounded-lg bg-[#18332c] text-xs font-bold text-white hover:bg-[#25483f]">
                      Editar
                    </Link>
                    <form action={deleteCampaignFormAction} onSubmit={handleDelete} className="inline">
                      <input type="hidden" name="id" value={campaign.id} />
                      <button
                        type="submit"
                        disabled={deletingId === campaign.id}
                        className={`px-3 py-2 rounded-lg bg-red-100 text-xs font-bold text-red-700 hover:bg-red-200 transition ${
                          deletingId === campaign.id ? "opacity-50 cursor-not-allowed" : ""
                        }`}
                      >
                        {deletingId === campaign.id ? "Excluindo..." : "Excluir"}
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
