import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Article, Campaign, Donation, Profile } from "@/types/domain";
import type {
  ArticleCreateInput,
  ArticleRepository,
  ArticleUpdateInput,
  CampaignCreateInput,
  CampaignRepository,
  CampaignUpdateInput,
  DonationAttempt,
  DonationRepository,
  DonationAttemptStatus,
  Pagination,
  PaymentEventRepository,
  ProfileRepository,
} from "@/lib/repositories/contracts";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type CampaignRow = {
  id: string;
  title: string;
  slug: string;
  description: string;
  content: string;
  cover_image: string | null;
  goal_amount: number;
  raised_amount?: number;
  status: "DRAFT" | "PUBLISHED";
  featured: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

type ArticleRow = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_image: string | null;
  category: string;
  status: "DRAFT" | "PUBLISHED";
  published_at: string | null;
  created_at: string;
};

type DonationRow = {
  id: string;
  campaign_id: string;
  donor_name: string | null;
  donor_email: string | null;
  amount: number;
  payment_method: "PIX" | "CREDIT_CARD";
  payment_status: "PENDING" | "CONFIRMED" | "RECEIVED" | "OVERDUE" | "EXPIRED" | "PARTIALLY_REFUNDED" | "REFUNDED" | "CANCELLED";
  refunded_amount?: number;
  gateway: "ASAAS";
  gateway_checkout_id: string | null;
  gateway_checkout_url?: string | null;
  gateway_payment_id: string | null;
  attempt_status?: DonationAttemptStatus;
  created_at: string;
  paid_at: string | null;
};

type DonationAttemptRow = {
  id: string;
  idempotency_key: string;
  attempt_status: DonationAttemptStatus;
  payment_status: DonationRow["payment_status"];
  payment_method: DonationRow["payment_method"];
  gateway_checkout_id: string | null;
  gateway_checkout_url: string | null;
  gateway_payment_id: string | null;
};

type ProfileRow = {
  id: string;
  name: string | null;
  email: string;
  role: "ADMIN" | "USER";
  created_at: string;
};

function mapCampaign(row: CampaignRow): Campaign {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    content: row.content,
    coverImage: row.cover_image,
    goalAmount: Number(row.goal_amount),
    raisedAmount: Number(row.raised_amount),
    status: row.status,
    featured: row.featured,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapArticle(row: ArticleRow): Article {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    content: row.content,
    coverImage: row.cover_image,
    category: row.category,
    status: row.status,
    publishedAt: row.published_at,
    createdAt: row.created_at,
  };
}

function mapDonation(row: DonationRow): Donation {
  return {
    id: row.id,
    campaignId: row.campaign_id,
    donorName: row.donor_name,
    donorEmail: row.donor_email,
    amount: Number(row.amount),
    refundedAmount: Number(row.refunded_amount ?? 0),
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    gateway: row.gateway,
    gatewayCheckoutId: row.gateway_checkout_id,
    gatewayCheckoutUrl: row.gateway_checkout_url,
    gatewayPaymentId: row.gateway_payment_id,
    attemptStatus: row.attempt_status,
    createdAt: row.created_at,
    paidAt: row.paid_at,
  };
}

function mapDonationAttempt(row: DonationAttemptRow, claimed = false): DonationAttempt {
  return {
    donationId: row.id,
    claimed,
    attemptStatus: row.attempt_status,
    paymentStatus: row.payment_status,
    checkoutId: row.gateway_checkout_id,
    checkoutUrl: row.gateway_checkout_url,
    paymentId: row.gateway_payment_id,
  };
}

function mapProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };
}

function ensureSuccess<T>(data: T | null, error: { message: string } | null, fallback: string): T {
  if (error) throw new Error(error.message);
  if (data === null) throw new Error(fallback);
  return data;
}

export class SupabaseCampaignRepository implements CampaignRepository {
  constructor(private readonly client: SupabaseClient = createSupabaseServerClient()) {}

  async list(options?: Pagination & { status?: "DRAFT" | "PUBLISHED" }) {
    let query = this.client.from("campaigns").select("*").order("created_at", { ascending: false });
    if (options?.status) query = query.eq("status", options.status);
    if (options?.limit) query = query.limit(options.limit);
    if (options?.offset) query = query.range(options.offset, options.offset + (options.limit ?? 20) - 1);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as unknown as CampaignRow[];
    const raised = await this.getRaisedAmounts(rows.map((row) => row.id));
    return rows.map((row) => ({ ...mapCampaign(row), raisedAmount: raised[row.id] ?? 0 }));
  }

