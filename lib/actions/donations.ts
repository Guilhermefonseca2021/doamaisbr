"use server";

import { createHmac } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import {
  AsaasRequestError,
  createCheckout,
  createPixPayment,
  findOrCreateCustomer,
  getPixQrCode,
  type AsaasPixQrCode,
} from "@/lib/asaas/client";
import { repositories } from "@/lib/repositories";
import {
  donationInputFromFormData,
  donationRequestSchema,
  type DonationRequestInput,
} from "@/lib/validations/donation";
import type { DonationAttempt } from "@/lib/repositories/contracts";

type DonationActionError = {
  error: {
    formErrors: string[];
    fieldErrors?: Record<string, string[]>;
  };
  donationId?: string;
  method?: DonationRequestInput["paymentMethod"];
  attemptStatus?: DonationAttempt["attemptStatus"];
};

type DonationActionSuccess =
  | {
      success: true;
      method: "PIX";
      donationId: string;
      paymentStatus: DonationAttempt["paymentStatus"];
      pix: AsaasPixQrCode | null;
    }
  | {
      success: true;
      method: "PIX_PENDING_QR";
      donationId: string;
      paymentStatus: DonationAttempt["paymentStatus"];
      pix: null;
      qrPending: true;
      message: string;
    }
  | {
      success: true;
      method: "CREDIT_CARD";
      donationId: string;
      paymentStatus: DonationAttempt["paymentStatus"];
      checkoutUrl: string;
    };

type DonationActionResult = DonationActionError | DonationActionSuccess;

function failure(
  message: string,
  attempt?: {
    donationId: string;
    attemptStatus: DonationAttempt["attemptStatus"];
    method?: DonationRequestInput["paymentMethod"];
  },
): DonationActionError {
  return {
    error: { formErrors: [message] },
    ...attempt,
  };
}

function fingerprint(input: DonationRequestInput): string {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.ASAAS_API_KEY;
  if (!secret) throw new Error("Pagamento não configurado no servidor.");
  const donorData = input.paymentMethod === "PIX"
    ? [input.donorName, input.donorEmail, input.cpfCnpj]
    : [];
  return createHmac("sha256", secret)
    .update(JSON.stringify([
      input.campaignId,
      ...donorData,
      Math.round(input.amount * 100),
      input.paymentMethod,
    ]))
    .digest("hex");
}

function rateLimitHash(scope: string, value: string): string {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.ASAAS_API_KEY;
  if (!secret) throw new Error("Pagamento não configurado no servidor.");
  return createHmac("sha256", secret).update(`${scope}:${value}`).digest("hex");
}

async function getReadyResult(
  attempt: DonationAttempt,
  paymentMethod: DonationRequestInput["paymentMethod"],
): Promise<DonationActionResult> {
  if (paymentMethod === "CREDIT_CARD") {
    if (!attempt.checkoutUrl) {
      return failure(
        "O Asaas aceitou a tentativa, mas o link do checkout ainda não está disponível. Aguarde e tente novamente.",
        { donationId: attempt.donationId, attemptStatus: attempt.attemptStatus, method: paymentMethod },
      );
    }
    return {
      success: true,
      method: "CREDIT_CARD",
      donationId: attempt.donationId,
      paymentStatus: attempt.paymentStatus,
      checkoutUrl: attempt.checkoutUrl,
    };
  }

  if (attempt.paymentStatus === "CONFIRMED" || attempt.paymentStatus === "RECEIVED") {
    return {
      success: true,
      method: "PIX",
      donationId: attempt.donationId,
      paymentStatus: attempt.paymentStatus,
      pix: null,
    };
  }

  if (!attempt.paymentId) {
    return failure(
      "O Asaas aceitou a tentativa, mas a cobrança Pix ainda está sendo confirmada. Não faça outra doação agora.",
      { donationId: attempt.donationId, attemptStatus: attempt.attemptStatus, method: paymentMethod },
    );
  }

  try {
    const pix = await getPixQrCode(attempt.paymentId, attempt.donationId);
    return {
      success: true,
      method: "PIX",
      donationId: attempt.donationId,
      paymentStatus: attempt.paymentStatus,
      pix,
    };
  } catch (caught) {
    console.error("[donations] Pix details unavailable", {
      attemptId: attempt.donationId,
      stage: "resume",
      operation: "get_pix_qr_code",
      errorName: caught instanceof Error ? caught.name : "UnknownError",
      status: caught instanceof AsaasRequestError ? caught.status : undefined,
      errorCode: caught instanceof AsaasRequestError ? caught.code : undefined,
    });

    // O pagamento Pix já existe no Asaas, mas o QR Code ainda não está disponível.
    // Retornamos um estado pendente para que o frontend possa continuar fazendo
    // polling sem perder a tentativa. A mensagem permanece clara para o usuário.
    return {
      success: true,
      method: "PIX_PENDING_QR",
      donationId: attempt.donationId,
      paymentStatus: attempt.paymentStatus,
      pix: null,
      qrPending: true,
      message:
        caught instanceof AsaasRequestError && caught.outcome === "rejected"
          ? `A cobrança Pix foi criada, mas o Asaas não gerou o QR Code: ${caught.message}`
          : "A cobrança Pix foi criada, mas os dados para pagamento ainda não estão disponíveis. Tente continuar a tentativa em instantes.",
    };
  }
}

