import type { ArticleRepository } from "@/lib/repositories/contracts";

export class ArticleService {
  constructor(private readonly articles: ArticleRepository) {}

  list(options?: { limit?: number; offset?: number }) {
    return this.articles.list(options);
  }

  listPublished() {
    return this.articles.list({ status: "PUBLISHED" });
  }

  findPublishedBySlug(slug: string) {
    return this.articles.findBySlug(slug);
  }

  async create(input: Parameters<ArticleRepository["create"]>[0]) {
    if (!input.title.trim()) throw new Error("O título do artigo é obrigatório.");
    if (!input.slug.trim()) throw new Error("O slug do artigo é obrigatório.");
    return this.articles.create(input);
  }

  async update(id: string, input: Parameters<ArticleRepository["update"]>[1]) {
    if (input.title !== undefined && !input.title.trim()) throw new Error("O título do artigo é obrigatório.");
    if (input.slug !== undefined && !input.slug.trim()) throw new Error("O slug do artigo é obrigatório.");
    return this.articles.update(id, input);
  }

  async delete(id: string) {
    return this.articles.delete(id);
  }
}
