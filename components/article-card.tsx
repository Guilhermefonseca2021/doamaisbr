import Link from "next/link";
import type { Article } from "@/types/domain";

export function ArticleCard({ article }: { article: Article }) {
  return (
    <article className="overflow-hidden rounded-[1.5rem] border border-emerald-950/10 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="grid h-52 place-items-center bg-[#dce8d9]">
        {article.coverImage ? (
          <img src={article.coverImage} alt={article.title} className="w-full h-full object-cover" />
        ) : (
          <span className="rounded-full bg-white/70 px-4 py-2 text-sm font-semibold text-[#4d645d]">
            Imagem do artigo
          </span>
        )}
      </div>
      <div className="p-6">
        <time className="text-sm text-[#60716b]">
          {article.publishedAt ? new Intl.DateTimeFormat("pt-BR").format(new Date(article.publishedAt)) : ""}
        </time>
        <h3 className="mt-3 text-xl font-bold">{article.title}</h3>
        <p className="mt-3 min-h-16 text-sm leading-6 text-[#60716b]">{article.excerpt}</p>
        <Link
          href={`/artigos/${article.slug}`}
          className="mt-5 block w-full rounded-full border border-[#18332c]/15 py-3 text-center font-bold transition hover:bg-[#18332c] hover:text-white"
        >
          Ler artigo
        </Link>
      </div>
    </article>
  );
}
