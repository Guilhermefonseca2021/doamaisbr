import type { Article, Campaign, Donation, Profile } from "@/types/domain";
import type {
  ArticleCreateInput,
  ArticleRepository,
  ArticleUpdateInput,
  CampaignCreateInput,
  CampaignRepository,
  CampaignUpdateInput,
  DonationAttempt,
  DonationAttemptStatus,
  DonationRepository,
  Pagination,
  PaymentEventRepository,
  ProfileRepository,
} from "@/lib/repositories/contracts";

const now = "2026-11-30T17:31:10.333Z";

const campaigns: Campaign[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    slug: "refugio-com-muito-amor",
    title: "Refúgio com muito amor",
    description: "Ajude a garantir alimentação, cuidados veterinários e acolhimento seguro.",
    content: "Conteúdo provisório da campanha.",
    coverImage: null,
    goalAmount: 30000,
    raisedAmount: 18750,
    status: "PUBLISHED",
    featured: true,
    publishedAt: now,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    slug: "escola-da-comunidade",
    title: "Escola da comunidade",
    description: "Materiais escolares e atividades educativas para crianças da região.",
    content: "Conteúdo provisório da campanha.",
    coverImage: null,
    goalAmount: 20000,
    raisedAmount: 8400,
    status: "PUBLISHED",
    featured: true,
    publishedAt: now,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    slug: "alimento-na-mesa",
    title: "Alimento na mesa",
    description: "Cestas básicas para famílias em situação temporária de vulnerabilidade.",
    content: "Conteúdo provisório da campanha.",
    coverImage: null,
    goalAmount: 25000,
    raisedAmount: 16300,
    status: "PUBLISHED",
    featured: true,
    publishedAt: now,
    createdAt: now,
    updatedAt: now,
  },
];

const articles: Article[] = [
  {
    id: "1",
    title: "Como escolher uma causa para apoiar",
    slug: "como-escolher-uma-causa",
    excerpt: "Dicas para conhecer campanhas com responsabilidade e transparência.",
    content: "Conteúdo provisório do artigo.",
    coverImage: null,
    category: "Solidariedade",
    status: "PUBLISHED",
    publishedAt: now,
    createdAt: now,
  },
  {
    id: "2",
    title: "O impacto das doações recorrentes",
    slug: "impacto-das-doacoes-recorrentes",
    excerpt: "Entenda como apoio contínuo ajuda organizações a planejar ações.",
    content: "Conteúdo provisório do artigo.",
    coverImage: null,
    category: "Impacto",
    status: "PUBLISHED",
    publishedAt: now,
    createdAt: now,
  },
];

const donations: Donation[] = [];
type InMemoryDonationAttempt = {
  idempotencyKey: string;
  requestFingerprint: string;
  donationId: string;
  campaignId: string;
  donorName: string | null;
  donorEmail: string | null;
  amount: number;
  paymentMethod: Donation["paymentMethod"];
  attemptStatus: DonationAttemptStatus;
  paymentStatus: Donation["paymentStatus"];
  checkoutId: string | null;
  checkoutUrl: string | null;
  paymentId: string | null;
  paidAt: string | null;
  refundedAmount: number;
};
const donationAttemptsByKey = new Map<string, InMemoryDonationAttempt>();
const donationAttemptsById = new Map<string, InMemoryDonationAttempt>();
const profiles: Profile[] = [];
const paymentEvents: Array<{
  id: string;
  gateway: string;
  eventId: string;
  eventType: string;
  donationId: string | null;
  processedAt: string | null;
  createdAt: string;
}> = [];
const donationRateLimits = new Map<string, { startedAt: number; count: number }>();