  async findBySlug(slug: string) {
    const { data, error } = await this.client.from("campaigns").select("*").eq("slug", slug).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    const row = data as unknown as CampaignRow;
    const raised = await this.getRaisedAmounts([row.id]);
    return { ...mapCampaign(row), raisedAmount: raised[row.id] ?? 0 };
  }

  async findById(id: string) {
    const { data, error } = await this.client.from("campaigns").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    const row = data as unknown as CampaignRow;
    const raised = await this.getRaisedAmounts([row.id]);
    return { ...mapCampaign(row), raisedAmount: raised[row.id] ?? 0 };
  }

  async create(input: CampaignCreateInput) {
    const { data, error } = await this.client.from("campaigns").insert({
      title: input.title,
      slug: input.slug,
      description: input.description,
      content: input.content,
      cover_image: input.coverImage,
      goal_amount: input.goalAmount,
      status: input.status,
      featured: input.featured,
      published_at: input.publishedAt,
    }).select("*").single();
    return mapCampaign(ensureSuccess(data, error, "Não foi possível criar a campanha.") as unknown as CampaignRow);
  }

  async update(id: string, input: CampaignUpdateInput) {
    const updates: Record<string, string | number | boolean | null> = {};
    if (input.title !== undefined) updates.title = input.title;
    if (input.slug !== undefined) updates.slug = input.slug;
    if (input.description !== undefined) updates.description = input.description;
    if (input.content !== undefined) updates.content = input.content;
    if (input.coverImage !== undefined) updates.cover_image = input.coverImage;
    if (input.goalAmount !== undefined) updates.goal_amount = input.goalAmount;
    if (input.status !== undefined) updates.status = input.status;
    if (input.featured !== undefined) updates.featured = input.featured;
    if (input.publishedAt !== undefined) updates.published_at = input.publishedAt;

    const { data, error } = await this.client.from("campaigns").update(updates).eq("id", id).select("*").single();
    return mapCampaign(ensureSuccess(data, error, "Campanha não encontrada.") as unknown as CampaignRow);
  }

  async delete(id: string) {
    const { error } = await this.client.from("campaigns").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  private async getRaisedAmounts(campaignIds: string[]): Promise<Record<string, number>> {
    if (campaignIds.length === 0) return {};
    const { data, error } = await this.client
      .from("campaign_totals")
      .select("campaign_id, raised_amount")
      .in("campaign_id", campaignIds);
    if (error) throw new Error(error.message);
    const result: Record<string, number> = {};
    for (const row of (data ?? []) as unknown as Array<{ campaign_id: string; raised_amount: number }>) {
      result[row.campaign_id] = Number(row.raised_amount);
    }
    return result;
  }
}

export class SupabaseArticleRepository implements ArticleRepository {
  constructor(private readonly client: SupabaseClient = createSupabaseServerClient()) {}

  async list(options?: Pagination & { status?: "DRAFT" | "PUBLISHED" }) {
    let query = this.client.from("articles").select("*").order("created_at", { ascending: false });
    if (options?.status) query = query.eq("status", options.status);
    if (options?.limit) query = query.limit(options.limit);
    if (options?.offset) query = query.range(options.offset, options.offset + (options.limit ?? 20) - 1);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return ((data ?? []) as unknown as ArticleRow[]).map(mapArticle);
  }

  async findBySlug(slug: string) {
    const { data, error } = await this.client.from("articles").select("*").eq("slug", slug).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapArticle(data as unknown as ArticleRow) : null;
  }

  async findById(id: string) {
    const { data, error } = await this.client.from("articles").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapArticle(data as unknown as ArticleRow) : null;
  }

  async create(input: ArticleCreateInput) {
    const { data, error } = await this.client.from("articles").insert({
      title: input.title,
      slug: input.slug,
      excerpt: input.excerpt,
      content: input.content,
      cover_image: input.coverImage,
      category: input.category,
      status: input.status,
      published_at: input.publishedAt,
    }).select("*").single();
    return mapArticle(ensureSuccess(data, error, "Não foi possível criar o artigo.") as unknown as ArticleRow);
  }

