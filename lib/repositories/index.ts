import type {
  ArticleRepository,
  CampaignRepository,
  DonationRepository,
  PaymentEventRepository,
  ProfileRepository,
} from "@/lib/repositories/contracts";
import {
  InMemoryArticleRepository,
  InMemoryCampaignRepository,
  InMemoryDonationRepository,
  InMemoryPaymentEventRepository,
  InMemoryProfileRepository,
} from "@/lib/repositories/adapters/in-memory.repository";
import {
  SupabaseArticleRepository,
  SupabaseCampaignRepository,
  SupabaseDonationRepository,
  SupabasePaymentEventRepository,
  SupabaseProfileRepository,
} from "@/lib/repositories/adapters/supabase.repository";

export type RepositoryBundle = {
  campaigns: CampaignRepository;
  articles: ArticleRepository;
  donations: DonationRepository;
  paymentEvents: PaymentEventRepository;
  profiles: ProfileRepository;
};

export function createRepositories(): RepositoryBundle {
  const provider = process.env.PERSISTENCE_PROVIDER ?? "memory";

  if (provider === "memory") {
    return {
      campaigns: new InMemoryCampaignRepository(),
      articles: new InMemoryArticleRepository(),
      donations: new InMemoryDonationRepository(),
      paymentEvents: new InMemoryPaymentEventRepository(),
      profiles: new InMemoryProfileRepository(),
    };
  }

  if (provider === "supabase") {
    return {
      campaigns: new SupabaseCampaignRepository(),
      articles: new SupabaseArticleRepository(),
      donations: new SupabaseDonationRepository(),
      paymentEvents: new SupabasePaymentEventRepository(),
      profiles: new SupabaseProfileRepository(),
    };
  }

  throw new Error(
    `PERSISTENCE_PROVIDER="${provider}" ainda não possui adapter implementado. Use "memory" até configurar o adapter desejado.`,
  );
}

export const repositories = createRepositories();