function paymentStatusForEvent(eventType: string): Donation["paymentStatus"] | null {
  const statuses: Record<string, Donation["paymentStatus"]> = {
    CHECKOUT_CREATED: "PENDING",
    CHECKOUT_PAID: "RECEIVED",
    CHECKOUT_CANCELED: "CANCELLED",
    CHECKOUT_EXPIRED: "EXPIRED",
    PAYMENT_CREATED: "PENDING",
    PAYMENT_AWAITING_RISK_ANALYSIS: "PENDING",
    PAYMENT_CONFIRMED: "CONFIRMED",
    PAYMENT_RECEIVED: "RECEIVED",
    PAYMENT_OVERDUE: "OVERDUE",
    PAYMENT_PARTIALLY_REFUNDED: "PARTIALLY_REFUNDED",
    PAYMENT_REFUNDED: "REFUNDED",
    PAYMENT_DELETED: "CANCELLED",
    PAYMENT_CREDIT_CARD_CAPTURE_REFUSED: "CANCELLED",
    PAYMENT_REPROVED_BY_RISK_ANALYSIS: "CANCELLED",
    PAYMENT_RESTORED: "PENDING",
    PAYMENT_RECEIVED_IN_CASH_UNDONE: "CANCELLED",
  };
  return statuses[eventType] ?? null;
}

function transitionPaymentStatus(
  current: Donation["paymentStatus"],
  next: Donation["paymentStatus"],
): Donation["paymentStatus"] {
  if (current === "REFUNDED") return current;
  if (next === "REFUNDED") return next;
  if (current === "PARTIALLY_REFUNDED") return current;
  if (next === "PARTIALLY_REFUNDED") return next;
  if (current === "RECEIVED") return current;
  if (next === "RECEIVED") return next;
  if (
    current === "CONFIRMED" &&
    ["PENDING", "OVERDUE", "EXPIRED", "CANCELLED"].includes(next)
  ) {
    return current;
  }
  if (next === "CONFIRMED") return next;
  if (
    (current === "CANCELLED" || current === "EXPIRED") &&
    (next === "PENDING" || next === "OVERDUE")
  ) {
    return current;
  }
  return next;
}

function paginate<T>(items: T[], options?: Pagination): T[] {
  const offset = options?.offset ?? 0;
  return items.slice(offset, offset + (options?.limit ?? items.length));
}

export class InMemoryCampaignRepository implements CampaignRepository {
  async list(options?: Pagination & { status?: "DRAFT" | "PUBLISHED" }) {
    const filtered = options?.status ? campaigns.filter((item) => item.status === options.status) : campaigns;
    return paginate(filtered, options);
  }
  async findBySlug(slug: string) {
    return campaigns.find((item) => item.slug === slug) ?? null;
  }
  async findById(id: string) {
    return campaigns.find((item) => item.id === id) ?? null;
  }
  async create(input: CampaignCreateInput) {
    const campaign: Campaign = { ...input, id: crypto.randomUUID(), raisedAmount: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    campaigns.push(campaign);
    return campaign;
  }
  async update(id: string, input: CampaignUpdateInput) {
    const index = campaigns.findIndex((item) => item.id === id);
    if (index === -1) throw new Error("Campanha não encontrada.");
    campaigns[index] = { ...campaigns[index], ...input, updatedAt: new Date().toISOString() };
    return campaigns[index];
  }
  async delete(id: string) {
    const index = campaigns.findIndex((item) => item.id === id);
    if (index !== -1) campaigns.splice(index, 1);
  }
}

export class InMemoryArticleRepository implements ArticleRepository {
  async list(options?: Pagination & { status?: "DRAFT" | "PUBLISHED" }) {
    const filtered = options?.status ? articles.filter((item) => item.status === options.status) : articles;
    return paginate(filtered, options);
  }
  async findBySlug(slug: string) {
    return articles.find((item) => item.slug === slug) ?? null;
  }
  async findById(id: string) {
    return articles.find((item) => item.id === id) ?? null;
  }
  async create(input: ArticleCreateInput) {
    const article: Article = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    articles.push(article);
    return article;
  }
  async update(id: string, input: ArticleUpdateInput) {
    const index = articles.findIndex((item) => item.id === id);
    if (index === -1) throw new Error("Artigo não encontrado.");
    articles[index] = { ...articles[index], ...input };
    return articles[index];
  }
  async delete(id: string) {
    const index = articles.findIndex((item) => item.id === id);
    if (index !== -1) articles.splice(index, 1);
  }
}

export class InMemoryDonationRepository implements DonationRepository {
  async list(options?: Pagination) { return paginate(donations, options); }
  async findById(id: string) { return donations.find((item) => item.id === id) ?? null; }
  async findAttemptByIdempotencyKey(idempotencyKey: string) {
    const stored = donationAttemptsByKey.get(idempotencyKey);
    if (!stored) return null;

    return {
      paymentMethod: stored.paymentMethod,
      attempt: this.toDonationAttempt(stored, false),
    };
  }