  async update(id: string, input: ArticleUpdateInput) {
    const updates: Record<string, string | null> = {};
    if (input.title !== undefined) updates.title = input.title;
    if (input.slug !== undefined) updates.slug = input.slug;
    if (input.excerpt !== undefined) updates.excerpt = input.excerpt;
    if (input.content !== undefined) updates.content = input.content;
    if (input.coverImage !== undefined) updates.cover_image = input.coverImage;
    if (input.category !== undefined) updates.category = input.category;
    if (input.status !== undefined) updates.status = input.status;
    if (input.publishedAt !== undefined) updates.published_at = input.publishedAt;
    const { data, error } = await this.client.from("articles").update(updates).eq("id", id).select("*").single();
    return mapArticle(ensureSuccess(data, error, "Artigo não encontrado.") as unknown as ArticleRow);
  }

  async delete(id: string) {
    const { error } = await this.client.from("articles").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }
}

export class SupabaseProfileRepository implements ProfileRepository {
  constructor(private readonly client: SupabaseClient = createSupabaseServerClient()) {}

  async findById(id: string) {
    const { data, error } = await this.client.from("profiles").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapProfile(data as unknown as ProfileRow) : null;
  }

  async isAdmin(userId: string) {
    const profile = await this.findById(userId);
    return profile?.role === "ADMIN";
  }
}

export class SupabaseDonationRepository implements DonationRepository {
  constructor(private readonly client: SupabaseClient = createSupabaseServerClient()) {}

  async list(options?: Pagination) {
    let query = this.client.from("donations").select("*").order("created_at", { ascending: false });
    if (options?.limit) query = query.limit(options.limit);
    if (options?.offset) query = query.range(options.offset, options.offset + (options.limit ?? 20) - 1);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return ((data ?? []) as unknown as DonationRow[]).map(mapDonation);
  }

  async findById(id: string) {
    const { data, error } = await this.client.from("donations").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapDonation(data as unknown as DonationRow) : null;
  }

  async findAttemptByIdempotencyKey(idempotencyKey: string) {
    const { data, error } = await this.client
      .from("donation_attempts")
      .select("*")
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();
    if (error) {
      console.error("[donations] Supabase attempt lookup failed", {
        stage: "resume",
        operation: "find_attempt_by_idempotency_key",
        errorCode: error.code,
      });
      throw new Error("Não foi possível recuperar a tentativa de doação.");
    }
    if (!data) return null;

    const row = data as unknown as DonationAttemptRow;
    return {
      paymentMethod: row.payment_method,
      attempt: mapDonationAttempt(row),
    };
  }

  async findAttemptById(id: string) {
    const { data, error } = await this.client
      .from("donation_attempts")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) {
      console.error("[donations] Supabase attempt status lookup failed", {
        stage: "status",
        operation: "find_attempt_by_id",
        errorCode: error.code,
      });
      throw new Error("Não foi possível consultar a tentativa de doação.");
    }
    if (!data) return null;

    const row = data as unknown as DonationAttemptRow;
    return {
      paymentMethod: row.payment_method,
      attempt: mapDonationAttempt(row),
    };
  }

  async consumeRateLimit(identityHash: string, limit: number) {
    const { data, error } = await this.client.rpc("consume_donation_rate_limit", {
      p_identity_hash: identityHash,
      p_limit: limit,
    });
    if (error || typeof data !== "boolean") {
      throw new Error("Não foi possível verificar o limite de tentativas de doação.");
    }
    return data;
  }

