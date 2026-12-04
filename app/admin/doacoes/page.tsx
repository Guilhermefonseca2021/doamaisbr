import Link from "next/link";
import { z } from "zod";
import { repositories } from "@/lib/repositories";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;
const cursorSchema = z.object({
  createdAt: z.string().datetime({ offset: true }),
  id: z.string().uuid(),
});

type DonationsPageProps = {
  searchParams: Promise<{
    page?: string | string[];
    cursor?: string | string[];
    direction?: string | string[];
  }>;
};

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parsePageNumber(value: string | undefined): number {
  if (!value || !/^[1-9]\d{0,6}$/.test(value)) return 1;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : 1;
}

function parseCursor(value: string | undefined) {
  if (!value) return null;
  const separator = value.lastIndexOf("~");
  if (separator <= 0) return null;
  const parsed = cursorSchema.safeParse({
    createdAt: value.slice(0, separator),
    id: value.slice(separator + 1),
  });
  return parsed.success ? parsed.data : null;
}

function pageHref(
  page: number,
  cursor: { createdAt: string; id: string },
  direction: "next" | "previous",
): string {
  const params = new URLSearchParams({
    page: String(page),
    cursor: `${cursor.createdAt}~${cursor.id}`,
    direction,
  });
  return `/admin/doacoes?${params.toString()}`;
}

export default async function DonationsPage({ searchParams }: DonationsPageProps) {
  const query = await searchParams;
  const cursor = parseCursor(firstValue(query.cursor));
  const page = cursor ? parsePageNumber(firstValue(query.page)) : 1;
  const direction = cursor && firstValue(query.direction) === "previous" ? "previous" : "next";
  const historyPage = await repositories.donations.listHistoryPage({
    limit: PAGE_SIZE,
    cursor,
    direction,
  });
  const donations = historyPage.donations;
  const hasPreviousPage = page > 1 && donations.length > 0;
  const hasNextPage = (direction === "previous" || historyPage.hasMore) && donations.length > 0;
  const previousHref = hasPreviousPage && donations[0]
    ? pageHref(page - 1, donations[0], "previous")
    : null;
  const nextHref = hasNextPage && donations[donations.length - 1]
    ? pageHref(page + 1, donations[donations.length - 1], "next")
    : null;

  return (
    <div className="p-6 lg:p-10">
      <h1 className="text-2xl font-bold mb-6">Doações</h1>

      <p className="mb-6 text-sm text-[#60716b]">
        Histórico paginado em grupos de 25. O status financeiro é atualizado após a confirmação dos webhooks do Asaas e não pode ser alterado manualmente.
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
                  {page === 1 ? "Nenhuma doação registrada." : "Não há mais registros nesta página. Volte para a página anterior."}
                </td>
              </tr>
            ) : (
              donations.map((d) => (
                <tr key={d.id} className="hover:bg-[#f7f8f5]/50 transition">
                  <td className="px-6 py-4">{d.donorName ?? "Não informado"}</td>
                  <td className="px-6 py-4 text-[#60716b]">{d.donorEmail ?? "-"}</td>
                  <td className="px-6 py-4">{d.campaignId ?? "Campanha removida"}</td>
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

      <nav
        aria-label="Paginação do histórico de pagamentos"
        className="mt-5 flex items-center justify-between gap-4"
      >
        {previousHref ? (
          <Link
            href={previousHref}
            rel="prev"
            className="rounded-full border border-emerald-950/15 px-5 py-3 text-sm font-semibold text-[#18332c] hover:bg-white"
          >
            Anterior
          </Link>
        ) : (
          <span aria-disabled="true" className="rounded-full border border-emerald-950/10 px-5 py-3 text-sm text-[#9aa7a2]">
            Anterior
          </span>
        )}

        <p aria-live="polite" className="text-sm text-[#60716b]">
          Página {page} · {PAGE_SIZE} por página
        </p>

        {nextHref ? (
          <Link
            href={nextHref}
            rel="next"
            className="rounded-full border border-emerald-950/15 px-5 py-3 text-sm font-semibold text-[#18332c] hover:bg-white"
          >
            Próxima
          </Link>
        ) : (
          <span aria-disabled="true" className="rounded-full border border-emerald-950/10 px-5 py-3 text-sm text-[#9aa7a2]">
            Próxima
          </span>
        )}
      </nav>
    </div>
  );
}