  async findAttemptById(id: string) {
    const stored = donationAttemptsById.get(id);
    if (!stored) return null;
    return {
      paymentMethod: stored.paymentMethod,
      attempt: this.toDonationAttempt(stored, false),
    };
  }

  async consumeRateLimit(identityHash: string, limit: number) {
    const now = Date.now();
    const bucket = donationRateLimits.get(identityHash);
    if (!bucket || now - bucket.startedAt >= 15 * 60 * 1000) {
      donationRateLimits.set(identityHash, { startedAt: now, count: 1 });
      return true;
    }
    bucket.count += 1;
    return bucket.count <= limit;
  }

  async claimAttempt(input: Parameters<DonationRepository["claimAttempt"]>[0]): Promise<DonationAttempt> {
    const prior = donationAttemptsByKey.get(input.idempotencyKey);

    if (prior) {
      if (prior.requestFingerprint !== input.requestFingerprint) {
        throw new Error("Os dados desta tentativa mudaram. Inicie uma nova tentativa.");
      }

      const claimed = prior.attemptStatus === "REJECTED";
      if (claimed) prior.attemptStatus = "CREATING";
      return this.toDonationAttempt(prior, claimed);
    }

    const attempt: InMemoryDonationAttempt = {
      idempotencyKey: input.idempotencyKey,
      requestFingerprint: input.requestFingerprint,
      donationId: crypto.randomUUID(),
      campaignId: input.campaignId,
      donorName: null,
      donorEmail: null,
      amount: input.amount,
      paymentMethod: input.paymentMethod,
      paymentStatus: "PENDING",
      attemptStatus: "CREATING",
      checkoutId: null,
      checkoutUrl: null,
      paymentId: null,
      paidAt: null,
      refundedAmount: 0,
    };
    donationAttemptsByKey.set(input.idempotencyKey, attempt);
    donationAttemptsById.set(attempt.donationId, attempt);
    return this.toDonationAttempt(attempt, true);
  }

  async finishAttempt(input: {
    donationId: string;
    attemptStatus: Exclude<DonationAttemptStatus, "CREATING">;
    checkoutId?: string | null;
    checkoutUrl?: string | null;
    paymentId?: string | null;
    donorName?: string | null;
    donorEmail?: string | null;
  }) {
    const attempt = donationAttemptsById.get(input.donationId);
    if (!attempt) throw new Error("Tentativa de doação não encontrada.");
    attempt.attemptStatus = input.attemptStatus;
    attempt.checkoutId = input.checkoutId ?? attempt.checkoutId;
    attempt.checkoutUrl = input.checkoutUrl ?? attempt.checkoutUrl;
    attempt.paymentId = input.paymentId ?? attempt.paymentId;

    if (input.attemptStatus === "READY") {
      attempt.donorName = input.donorName ?? attempt.donorName;
      attempt.donorEmail = input.donorEmail ?? attempt.donorEmail;
      this.ensureDonation(attempt);
    }
  }

  private toDonationAttempt(
    attempt: InMemoryDonationAttempt,
    claimed: boolean,
  ): DonationAttempt {
    return {
      donationId: attempt.donationId,
      claimed,
      attemptStatus: attempt.attemptStatus,
      paymentStatus: attempt.paymentStatus,
      checkoutId: attempt.checkoutId,
      checkoutUrl: attempt.checkoutUrl,
      paymentId: attempt.paymentId,
    };
  }

