import Link from "next/link";
import { notFound } from "next/navigation";
import { repositories } from "@/lib/repositories";
import { ArticleForm } from "@/components/admin/article-form";

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const article = await repositories.articles.findById(id);
  if (!article) notFound();

  return (
    <div className="p-6 lg:p-10">
      <div className="mb-6 flex items-center gap-2">
        <Link href="/admin/artigos" className="text-sm font-bold text-emerald-700 hover:underline">
          ← Artigos
        </Link>
        <h1 className="text-2xl font-bold">Editar artigo</h1>
      </div>

      <div className="rounded-2xl border border-emerald-950/10 bg-white p-6 lg:p-10 max-w-3xl">
        <ArticleForm articleId={id} initialData={article} />
      </div>
    </div>
  );
}
