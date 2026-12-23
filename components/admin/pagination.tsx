import Link from "next/link";

export const ADMIN_PAGE_SIZE = 25;

export function AdminPagination({
  page,
  hasNext,
  basePath,
}: {
  page: number;
  hasNext: boolean;
  basePath: string;
}) {
  if (page <= 1 && !hasNext) return null;
  return (
    <div className="mt-6 flex items-center justify-between">
      {page > 1 ? (
        <Link
          href={`${basePath}?page=${page - 1}`}
          className="rounded-full border border-emerald-950/15 px-5 py-2 text-sm font-bold transition hover:bg-[#f7f8f5]"
        >
          ← Anterior
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm font-semibold text-[#60716b]">Página {page}</span>
      {hasNext ? (
        <Link
          href={`${basePath}?page=${page + 1}`}
          className="rounded-full border border-emerald-950/15 px-5 py-2 text-sm font-bold transition hover:bg-[#f7f8f5]"
        >
          Próxima →
        </Link>
      ) : (
        <span />
      )}
    </div>
  );
}
