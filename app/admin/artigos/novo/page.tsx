import Link from "next/link";
import { ArticleForm } from "@/components/admin/article-form";

export default function NewArticlePage() {
  return (
    <div className="p-6 lg:p-10">
      <div className="mb-6 flex items-center gap-2">
        <Link href="/admin/artigos" className="text-sm font-bold text-emerald-700 hover:underline">
          ← Artigos
        </Link>
        <h1 className="text-2xl font-bold">Novo artigo</h1>
      </div>

      <div className="rounded-2xl border border-emerald-950/10 bg-white p-6 lg:p-10 max-w-3xl">
        <ArticleForm />
      </div>
    </div>
  );
}
