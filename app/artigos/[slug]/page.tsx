import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { ArticleService } from "@/lib/services/article-service";
import { repositories } from "@/lib/repositories";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const service = new ArticleService(repositories.articles);
    const article = await service.findPublishedBySlug(slug);
    return { title: article?.title ?? "Artigo não encontrado" };
  } catch {
    return { title: "Artigo" };
  }
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = new ArticleService(repositories.articles);
  const article = await service.findPublishedBySlug(slug);
  if (!article) notFound();

  return (
    <>
      <Header />
      <main className="mx-auto min-h-[70vh] max-w-3xl px-6 py-14 lg:px-10">
        <Link href="/artigos" className="text-sm font-bold text-emerald-700">← Todos os artigos</Link>
        <article className="mt-6">
          <time className="text-sm text-[#60716b]">{article.publishedAt ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "long" }).format(new Date(article.publishedAt)) : ""}</time>
          <h1 className="mt-3 text-4xl font-bold leading-tight">{article.title}</h1>
          <p className="mt-6 text-xl leading-8 text-[#60716b]">{article.excerpt}</p>
          <div className="mt-8 leading-8 text-[#60716b]">
            <p>Conteúdo provisório do artigo. O texto completo, categoria, imagem de capa e informações de publicação serão gerenciados pelo painel administrativo na Fase 3.</p>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
