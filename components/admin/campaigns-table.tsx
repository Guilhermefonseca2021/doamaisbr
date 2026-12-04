"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { Campaign } from "@/types/domain";
import {
  deleteCampaignById,
  deleteCampaignsBulkFormAction,
  toggleCampaignFeaturedFormAction,
  toggleCampaignStatusFormAction,
} from "@/lib/actions/campaigns";
import { DeleteConfirmationDialog } from "@/components/admin/delete-confirmation-dialog";

type CampaignsTableProps = {
  campaigns: Campaign[];
};

export default function CampaignsTable({ campaigns }: CampaignsTableProps) {
  const [campaignToDelete, setCampaignToDelete] = useState<{ id: string; title: string } | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState<boolean>(false);
  const [bulkPending, setBulkPending] = useState<{ count: number } | null>(null);
  const bulkFormRef = useRef<HTMLFormElement>(null);

  const toggleSelection = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedIds.size === campaigns.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(campaigns.map((c) => c.id)));
    }
  };

  const handleBulkDelete = () => {
    const ids = Array.from(selectedIds);
    setBulkPending({ count: ids.length });
  };

  const confirmBulkDelete = async (_id: string) => {
    void _id;
    if (!bulkPending) return { success: true as const, message: "" };
    setBulkDeleting(true);
    bulkFormRef.current?.requestSubmit();
    setBulkDeleting(false);
    setBulkPending(null);
    setSelectedIds(new Set());
    return { success: true as const, message: `${bulkPending.count} campanha(s) excluída(s) com sucesso.` };
  };

  const handleSingleDelete = (id: string, title: string) => {
    setCampaignToDelete({ id, title });
  };

  return (
    <div className="rounded-2xl border border-emerald-950/10 bg-white overflow-hidden">
      {campaigns.length > 0 && (
        <div className="px-6 py-4 border-b border-emerald-950/10 bg-[#f7f8f5] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={selectedIds.size === campaigns.length && campaigns.length > 0}
              onChange={toggleAll}
              className="rounded border-emerald-950/15 text-emerald-600 focus:ring-emerald-500"
            />
            <span className="text-sm font-semibold text-[#60716b]">Selecionar todas</span>
          </div>
          <form ref={bulkFormRef} action={deleteCampaignsBulkFormAction}>
            <input type="hidden" name="ids" value={Array.from(selectedIds).join(",")} />
            <button
              type="button"
              onClick={handleBulkDelete}
              disabled={selectedIds.size === 0 || bulkDeleting}
              className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                selectedIds.size === 0
                  ? "bg-[#e8ede7] text-[#60716b] cursor-not-allowed"
                  : "bg-red-100 text-red-700 hover:bg-red-200"
              } ${bulkDeleting ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              {bulkDeleting ? "Excluindo..." : `Excluir ${selectedIds.size} selecionada(s)`}
            </button>
          </form>
        </div>
      )}
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-emerald-950/10 bg-[#eef1ec]">
            {campaigns.length > 0 && (
              <th className="px-6 py-3 w-12">
                <input
                  type="checkbox"
                  checked={selectedIds.size === campaigns.length && campaigns.length > 0}
                  onChange={toggleAll}
                  className="rounded border-emerald-950/15 text-emerald-600 focus:ring-emerald-500"
                />
              </th>
            )}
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
              <td colSpan={7} className="px-6 py-8 text-center text-[#60716b]">
                Nenhuma campanha cadastrada.
              </td>
            </tr>
          ) : (
            campaigns.map((campaign) => (
              <tr key={campaign.id} className="hover:bg-[#f7f8f5]/50 transition">
                <td className="px-6 py-4 w-12">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(campaign.id)}
                    onChange={() => toggleSelection(campaign.id)}
                    className="rounded border-emerald-950/15 text-emerald-600 focus:ring-emerald-500"
                  />
                </td>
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
                    <button
                      type="button"
                      onClick={() => handleSingleDelete(campaign.id, campaign.title)}
                      className="rounded-lg bg-red-100 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                    >
                      Excluir
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      {bulkPending && (
        <DeleteConfirmationDialog
          item={{ id: "bulk", title: `${bulkPending.count} campanha(s)` }}
          itemType="campanha"
          onClose={() => setBulkPending(null)}
          onDelete={confirmBulkDelete}
        />
      )}
      <DeleteConfirmationDialog
        item={campaignToDelete}
        itemType="campanha"
        onClose={() => setCampaignToDelete(null)}
        onDelete={deleteCampaignById}
      />
    </div>
  );
}
