import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { ArticleCard } from "@/components/article-card";
import { ArticleService } from "@/lib/services/article-service";
import { repositories } from "@/lib/repositories";

export const metadata: Metadata = { title: "Artigos" };
export const dynamic = "force-dynamic";

export default async function ArticlesPage() {
  const articleService = new ArticleService(repositories.articles);
  const articles = await articleService.listPublished();
  return (
    <>
      <Header />
      <main className="mx-auto min-h-[70vh] max-w-7xl px-6 py-14 lg:px-10">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">
          Histórias e novidades
        </p>
        <h1 className="mt-3 text-4xl font-bold">Artigos</h1>
        <p className="mt-4 max-w-2xl leading-7 text-[#60716b]">
          Acompanhe nossas notícias, atualizações e histórias sobre como a solidariedade
          está transformando vidas.
        </p>
        <div className="mt-9 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