  private ensureDonation(attempt: InMemoryDonationAttempt) {
    const existing = donations.find((item) => item.id === attempt.donationId);
    if (existing) {
      existing.attemptStatus = "READY";
      existing.gatewayCheckoutId = attempt.checkoutId;
      existing.gatewayCheckoutUrl = attempt.checkoutUrl;
      existing.gatewayPaymentId = attempt.paymentId;
      existing.donorName = attempt.donorName;
      existing.donorEmail = attempt.donorEmail;
      return existing;
    }

    const donation: Donation = {
      id: attempt.donationId,
      campaignId: attempt.campaignId,
      donorName: attempt.donorName,
      donorEmail: attempt.donorEmail,
      amount: attempt.amount,
      refundedAmount: attempt.refundedAmount,
      paymentMethod: attempt.paymentMethod,
      paymentStatus: attempt.paymentStatus,
      gateway: "ASAAS",
      gatewayCheckoutId: attempt.checkoutId,
      gatewayCheckoutUrl: attempt.checkoutUrl,
      gatewayPaymentId: attempt.paymentId,
      attemptStatus: "READY",
      createdAt: new Date().toISOString(),
      paidAt: attempt.paidAt,
    };
    donations.push(donation);
    return donation;
  }

  async create(input: Omit<Donation, "id" | "createdAt">) {
    const donation: Donation = { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    donations.push(donation);
    return donation;
  }
  async findByGatewayCheckoutId(checkoutId: string) {
    return donations.find((item) => item.gatewayCheckoutId === checkoutId) ?? null;
  }

  async findByGatewayPaymentId(paymentId: string) {
    return donations.find((item) => item.gatewayPaymentId === paymentId) ?? null;
  }

  async updateStatus(id: string, status: Donation["paymentStatus"], paidAt: string | null) {
    const index = donations.findIndex((item) => item.id === id);
    if (index === -1) throw new Error("Doação não encontrada.");
    donations[index] = { ...donations[index], paymentStatus: status, paidAt };
    return donations[index];
  }

  async updateCheckoutId(id: string, checkoutId: string) {
    const index = donations.findIndex((item) => item.id === id);
    if (index === -1) throw new Error("Doação não encontrada.");
    donations[index] = { ...donations[index], gatewayCheckoutId: checkoutId };
  }
}

export class InMemoryProfileRepository implements ProfileRepository {
  async findById(id: string) { return profiles.find((item) => item.id === id) ?? null; }
  async isAdmin(userId: string) { return profiles.find((item) => item.id === userId)?.role === "ADMIN"; }
}

export class InMemoryPaymentEventRepository implements PaymentEventRepository {
  async processAsaasEvent(input: {
    eventId: string;
    eventType: string;
    checkoutId?: string | null;
    paymentId?: string | null;
    externalReference?: string | null;
    refundedAmount?: number | null;
  }) {
    if (
      input.eventType === "PAYMENT_PARTIALLY_REFUNDED" &&
      (typeof input.refundedAmount !== "number" ||
        !Number.isFinite(input.refundedAmount) ||
        input.refundedAmount <= 0)
    ) {
      throw new Error("O valor do estorno parcial não foi confirmado.");
    }

    const duplicate = paymentEvents.some(
      (event) => event.gateway === "ASAAS" && event.eventId === input.eventId,
    );
    if (duplicate) return { duplicate: true, processed: true, donationId: null };

    let donation = donations.find((item) =>
      item.id === input.externalReference ||
      item.gatewayCheckoutId === input.checkoutId ||
      item.gatewayPaymentId === input.paymentId
    );
    const attempt = [...donationAttemptsById.values()].find((item) =>
      item.donationId === input.externalReference ||
      item.checkoutId === input.checkoutId ||
      item.paymentId === input.paymentId
    );
    const nextStatus = paymentStatusForEvent(input.eventType);
    const refundAmount = input.refundedAmount;
    const validPartialRefund = nextStatus !== "PARTIALLY_REFUNDED" ||
      (typeof refundAmount === "number" && Number.isFinite(refundAmount) && refundAmount > 0);
    const effectiveStatus = nextStatus === "PARTIALLY_REFUNDED" &&
      (donation || attempt) &&
      typeof refundAmount === "number" &&
      refundAmount >= (donation?.amount ?? attempt?.amount ?? 0)
      ? "REFUNDED"
      : nextStatus;
    const processed = Boolean((donation || attempt) && effectiveStatus && validPartialRefund);

    if (!donation && attempt && effectiveStatus && validPartialRefund) {
      attempt.attemptStatus = "READY";
      attempt.checkoutId = input.checkoutId ?? attempt.checkoutId;
      attempt.paymentId = input.paymentId ?? attempt.paymentId;
      attempt.paymentStatus = transitionPaymentStatus(attempt.paymentStatus, effectiveStatus);
      if (nextStatus === "PARTIALLY_REFUNDED" && typeof refundAmount === "number") {
        attempt.refundedAmount = Math.min(attempt.amount, Math.max(attempt.refundedAmount, refundAmount));
      } else if (effectiveStatus === "REFUNDED") {
        attempt.refundedAmount = attempt.amount;
      }
      if (effectiveStatus === "CONFIRMED" || effectiveStatus === "RECEIVED") {
        attempt.paidAt ??= new Date().toISOString();
      }
      donation = {
        id: attempt.donationId,
        campaignId: attempt.campaignId,
        donorName: attempt.donorName,
        donorEmail: attempt.donorEmail,
        amount: attempt.amount,
        refundedAmount: attempt.refundedAmount,
        paymentMethod: attempt.paymentMethod,
        paymentStatus: attempt.paymentStatus,
        gateway: "ASAAS",
        gatewayCheckoutId: attempt.checkoutId,
        gatewayCheckoutUrl: attempt.checkoutUrl,
        gatewayPaymentId: attempt.paymentId,
        attemptStatus: "READY",
        createdAt: new Date().toISOString(),
        paidAt: attempt.paidAt,
      };
      donations.push(donation);
    }

    paymentEvents.push({
      id: crypto.randomUUID(),
      gateway: "ASAAS",
      eventId: input.eventId,
      eventType: input.eventType,
      donationId: donation?.id ?? null,
      processedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    });

    if (donation && effectiveStatus && validPartialRefund) {
      if (donation.attemptStatus === "CREATING" || donation.attemptStatus === "UNKNOWN") {
        donation.attemptStatus = "READY";
      }
      donation.gatewayCheckoutId = input.checkoutId ?? donation.gatewayCheckoutId;
      donation.gatewayPaymentId = input.paymentId ?? donation.gatewayPaymentId;
      donation.paymentStatus = transitionPaymentStatus(donation.paymentStatus, effectiveStatus);
      if (nextStatus === "PARTIALLY_REFUNDED" && typeof refundAmount === "number") {
        donation.refundedAmount = Math.min(donation.amount, Math.max(donation.refundedAmount ?? 0, refundAmount));
      } else if (effectiveStatus === "REFUNDED") {
        donation.refundedAmount = donation.amount;
      }
      if (effectiveStatus === "CONFIRMED" || effectiveStatus === "RECEIVED") {
        donation.paidAt ??= new Date().toISOString();
      }
      const matchedAttempt = attempt ?? donationAttemptsById.get(donation.id);
      if (matchedAttempt) {
        matchedAttempt.attemptStatus = "READY";
        matchedAttempt.paymentStatus = donation.paymentStatus;
        matchedAttempt.checkoutId = donation.gatewayCheckoutId;
        matchedAttempt.paymentId = donation.gatewayPaymentId;
        matchedAttempt.paidAt = donation.paidAt;
        matchedAttempt.refundedAmount = donation.refundedAmount ?? 0;
      }
    }

    return { duplicate: false, processed, donationId: donation?.id ?? null };
  }
}
