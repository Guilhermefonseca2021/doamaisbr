import { repositories } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export default async function DonationsPage() {
  const donations = await repositories.donations.list();

  return (
    <div className="p-6 lg:p-10">
      <h1 className="text-2xl font-bold mb-6">Doações</h1>

      <p className="mb-6 text-sm text-[#60716b]">
        Apenas visualização. O status financeiro é atualizado automaticamente pelos webhooks do Asaas e não pode ser alterado manualmente.
      </p>

      <div className="rounded-2xl border border-emerald-950/10 bg-white overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-emerald-950/10 bg-[#eef1ec]">
              <th className="px-6 py-3 font-semibold text-[#60716b]">Doador</th>
              <th className="px-6 py-3 font-semibold text-[#60716b]">E-mail</th>
              <th className="px-6 py-3 font-semibold text-[#60716b]">Campanha</th>
              <th className="px-6 py-3 font-semibold text-[#60716b]">Valor</th>
              <th className="px-6 py-3 font-semibold text-[#60716b]">Método</th>
              <th className="px-6 py-3 font-semibold text-[#60716b]">Status</th>
              <th className="px-6 py-3 font-semibold text-[#60716b]">Data</th>
              <th className="px-6 py-3 font-semibold text-[#60716b]">Transação Asaas</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-950/10">
            {donations.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-6 py-8 text-center text-[#60716b]">
                  Nenhuma doação registrada.
                </td>
              </tr>
            ) : (
              donations.map((d) => (
                <tr key={d.id} className="hover:bg-[#f7f8f5]/50 transition">
                  <td className="px-6 py-4">{d.donorName ?? "Não informado"}</td>
                  <td className="px-6 py-4 text-[#60716b]">{d.donorEmail ?? "-"}</td>
                  <td className="px-6 py-4">{d.campaignId}</td>
                  <td className="px-6 py-4 font-medium">
                    {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(d.amount))}
                  </td>
                  <td className="px-6 py-4">{d.paymentMethod}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                        d.paymentStatus === "CONFIRMED" || d.paymentStatus === "RECEIVED"
                          ? "bg-emerald-100 text-emerald-700"
                          : d.paymentStatus === "PENDING"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {d.paymentStatus}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-[#60716b]">{new Date(d.createdAt).toLocaleDateString("pt-BR")}</td>
                  <td className="px-6 py-4 text-[#60716b] text-xs truncate max-w-xs">
                    {d.gatewayCheckoutId ?? d.gatewayPaymentId ?? "-"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
