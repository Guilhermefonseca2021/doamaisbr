import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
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
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-emerald-700">Histórias e novidades</p>
        <h1 className="mt-3 text-4xl font-bold">Artigos</h1>
        <div className="mt-9 grid gap-6 md:grid-cols-2">
          {articles.map((article) => (
            <article key={article.title} className="rounded-[1.5rem] border border-emerald-950/10 bg-white p-6">
              <time className="text-sm text-[#60716b]">{article.publishedAt ? new Intl.DateTimeFormat("pt-BR").format(new Date(article.publishedAt)) : ""}</time>
              <h2 className="mt-3 text-2xl font-bold">{article.title}</h2>
              <p className="mt-3 leading-7 text-[#60716b]">{article.excerpt}</p>
              <Link href={`/artigos/${article.slug}`} className="mt-5 inline-block font-bold text-emerald-700">
                Ler artigo
              </Link>
            </article>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