  async claimAttempt(input: Parameters<DonationRepository["claimAttempt"]>[0]): Promise<DonationAttempt> {
    const { data, error } = await this.client.rpc("claim_donation_attempt", {
      p_idempotency_key: input.idempotencyKey,
      p_request_fingerprint: input.requestFingerprint,
      p_campaign_id: input.campaignId,
      p_amount: input.amount,
      p_payment_method: input.paymentMethod,
    });

    if (error) {
      console.error("[donations] Supabase attempt claim failed", {
        stage: "claim_attempt",
        operation: "claim_donation_attempt",
        errorCode: error.code,
      });
      if (error.message.includes("campaign_unavailable")) {
        throw new Error("Esta campanha não está disponível para doações.");
      }
      if (error.message.includes("idempotency_key_conflict")) {
        throw new Error("Os dados desta tentativa mudaram. Inicie uma nova tentativa.");
      }
      throw new Error("Não foi possível registrar a tentativa de doação no Supabase.");
    }

    const result = z.object({
      donationId: z.string().uuid(),
      claimed: z.boolean(),
      attemptStatus: z.enum(["CREATING", "READY", "REJECTED", "UNKNOWN"]),
      paymentStatus: z.enum([
        "PENDING",
        "CONFIRMED",
        "RECEIVED",
        "OVERDUE",
        "EXPIRED",
        "PARTIALLY_REFUNDED",
        "REFUNDED",
        "CANCELLED",
      ]),
      checkoutId: z.string().nullable(),
      checkoutUrl: z.string().url().nullable(),
      paymentId: z.string().nullable(),
    }).safeParse(data);

    if (!result.success) {
      throw new Error("O Supabase retornou uma tentativa de doação inválida.");
    }

    return result.data;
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
    const { error } = await this.client.rpc("finish_donation_attempt", {
      p_donation_id: input.donationId,
      p_attempt_status: input.attemptStatus,
      p_checkout_id: input.checkoutId ?? null,
      p_checkout_url: input.checkoutUrl ?? null,
      p_payment_id: input.paymentId ?? null,
      p_donor_name: input.donorName ?? null,
      p_donor_email: input.donorEmail ?? null,
    });
    if (error) {
      console.error("[donations] Supabase attempt update failed", {
        attemptId: input.donationId,
        stage: "persist_attempt",
        operation: "finish_donation_attempt",
        errorCode: error.code,
      });
      throw new Error("Não foi possível atualizar a tentativa de doação no Supabase.");
    }
  }

  async findByGatewayPaymentId(paymentId: string) {
    const { data, error } = await this.client
      .from("donations")
      .select("*")
      .eq("gateway", "ASAAS")
      .eq("gateway_payment_id", paymentId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapDonation(data as unknown as DonationRow) : null;
  }

  async create(input: Omit<Donation, "id" | "createdAt">) {
    const { data, error } = await this.client.from("donations").insert({
      campaign_id: input.campaignId,
      donor_name: input.donorName,
      donor_email: input.donorEmail,
      amount: input.amount,
      payment_method: input.paymentMethod,
      payment_status: input.paymentStatus,
      gateway: input.gateway,
      gateway_checkout_id: input.gatewayCheckoutId,
      gateway_checkout_url: input.gatewayCheckoutUrl ?? null,
      gateway_payment_id: input.gatewayPaymentId,
      paid_at: input.paidAt,
    }).select("*").single();
    return mapDonation(ensureSuccess(data, error, "Não foi possível criar a doação.") as unknown as DonationRow);
  }

  async findByGatewayCheckoutId(checkoutId: string) {
    const { data, error } = await this.client
      .from("donations")
      .select("*")
      .eq("gateway_checkout_id", checkoutId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? mapDonation(data as unknown as DonationRow) : null;
  }

  async updateStatus(id: string, status: Donation["paymentStatus"], paidAt: string | null) {
    const { data, error } = await this.client.from("donations").update({
      payment_status: status,
      paid_at: paidAt,
    }).eq("id", id).select("*").single();
    return mapDonation(ensureSuccess(data, error, "Doação não encontrada.") as unknown as DonationRow);
  }

  async updateCheckoutId(id: string, checkoutId: string) {
    const { error } = await this.client
      .from("donations")
      .update({ gateway_checkout_id: checkoutId })
      .eq("id", id);
    if (error) throw new Error(error.message);
  }
}

export class SupabasePaymentEventRepository implements PaymentEventRepository {
  constructor(private readonly client: SupabaseClient = createSupabaseServerClient()) {}

  async processAsaasEvent(input: {
    eventId: string;
    eventType: string;
    checkoutId?: string | null;
    paymentId?: string | null;
    externalReference?: string | null;
    refundedAmount?: number | null;
  }) {
    const { data, error } = await this.client.rpc("process_asaas_webhook_event", {
      p_event_id: input.eventId,
      p_event_type: input.eventType,
      p_checkout_id: input.checkoutId ?? null,
      p_payment_id: input.paymentId ?? null,
      p_external_reference: input.externalReference ?? null,
      p_refunded_amount: input.refundedAmount ?? null,
    });
    if (error) throw new Error("Não foi possível processar o evento de pagamento no Supabase.");

    const result = z.object({
      duplicate: z.boolean(),
      processed: z.boolean(),
      donationId: z.string().uuid().nullable(),
    }).safeParse(data);
    if (!result.success) {
      throw new Error("O Supabase retornou um resultado inválido para o evento de pagamento.");
    }
    return result.data;
  }
}
