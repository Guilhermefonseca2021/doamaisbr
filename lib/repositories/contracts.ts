import type {
  Article,
  Campaign,
  Donation,
  PaymentStatus,
  Profile,
  PublicationStatus,
} from "@/types/domain";

export type DonationAttemptStatus = "CREATING" | "READY" | "REJECTED" | "UNKNOWN";

export type DonationAttempt = {
  donationId: string;
  claimed: boolean;
  attemptStatus: DonationAttemptStatus;
  paymentStatus: PaymentStatus;
  checkoutId: string | null;
  checkoutUrl: string | null;
  paymentId: string | null;
};

export type CampaignDeletionPayment = {
  donationId: string;
  paymentStatus: PaymentStatus;
  attemptStatus: DonationAttemptStatus | null;
  checkoutId: string | null;
  paymentId: string | null;
};

export type Pagination = {
  limit?: number;
  offset?: number;
};

export type DonationHistoryCursor = {
  createdAt: string;
  id: string;
};

export type DonationHistoryPage = {
  donations: Donation[];
  hasMore: boolean;
};

export type DonationAdminSummary = {
  totalRaised: number;
  confirmedCount: number;
  pendingCount: number;
};

export type CampaignCreateInput = Omit<
  Campaign,
  "id" | "netRaisedAmount" | "createdAt" | "updatedAt" | "pixKey"
> & { pixKey?: string | null };

export type CampaignUpdateInput = Partial<CampaignCreateInput>;

export type ArticleCreateInput = Omit<Article, "id" | "createdAt">;
export type ArticleUpdateInput = Partial<ArticleCreateInput>;

export interface CampaignRepository {
  list(options?: Pagination & { status?: PublicationStatus }): Promise<Campaign[]>;
  countByStatus(status: PublicationStatus): Promise<number>;
  findBySlug(slug: string): Promise<Campaign | null>;
  findById(id: string): Promise<Campaign | null>;
  create(input: CampaignCreateInput): Promise<Campaign>;
  update(id: string, input: CampaignUpdateInput): Promise<Campaign>;
  delete(id: string, closedPaymentIds?: string[]): Promise<void>;
}

export interface ArticleRepository {
  list(options?: Pagination & { status?: PublicationStatus }): Promise<Article[]>;
  findBySlug(slug: string): Promise<Article | null>;
  findById(id: string): Promise<Article | null>;
  create(input: ArticleCreateInput): Promise<Article>;
  update(id: string, input: ArticleUpdateInput): Promise<Article>;
  delete(id: string): Promise<void>;
}

export interface DonationRepository {
  list(options?: Pagination): Promise<Donation[]>;
  listHistoryPage(input: {
    limit: number;
    cursor?: DonationHistoryCursor | null;
    direction?: "next" | "previous";
  }): Promise<DonationHistoryPage>;
  getAdminSummary(): Promise<DonationAdminSummary>;
  findCampaignDeletionPayments(campaignId: string): Promise<CampaignDeletionPayment[]>;
  confirmCampaignPaymentCancellation(donationId: string): Promise<void>;
  findById(id: string): Promise<Donation | null>;
  findAttemptByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<{ attempt: DonationAttempt; paymentMethod: Donation["paymentMethod"] } | null>;
  findAttemptById(
    id: string,
  ): Promise<{ attempt: DonationAttempt; paymentMethod: Donation["paymentMethod"] } | null>;
  consumeRateLimit(identityHash: string, limit: number): Promise<boolean>;
  findByGatewayCheckoutId(checkoutId: string): Promise<Donation | null>;
  claimAttempt(input: {
    idempotencyKey: string;
    requestFingerprint: string;
    campaignId: string;
    donorName: string | null;
    donorEmail: string | null;
    amount: number;
    paymentMethod: Donation["paymentMethod"];
  }): Promise<DonationAttempt>;
  finishAttempt(input: {
    donationId: string;
    attemptStatus: Exclude<DonationAttemptStatus, "CREATING">;
    checkoutId?: string | null;
    checkoutUrl?: string | null;
    paymentId?: string | null;
    donorName?: string | null;
    donorEmail?: string | null;
  }): Promise<void>;
  findByGatewayPaymentId(paymentId: string): Promise<Donation | null>;
  create(input: Omit<Donation, "id" | "createdAt">): Promise<Donation>;
  updateStatus(
    id: string,
    status: PaymentStatus,
    paidAt: string | null,
  ): Promise<Donation>;
  updateCheckoutId(id: string, checkoutId: string): Promise<void>;
  deletePendingByCampaignId(campaignId: string): Promise<void>;
  deleteByCampaignId(campaignId: string): Promise<void>;
}

export interface ProfileRepository {
  findById(id: string): Promise<Profile | null>;
  isAdmin(userId: string): Promise<boolean>;
}

export interface PaymentEventRepository {
  processAsaasEvent(input: {
    eventId: string;
    eventType: string;
    checkoutId?: string | null;
    paymentId?: string | null;
    externalReference?: string | null;
    refundedAmount?: number | null;
  }): Promise<{
    duplicate: boolean;
    processed: boolean;
    donationId: string | null;
  }>;
}