export async function resumeDonationAttempt(idempotencyKey: string): Promise<DonationActionResult | null> {
  if (!z.string().uuid().safeParse(idempotencyKey).success) return null;

  const existing = await repositories.donations.findAttemptByIdempotencyKey(idempotencyKey);
  if (!existing) return null;
  if (existing.attempt.attemptStatus !== "READY") {
    return failure(
      existing.attempt.attemptStatus === "REJECTED"
        ? "A tentativa anterior foi recusada. Inicie uma nova tentativa."
        : "Sua tentativa ainda está sendo verificada pelo Asaas. Aguarde antes de tentar novamente.",
      {
        donationId: existing.attempt.donationId,
        attemptStatus: existing.attempt.attemptStatus,
        method: existing.paymentMethod,
      },
    );
  }
  return getReadyResult(existing.attempt, existing.paymentMethod);
}

export async function createDonationAndCheckout(
  input: DonationRequestInput,
): Promise<DonationActionResult> {
  const parsed = donationRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.flatten() };
  }

  const validatedInput = parsed.data;
  const campaign = await repositories.campaigns.findById(validatedInput.campaignId);
  if (!campaign || campaign.status !== "PUBLISHED") {
    return failure("Esta campanha não está disponível para doações.");
  }

  const startedAt = Date.now();
  let attemptId: string | null = null;
  let attemptClaimed = false;
  let stage = "claim_attempt";
  let operation = "claim_donation_attempt";

  try {
    const attempt = await repositories.donations.claimAttempt({
      idempotencyKey: validatedInput.idempotencyKey,
      requestFingerprint: fingerprint(validatedInput),
      campaignId: validatedInput.campaignId,
      donorName: validatedInput.paymentMethod === "PIX" ? validatedInput.donorName : null,
      donorEmail: validatedInput.paymentMethod === "PIX" ? validatedInput.donorEmail : null,
      amount: validatedInput.amount,
      paymentMethod: validatedInput.paymentMethod,
    });
    attemptId = attempt.donationId;
    attemptClaimed = attempt.claimed;

    if (!attempt.claimed) {
      if (attempt.attemptStatus === "READY") {
        return await getReadyResult(attempt, validatedInput.paymentMethod);
      }
      if (attempt.attemptStatus === "REJECTED") {
        return failure(
          "A tentativa anterior foi recusada. Verifique os dados e envie novamente.",
          {
            donationId: attempt.donationId,
            attemptStatus: attempt.attemptStatus,
            method: validatedInput.paymentMethod,
          },
        );
      }
      return failure(
        "Sua tentativa ainda está sendo verificada pelo Asaas. Aguarde antes de tentar novamente.",
        {
          donationId: attempt.donationId,
          attemptStatus: attempt.attemptStatus,
          method: validatedInput.paymentMethod,
        },
      );
    }

    stage = "request_context";
    operation = "read_request_headers";
    const requestHeaders = await headers();
    const clientIp = requestHeaders.get("x-real-ip")
      ?? requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim()
      ?? "unknown";
    const ipHash = rateLimitHash("ip", clientIp);
    stage = "rate_limit";
    operation = "consume_rate_limits";
    const rateLimitChecks = [
      repositories.donations.consumeRateLimit(ipHash, 30),
    ];
    if (validatedInput.paymentMethod === "PIX") {
      rateLimitChecks.push(
        repositories.donations.consumeRateLimit(
          rateLimitHash("email", validatedInput.donorEmail),
          5,
        ),
      );
    }
    const rateLimitsAllowed = await Promise.all(rateLimitChecks);

    if (rateLimitsAllowed.some((allowed) => !allowed)) {
      await repositories.donations.finishAttempt({
        donationId: attempt.donationId,
        attemptStatus: "REJECTED",
      });
      return failure("Muitas tentativas de doação. Aguarde 15 minutos antes de tentar novamente.", {
        donationId: attempt.donationId,
        attemptStatus: "REJECTED",
        method: validatedInput.paymentMethod,
      });
    }

    if (validatedInput.paymentMethod === "PIX") {
      stage = "asaas";
      operation = "find_or_create_customer";
      const customerId = await findOrCreateCustomer(
        validatedInput.donorName,
        validatedInput.donorEmail,
        validatedInput.cpfCnpj,
        attempt.donationId,
      );
      operation = "create_pix_payment";
      const payment = await createPixPayment({
        customerId,
        amount: validatedInput.amount,
        description: `Doação para ${campaign.title}`,
        externalReference: attempt.donationId,
        attemptId: attempt.donationId,
      });
      stage = "persist_payment";
      operation = "save_pix_payment";
      await repositories.donations.finishAttempt({
        donationId: attempt.donationId,
        attemptStatus: "READY",
        paymentId: payment.id,
        donorName: validatedInput.paymentMethod === "PIX" ? validatedInput.donorName : null,
        donorEmail: validatedInput.paymentMethod === "PIX" ? validatedInput.donorEmail : null,
      });

      const pixAttempt: DonationAttempt = {
        ...attempt,
        attemptStatus: "READY",
        paymentId: payment.id,
      };
      stage = "asaas";
      operation = "get_pix_qr_code";
      const result = await getReadyResult(pixAttempt, "PIX");
      if ("success" in result && result.success) {
        revalidatePath(`/campanhas/${campaign.slug}`);
      }
      return result;
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
    if (!siteUrl) {
      await repositories.donations.finishAttempt({
        donationId: attempt.donationId,
        attemptStatus: "REJECTED",
      });
      return failure("O endereço público do site não está configurado.");
    }

    let parsedSiteUrl: URL;
    try {
      parsedSiteUrl = new URL(siteUrl);
    } catch {
      await repositories.donations.finishAttempt({
        donationId: attempt.donationId,
        attemptStatus: "REJECTED",
      });
      return failure("A configuração do endereço público do site é inválida.");
    }

    const isLocalDevelopment =
      process.env.NODE_ENV === "development" &&
      ["localhost", "127.0.0.1"].includes(parsedSiteUrl.hostname);
    if (parsedSiteUrl.protocol !== "https:" && !isLocalDevelopment) {
      await repositories.donations.finishAttempt({
        donationId: attempt.donationId,
        attemptStatus: "REJECTED",
      });
      return failure("O endereço público do site deve usar HTTPS para pagamentos com cartão.");
    }

    stage = "asaas";
    operation = "create_checkout";
    const checkout = await createCheckout({
      amount: validatedInput.amount,
      description: `Doação para ${campaign.title}`,
      returnUrl: `${siteUrl}/campanhas/${campaign.slug}/sucesso`,
      cancelUrl: `${siteUrl}/campanhas/${campaign.slug}/doar?cancelled=1`,
      billingType: "CREDIT_CARD",
      externalReference: attempt.donationId,
      attemptId: attempt.donationId,
    });
    stage = "persist_checkout";
    operation = "save_checkout_session";
    await repositories.donations.finishAttempt({
      donationId: attempt.donationId,
      attemptStatus: "READY",
      checkoutId: checkout.id,
      checkoutUrl: checkout.checkoutUrl,
      donorName: null,
      donorEmail: null,
    });

    revalidatePath(`/campanhas/${campaign.slug}`);
    return {
      success: true,
      method: "CREDIT_CARD",
      donationId: attempt.donationId,
      paymentStatus: attempt.paymentStatus,
      checkoutUrl: checkout.checkoutUrl,
    };
  } catch (caught) {
    const status = caught instanceof AsaasRequestError ? caught.status : undefined;
    const errorCode = caught instanceof AsaasRequestError ? caught.code : undefined;
    const outcome = caught instanceof AsaasRequestError ? caught.outcome : "unknown";

    if (attemptClaimed && attemptId) {
      try {
        await repositories.donations.finishAttempt({
          donationId: attemptId,
          attemptStatus: outcome === "rejected" ? "REJECTED" : "UNKNOWN",
        });
      } catch {
        console.error("[donations] attempt state update failed", {
          attemptId,
          stage: "persistence",
          operation: "finish_attempt",
          status,
          errorCode,
        });
      }
    }

    console.error("[donations] payment attempt failed", {
      attemptId,
      stage,
      operation,
      status,
      errorCode,
      errorName: caught instanceof Error ? caught.name : "UnknownError",
      durationMs: Date.now() - startedAt,
    });

    if (caught instanceof AsaasRequestError && caught.outcome === "rejected") {
      return failure(
        caught.message,
        attemptId
          ? {
              donationId: attemptId,
              attemptStatus: "REJECTED",
              method: validatedInput.paymentMethod,
            }
          : undefined,
      );
    }
    if (!attemptId) {
      return failure(
        "Não foi possível preparar o pagamento. Nenhum checkout foi aberto; tente novamente mais tarde.",
      );
    }
    return failure(
      "Não foi possível confirmar o resultado da tentativa. Não tente criar outra cobrança; aguarde e consulte novamente.",
      attemptId
        ? {
            donationId: attemptId,
            attemptStatus: outcome === "rejected" ? "REJECTED" : "UNKNOWN",
            method: validatedInput.paymentMethod,
          }
        : undefined,
    );
  }
}

export async function donate(formData: FormData): Promise<DonationActionResult> {
  const parsed = donationRequestSchema.safeParse(donationInputFromFormData(formData));
  if (!parsed.success) {
    return { error: parsed.error.flatten() };
  }
  return createDonationAndCheckout(parsed.data);
}
