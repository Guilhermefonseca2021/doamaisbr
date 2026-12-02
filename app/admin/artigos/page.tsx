import Link from "next/link";
import { ArticleService } from "@/lib/services/article-service";
import { repositories } from "@/lib/repositories";
import ArticlesTable from "@/components/admin/articles-table";

export const dynamic = "force-dynamic";

export default async function ArticlesPage() {
  const articleService = new ArticleService(repositories.articles);
  const articles = await articleService.list();

  return (
    <div className="p-6 lg:p-10">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Artigos</h1>
        <Link
          href="/admin/artigos/novo"
          className="rounded-full bg-[#18332c] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#25483f]"
        >
          Novo artigo
        </Link>
      </div>

      <ArticlesTable articles={articles} />
    </div>
  );
}
