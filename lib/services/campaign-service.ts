import type { CampaignRepository } from "@/lib/repositories/contracts";

export class CampaignService {
  constructor(private readonly campaigns: CampaignRepository) {}

  list(options?: { limit?: number; offset?: number }) {
    return this.campaigns.list(options);
  }

  listPublished() {
    return this.campaigns.list({ status: "PUBLISHED" });
  }

  findPublishedBySlug(slug: string) {
    return this.campaigns.findBySlug(slug);
  }

  async create(input: Parameters<CampaignRepository["create"]>[0]) {
    if (!input.title.trim()) throw new Error("O título da campanha é obrigatório.");
    if (!input.slug.trim()) throw new Error("O slug da campanha é obrigatório.");
    if (input.goalAmount <= 0) throw new Error("A meta deve ser maior que zero.");
    return this.campaigns.create(input);
  }

  async update(id: string, input: Parameters<CampaignRepository["update"]>[1]) {
    if (input.title !== undefined && !input.title.trim()) throw new Error("O título da campanha é obrigatório.");
    if (input.slug !== undefined && !input.slug.trim()) throw new Error("O slug da campanha é obrigatório.");
    if (input.goalAmount !== undefined && input.goalAmount <= 0) throw new Error("A meta deve ser maior que zero.");
    return this.campaigns.update(id, input);
  }

  async delete(id: string, closedPaymentIds: string[] = []) {
    return this.campaigns.delete(id, closedPaymentIds);
  }
}
