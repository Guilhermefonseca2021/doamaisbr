import type { Metadata } from "next";
import { CampaignService } from "@/lib/services/campaign-service";
import { repositories } from "@/lib/repositories";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const campaignService = new CampaignService(repositories.campaigns);
  const donations = await repositories.donations.list();

  const campaigns = await campaignService.listPublished();
  const allCampaigns = await repositories.campaigns.list();

  const totalRaised = donations
    .filter((d) => d.paymentStatus === "CONFIRMED" || d.paymentStatus === "RECEIVED")
    .reduce((acc, d) => acc + Number(d.amount), 0);
  const pendingDonations = donations.filter((d) => d.paymentStatus === "PENDING").length;
  const confirmedDonations = donations.filter(
    (d) => d.paymentStatus === "CONFIRMED" || d.paymentStatus === "RECEIVED"
  ).length;
  const publishedCampaigns = allCampaigns.filter((c) => c.status === "PUBLISHED").length;

  const lastDonations = donations.slice(0, 5);

  return (
    <div className="p-6 lg:p-10">
      <header className="border-b border-emerald-950/10 bg-white px-6 py-5 lg:px-10">
        <h1 className="text-2xl font-bold text-[#18332c]">Dashboard</h1>
      </header>

      <div className="p-6 lg:p-10">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Total arrecadado", new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(totalRaised)],
            ["Doações confirmadas", confirmedDonations],
            ["Pendentes", pendingDonations],
            ["Campanhas publicadas", publishedCampaigns],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-emerald-950/10 bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold text-[#60716b]">{label}</p>
              <p className="mt-2 text-2xl font-bold text-[#18332c]">{value}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#18332c] mb-4">Últimas doações</h2>
            <div className="overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-emerald-950/10 bg-[#f7f8f5]">
                    <th className="pb-3 font-semibold text-[#60716b]">Doador</th>
                    <th className="pb-3 font-semibold text-[#60716b]">Campanha</th>
                    <th className="pb-3 font-semibold text-[#60716b]">Valor</th>
                    <th className="pb-3 font-semibold text-[#60716b]">Status</th>
                    <th className="pb-3 font-semibold text-[#60716b]">Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-950/10">
                  {lastDonations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-[#60716b]">Nenhuma doação registrada.</td>
                    </tr>
                  ) : (
                    lastDonations.map((d) => (
                      <tr key={d.id} className="hover:bg-[#f7f8f5] transition">
                        <td className="py-3 font-medium text-[#18332c]">{d.donorName ?? "Não informado"}</td>
                        <td className="py-3 text-[#60716b]">{d.campaignId}</td>
                        <td className="py-3 font-medium text-[#18332c]">
                          {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(d.amount)}
                        </td>
                        <td className="py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                              d.paymentStatus === "CONFIRMED" || d.paymentStatus === "RECEIVED"
                                ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                                : d.paymentStatus === "PENDING"
                                ? "bg-amber-100 text-amber-700 border border-amber-200"
                                : "bg-red-100 text-red-700 border border-red-200"
                            }`}
                          >
                            {d.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3 text-[#60716b]">{new Date(d.createdAt).toLocaleDateString("pt-BR")}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl border border-emerald-950/10 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#18332c] mb-4">Campanhas recentes</h2>
            <div className="space-y-3">
              {campaigns.slice(0, 5).map((c) => (
                <div key={c.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-[#f7f8f5] transition cursor-pointer group">
                  <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center">
                    <span className="text-xs font-bold text-emerald-700">{c.title.charAt(0)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate text-[#18332c]">{c.title}</p>
                    <p className="text-xs text-[#60716b] truncate">{c.status === "PUBLISHED" ? "Publicada" : "Rascunho"}</p>
                  </div>
                  <span className="text-sm font-bold text-emerald-700">Ver →</span>
                </div>
              ))}
              {campaigns.length === 0 && (
                <p className="text-center py-4 text-[#60716b]">Nenhuma campanha publicada.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
