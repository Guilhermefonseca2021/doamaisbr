import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  AsaasRequestError,
  cancelActiveCheckout,
  cancelPendingPayment,
  createCheckout,
  createPixPayment,
  findOrCreateCustomer,
  getPaymentRefundedAmount,
  getPixQrCode,
} from "@/lib/asaas/client";
import {
  InMemoryArticleRepository,
  InMemoryCampaignRepository,
  InMemoryDonationRepository,
  InMemoryPaymentEventRepository,
} from "@/lib/repositories/adapters/in-memory.repository";
import { SupabaseDonationRepository } from "@/lib/repositories/adapters/supabase.repository";
import { calculateNetDisplayAmount } from "@/lib/services/campaign-display";
import {
  donationInputFromFormData,
  donationRequestSchema,
  donationSchema,
} from "@/lib/validations/donation";

const originalFetch = globalThis.fetch;
const originalConsoleError = console.error;
const originalApiKey = process.env.ASAAS_API_KEY;
const originalApiUrl = process.env.ASAAS_API_URL;

function configureSandbox() {
  process.env.ASAAS_API_KEY = "test_api_key_only";
  process.env.ASAAS_API_URL = "https://api-sandbox.asaas.com/v3";
}

function validDonation(overrides: Record<string, unknown> = {}) {
  return {
    campaignId: "e79b1e29-927a-4a0b-9a57-8213ce97f754",
    donorName: "Joana da Silva",
    donorEmail: "JOANA@example.com",
    cpfCnpj: "529.982.247-25",
    amount: "25,50",
    paymentMethod: "PIX",
    acceptTerms: true,
    ...overrides,
  };
}

function createAttemptInput(idempotencyKey: string, fingerprint = "fingerprint") {
  return {
    idempotencyKey,
    requestFingerprint: fingerprint,
    campaignId: "e79b1e29-927a-4a0b-9a57-8213ce97f754",
    donorName: "Joana da Silva",
    donorEmail: "joana@example.com",
    amount: 25.5,
    paymentMethod: "PIX" as const,
  };
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  console.error = originalConsoleError;
  if (originalApiKey === undefined) Reflect.deleteProperty(process.env, "ASAAS_API_KEY");
  else Reflect.set(process.env, "ASAAS_API_KEY", originalApiKey);
  if (originalApiUrl === undefined) Reflect.deleteProperty(process.env, "ASAAS_API_URL");
  else Reflect.set(process.env, "ASAAS_API_URL", originalApiUrl);
});

test("cancels a pending Asaas payment only after verifying it is still open", async () => {
  configureSandbox();
  const calls: Array<{ url: string; method: string }> = [];
  globalThis.fetch = (async (input, init) => {
    calls.push({ url: String(input), method: init?.method ?? "GET" });
    return calls.length === 1
      ? Response.json({ id: "pay_cancel_test", status: "PENDING" })
      : Response.json({ id: "pay_cancel_test", deleted: true });
  }) as typeof fetch;

  await cancelPendingPayment("pay_cancel_test", "attempt-test");

  assert.deepEqual(calls, [
    { url: "https://api-sandbox.asaas.com/v3/payments/pay_cancel_test", method: "GET" },
    { url: "https://api-sandbox.asaas.com/v3/payments/pay_cancel_test", method: "DELETE" },
  ]);
});

test("does not delete an Asaas payment that has already been processed", async () => {
  configureSandbox();
  const calls: string[] = [];
  globalThis.fetch = (async (input) => {
    calls.push(String(input));
    return Response.json({ id: "pay_paid_test", status: "RECEIVED" });
  }) as typeof fetch;

  await assert.rejects(
    cancelPendingPayment("pay_paid_test", "attempt-test"),
    (error: unknown) =>
      error instanceof AsaasRequestError &&
      error.outcome === "unknown" &&
      error.message.includes("pagamento foi processado"),
  );
  assert.equal(calls.length, 1);
});

test("cancels only checkouts confirmed as canceled or expired by Asaas", async () => {
  configureSandbox();
  let requestUrl = "";
  let requestMethod = "";
  globalThis.fetch = (async (input, init) => {
    requestUrl = String(input);
    requestMethod = init?.method ?? "GET";
    return Response.json({ id: "checkout_cancel_test", status: "CANCELED" });
  }) as typeof fetch;

  await cancelActiveCheckout("checkout_cancel_test", "attempt-test");
  assert.equal(requestUrl, "https://api-sandbox.asaas.com/v3/checkouts/checkout_cancel_test/cancel");
  assert.equal(requestMethod, "POST");
});

test("does not treat a paid checkout as canceled", async () => {
  configureSandbox();
  globalThis.fetch = (async () =>
    Response.json({ id: "checkout_paid_test", status: "PAID" })) as typeof fetch;

  await assert.rejects(
    cancelActiveCheckout("checkout_paid_test", "attempt-test"),
    /checkout foi pago/,
  );
});

test("preserves records when Asaas says a checkout is no longer active", async () => {
  configureSandbox();
  globalThis.fetch = (async () =>
    Response.json({
      errors: [{
        code: "checkout_not_active",
        description: "O Checkout não está ativo para ser cancelado.",
      }],
    }, { status: 400 })) as typeof fetch;

  await assert.rejects(
    cancelActiveCheckout("checkout_inactive_test", "attempt-test"),
    (error: unknown) =>
      error instanceof AsaasRequestError &&
      error.outcome === "unknown" &&
      error.message.includes("CHECKOUT_EXPIRED") &&
      error.message.includes("registros foram preservados"),
  );
});

test("validates Pix and card donations and rejects invalid CPF, email, amount, and missing consent", () => {
  const pix = donationSchema.safeParse(validDonation());
  assert.equal(pix.success, true);
  if (pix.success && pix.data.paymentMethod === "PIX") {
    assert.equal(pix.data.cpfCnpj, "52998224725");
    assert.equal(pix.data.donorEmail, "joana@example.com");
    assert.equal(pix.data.amount, 25.5);
  }

  assert.equal(
    donationSchema.safeParse(validDonation({ paymentMethod: "CREDIT_CARD" })).success,
    true,
  );
  assert.equal(
    donationSchema.safeParse({
      campaignId: "e79b1e29-927a-4a0b-9a57-8213ce97f754",
      amount: "25,50",
      paymentMethod: "CREDIT_CARD",
      acceptTerms: true,
    }).success,
    true,
  );
  assert.equal(
    donationSchema.safeParse({
      campaignId: "e79b1e29-927a-4a0b-9a57-8213ce97f754",
      amount: "25,50",
      paymentMethod: "PIX",
      acceptTerms: true,
    }).success,
    false,
  );
  assert.equal(
    donationSchema.safeParse(validDonation({ cpfCnpj: "123.456.789-00" })).success,
    false,
  );
  assert.equal(
    donationSchema.safeParse(validDonation({ donorEmail: "not-an-email" })).success,
    false,
  );
  assert.equal(
    donationSchema.safeParse(validDonation({ amount: "25,99,9" })).success,
    false,
  );
  assert.equal(
    donationSchema.safeParse(validDonation({ acceptTerms: false })).success,
    false,
  );
  assert.equal(
    donationSchema.safeParse({ campaignId: "invalid" }).success,
    false,
  );
});

test("deletes canceled pending history while retaining processed donations without a campaign", async () => {
  const campaigns = new InMemoryCampaignRepository();
  const donations = new InMemoryDonationRepository();
  const events = new InMemoryPaymentEventRepository();
  const suffix = crypto.randomUUID();
  const campaign = await campaigns.create({
    title: "Campanha com histórico",
    slug: `campanha-historico-${suffix}`,
    description: "Campanha de teste.",
    content: "",
    coverImage: null,
    goalAmount: 100,
    status: "DRAFT",
    featured: false,
    publishedAt: null,
  });
  const pending = await donations.claimAttempt({
    ...createAttemptInput(crypto.randomUUID()),
    campaignId: campaign.id,
  });
  await donations.finishAttempt({
    donationId: pending.donationId,
    attemptStatus: "READY",
    paymentId: `pay_pending_${suffix}`,
  });
  await events.processAsaasEvent({
    eventId: `evt-pending-${suffix}`,
    eventType: "PAYMENT_CREATED",
    paymentId: `pay_pending_${suffix}`,
    externalReference: pending.donationId,
  });
  await donations.confirmCampaignPaymentCancellation(pending.donationId);

  const processed = await donations.claimAttempt({
    ...createAttemptInput(crypto.randomUUID()),
    campaignId: campaign.id,
  });
  await donations.finishAttempt({
    donationId: processed.donationId,
    attemptStatus: "READY",
    paymentId: `pay_received_${suffix}`,
  });
  await events.processAsaasEvent({
    eventId: `evt-received-${suffix}`,
    eventType: "PAYMENT_RECEIVED",
    paymentId: `pay_received_${suffix}`,
    externalReference: processed.donationId,
  });

  await campaigns.delete(campaign.id, [pending.donationId]);

  assert.equal(await donations.findById(pending.donationId), null);
  const retained = await donations.findById(processed.donationId);
  assert.equal(retained?.paymentStatus, "RECEIVED");
  assert.equal(retained?.campaignId, null);
  const pendingEvent = await events.processAsaasEvent({
    eventId: `evt-pending-${suffix}`,
    eventType: "PAYMENT_CREATED",
    paymentId: `pay_pending_${suffix}`,
    externalReference: pending.donationId,
  });
  const processedEvent = await events.processAsaasEvent({
    eventId: `evt-received-${suffix}`,
    eventType: "PAYMENT_RECEIVED",
    paymentId: `pay_received_${suffix}`,
    externalReference: processed.donationId,
  });
  assert.equal(pendingEvent.duplicate, false);
  assert.equal(processedEvent.duplicate, true);
});

test("blocks deletion for in-progress attempts and uncanceled pending payments", async () => {
  const campaigns = new InMemoryCampaignRepository();
  const donations = new InMemoryDonationRepository();
  const suffix = crypto.randomUUID();
  const campaign = await campaigns.create({
    title: "Campanha com tentativa ativa",
    slug: `campanha-tentativa-ativa-${suffix}`,
    description: "Campanha de teste.",
    content: "",
    coverImage: null,
    goalAmount: 100,
    status: "DRAFT",
    featured: false,
    publishedAt: null,
  });
  const attempt = await donations.claimAttempt({
    ...createAttemptInput(crypto.randomUUID()),
    campaignId: campaign.id,
  });

  await assert.rejects(campaigns.delete(campaign.id), /tentativa de pagamento em andamento/);
  assert.ok(await campaigns.findById(campaign.id));

  await donations.finishAttempt({
    donationId: attempt.donationId,
    attemptStatus: "READY",
    paymentId: `pay_uncanceled_${suffix}`,
  });
  await assert.rejects(campaigns.delete(campaign.id), /pagamentos pendentes/);
  assert.ok(await donations.findById(attempt.donationId));

  await donations.confirmCampaignPaymentCancellation(attempt.donationId);
  await campaigns.delete(campaign.id, [attempt.donationId]);
  assert.equal(await donations.findById(attempt.donationId), null);
});

test("does not submit donor identity fields with card checkout form data", () => {
  const formData = new FormData();
  formData.set("campaignId", "e79b1e29-927a-4a0b-9a57-8213ce97f754");
  formData.set("amountOption", "25");
  formData.set("paymentMethod", "CREDIT_CARD");
  formData.set("acceptTerms", "on");
  formData.set("donorName", "Name that should not be submitted");
  formData.set("donorEmail", "person@example.com");
  formData.set("cpfCnpj", "52998224725");

  const input = donationInputFromFormData(formData);
  assert.equal("donorName" in input, false);
  assert.equal("donorEmail" in input, false);
  assert.equal("cpfCnpj" in input, false);
  assert.equal(
    donationRequestSchema.safeParse({
      ...input,
      idempotencyKey: crypto.randomUUID(),
    }).success,
    true,
  );
});

test("accepts the seeded in-memory campaign IDs for donation requests", async () => {
  const campaigns = await new InMemoryCampaignRepository().list({ status: "PUBLISHED" });

  assert.ok(campaigns.length > 0);
  for (const campaign of campaigns) {
    assert.equal(
      donationSchema.safeParse(validDonation({ campaignId: campaign.id })).success,
      true,
    );
  }
});

test("calculates the disclosed net display amount after the R$ 500 threshold", async () => {
  assert.equal(calculateNetDisplayAmount(500), 500);
  assert.equal(calculateNetDisplayAmount(501), 500.7);
  assert.equal(calculateNetDisplayAmount(1000), 850);
  assert.throws(() => calculateNetDisplayAmount(-1), /não negativo e finito/);

  const campaign = await new InMemoryCampaignRepository().findById(
    "00000000-0000-4000-8000-000000000001",
  );
  assert.equal(campaign?.netRaisedAmount, 13275);
  assert.equal(campaign && "grossRaisedAmount" in campaign, false);
});

test("paginates the donation history in stable groups of at most 25", async () => {
  const donations = new InMemoryDonationRepository();
  const suffix = crypto.randomUUID();
  for (let index = 0; index < 30; index += 1) {
    await donations.create({
      campaignId: null,
      donorName: `Doador ${index}`,
      donorEmail: null,
      amount: 1,
      refundedAmount: 0,
      paymentMethod: "PIX",
      paymentStatus: "PENDING",
      gateway: "ASAAS",
      gatewayCheckoutId: null,
      gatewayCheckoutUrl: null,
      gatewayPaymentId: `pay_page_${suffix}_${index}`,
      attemptStatus: "READY",
      paidAt: null,
    });
  }

  const firstPage = await donations.listHistoryPage({ limit: 25 });
  assert.equal(firstPage.donations.length, 25);
  assert.equal(firstPage.hasMore, true);

  const last = firstPage.donations[firstPage.donations.length - 1];
  assert.ok(last);
  const secondPage = await donations.listHistoryPage({
    limit: 25,
    cursor: { createdAt: last.createdAt, id: last.id },
    direction: "next",
  });
  assert.ok(secondPage.donations.length > 0);
  assert.equal(
    firstPage.donations.some((donation) =>
      secondPage.donations.some((nextDonation) => nextDonation.id === donation.id),
    ),
    false,
  );

  const first = secondPage.donations[0];
  assert.ok(first);
  const returnedPage = await donations.listHistoryPage({
    limit: 25,
    cursor: { createdAt: first.createdAt, id: first.id },
    direction: "previous",
  });
  assert.deepEqual(
    returnedPage.donations.map((donation) => donation.id),
    firstPage.donations.map((donation) => donation.id),
  );
});

test("computes admin dashboard metrics without loading the complete donation history", async () => {
  const donations = new InMemoryDonationRepository();
  const before = await donations.getAdminSummary();
  const suffix = crypto.randomUUID();

  await donations.create({
    campaignId: null,
    donorName: "Pagamento recebido",
    donorEmail: null,
    amount: 17,
    refundedAmount: 0,
    paymentMethod: "PIX",
    paymentStatus: "RECEIVED",
    gateway: "ASAAS",
    gatewayCheckoutId: null,
    gatewayCheckoutUrl: null,
    gatewayPaymentId: `pay_summary_received_${suffix}`,
    attemptStatus: "READY",
    paidAt: new Date().toISOString(),
  });
  await donations.create({
    campaignId: null,
    donorName: "Pagamento pendente",
    donorEmail: null,
    amount: 23,
    refundedAmount: 0,
    paymentMethod: "PIX",
    paymentStatus: "PENDING",
    gateway: "ASAAS",
    gatewayCheckoutId: null,
    gatewayCheckoutUrl: null,
    gatewayPaymentId: `pay_summary_pending_${suffix}`,
    attemptStatus: "READY",
    paidAt: null,
  });

  const after = await donations.getAdminSummary();
  assert.equal(after.totalRaised, before.totalRaised + 17);
  assert.equal(after.confirmedCount, before.confirmedCount + 1);
  assert.equal(after.pendingCount, before.pendingCount + 1);
});

test("deletes existing campaigns and articles and reports missing records", async () => {
  const campaigns = new InMemoryCampaignRepository();
  const articles = new InMemoryArticleRepository();
  const suffix = crypto.randomUUID();

  const campaign = await campaigns.create({
    title: "Campanha de exclusão",
    slug: `campanha-exclusao-${suffix}`,
    description: "Campanha temporária de teste.",
    content: "",
    coverImage: null,
    goalAmount: 100,
    status: "DRAFT",
    featured: false,
    publishedAt: null,
  });
  await campaigns.delete(campaign.id);
  assert.equal(await campaigns.findById(campaign.id), null);
  await assert.rejects(campaigns.delete(campaign.id), /não encontrada ou já excluída/);

  const article = await articles.create({
    title: "Artigo de exclusão",
    slug: `artigo-exclusao-${suffix}`,
    excerpt: "Artigo temporário de teste.",
    content: "Conteúdo.",
    coverImage: null,
    category: "Teste",
    status: "DRAFT",
    publishedAt: null,
  });
  await articles.delete(article.id);
  assert.equal(await articles.findById(article.id), null);
  await assert.rejects(articles.delete(article.id), /não encontrado ou já excluído/);
});

test("normalizes CPF/CNPJ for Asaas and reuses only a matching customer", async () => {
  configureSandbox();
  const calls: Array<{ url: string; body: string | null }> = [];
  globalThis.fetch = (async (input, init) => {
    calls.push({
      url: String(input),
      body: typeof init?.body === "string" ? init.body : null,
    });
    if (calls.length === 1) {
      return Response.json({
        data: [{ id: "cus_existing", cpfCnpj: "52998224725" }],
      });
    }
    return Response.json({ id: "cus_created" });
  }) as typeof fetch;

  const customerId = await findOrCreateCustomer(
    " Joana da Silva ",
    "JOANA@example.com",
    "529.982.247-25",
    "attempt-test",
  );

  assert.equal(customerId, "cus_existing");
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /email=joana%40example\.com/);
});

test("creates a Pix payment and retrieves its QR code using the official API endpoints", async () => {
  configureSandbox();
  const calls: Array<{ url: string; method: string; body: string | null }> = [];
  globalThis.fetch = (async (input, init) => {
    calls.push({
      url: String(input),
      method: init?.method ?? "GET",
      body: typeof init?.body === "string" ? init.body : null,
    });
    if (calls.length === 1) return Response.json({ id: "pay_pix_test" });
    return Response.json({
      encodedImage: "=aGVsbG8=",
      payload: "000201-pix-copy-paste",
      expirationDate: "2026-12-02T23:59:59Z",
    });
  }) as typeof fetch;

  const payment = await createPixPayment({
    customerId: "cus_test",
    amount: 25.5,
    description: "Doação teste",
    externalReference: "e79b1e29-927a-4a0b-9a57-8213ce97f754",
    attemptId: "e79b1e29-927a-4a0b-9a57-8213ce97f754",
  });
  const qrCode = await getPixQrCode(payment.id, "attempt-test");
  const payload = JSON.parse(calls[0].body ?? "{}") as Record<string, unknown>;

  assert.equal(payment.id, "pay_pix_test");
  assert.equal(calls[0].url, "https://api-sandbox.asaas.com/v3/payments");
  assert.equal(calls[0].method, "POST");
  assert.equal(payload.billingType, "PIX");
  assert.equal(payload.value, 25.5);
  assert.equal(payload.externalReference, "e79b1e29-927a-4a0b-9a57-8213ce97f754");
  assert.match(String(payload.dueDate), /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(calls[1].url, "https://api-sandbox.asaas.com/v3/payments/pay_pix_test/pixQrCode");
  assert.equal(qrCode.encodedImage, "aGVsbG8=");
  assert.equal(qrCode.payload, "000201-pix-copy-paste");
});

test("reads only completed refund amounts from the authoritative Asaas payment response", async () => {
  configureSandbox();
  let requestUrl = "";
  globalThis.fetch = (async (input) => {
    requestUrl = String(input);
    return Response.json({
      refunds: [
        { status: "DONE", value: 5 },
        { status: "PENDING", value: 3 },
      ],
    });
  }) as typeof fetch;

  assert.equal(await getPaymentRefundedAmount("pay_partial_test", "attempt-test"), 5);
  assert.equal(requestUrl, "https://api-sandbox.asaas.com/v3/payments/pay_partial_test");
});

test("creates a card checkout with an external donation reference", async () => {
  configureSandbox();
  let requestBody: Record<string, unknown> = {};
  globalThis.fetch = (async (_input, init) => {
    requestBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return Response.json({
      id: "checkout_test",
      link: "https://sandbox.asaas.com/checkoutSession/show/checkout_test",
    });
  }) as typeof fetch;

  const checkout = await createCheckout({
    amount: 50,
    description: "Doação de teste",
    returnUrl: "https://example.test/retorno",
    cancelUrl: "https://example.test/cancelar",
    billingType: "CREDIT_CARD",
    externalReference: "e79b1e29-927a-4a0b-9a57-8213ce97f754",
    attemptId: "attempt-test",
  });

  assert.deepEqual(requestBody.billingTypes, ["CREDIT_CARD"]);
  assert.equal("customer" in requestBody, false);
  assert.equal("customerData" in requestBody, false);
  assert.equal(requestBody.externalReference, "e79b1e29-927a-4a0b-9a57-8213ce97f754");
  assert.equal(checkout.checkoutUrl, "https://sandbox.asaas.com/checkoutSession/show/checkout_test");
});

test("preserves sanitized Asaas rejection details in the error and structured log", async () => {
  configureSandbox();
  let loggedMetadata: Record<string, unknown> | undefined;
  console.error = (_message, metadata) => {
    loggedMetadata = metadata as Record<string, unknown>;
  };
  globalThis.fetch = (async () => Response.json({
    errors: [{
      code: "invalid_customer",
      description: "CPF 529.982.247-25 e e-mail teste@example.com inválidos",
    }],
  }, { status: 400 })) as typeof fetch;

  await assert.rejects(
    createPixPayment({
      customerId: "cus_test",
      amount: 25,
      description: "Doação para CPF 529.982.247-25",
      externalReference: "e79b1e29-927a-4a0b-9a57-8213ce97f754",
      attemptId: "attempt-test",
    }),
    (error: unknown) =>
      error instanceof AsaasRequestError &&
      error.outcome === "rejected" &&
      error.status === 400 &&
      error.code === "invalid_customer" &&
      error.message.includes("[documento redigido]") &&
      error.message.includes("[e-mail redigido]") &&
      !error.message.includes("529.982.247-25") &&
      !error.message.includes("teste@example.com"),
  );
  assert.deepEqual(loggedMetadata?.errorCodes, ["invalid_customer"]);
  assert.deepEqual(loggedMetadata?.errorDescriptions, [
    "CPF [documento redigido] e e-mail [e-mail redigido] inválidos",
  ]);
});

test("treats Asaas outages and timeouts as uncertain outcomes", async () => {
  configureSandbox();
  console.error = () => undefined;
  globalThis.fetch = (async () => Response.json({}, { status: 503 })) as typeof fetch;
  await assert.rejects(
    createPixPayment({
      customerId: "cus_test",
      amount: 25,
      description: "Doação",
      externalReference: "e79b1e29-927a-4a0b-9a57-8213ce97f754",
      attemptId: "attempt-test",
    }),
    (error: unknown) => error instanceof AsaasRequestError && error.outcome === "unknown",
  );

  const timeout = new Error("timeout");
  timeout.name = "TimeoutError";
  globalThis.fetch = (async () => {
    throw timeout;
  }) as typeof fetch;
  await assert.rejects(
    createPixPayment({
      customerId: "cus_test",
      amount: 25,
      description: "Doação",
      externalReference: "e79b1e29-927a-4a0b-9a57-8213ce97f754",
      attemptId: "attempt-test",
    }),
    (error: unknown) => error instanceof AsaasRequestError && error.outcome === "unknown",
  );
});

test("claims payment attempts once and rejects idempotency-key reuse with changed data", async () => {
  const donations = new InMemoryDonationRepository();
  const idempotencyKey = crypto.randomUUID();
  const input = createAttemptInput(idempotencyKey);
  const first = await donations.claimAttempt(input);
  const duplicate = await donations.claimAttempt(input);

  assert.equal(first.claimed, true);
  assert.equal(first.attemptStatus, "CREATING");
  assert.equal(duplicate.claimed, false);
  assert.equal(duplicate.donationId, first.donationId);
  assert.equal(await donations.findById(first.donationId), null);

  await assert.rejects(
    donations.claimAttempt({ ...input, requestFingerprint: "different-fingerprint" }),
    /dados desta tentativa mudaram/,
  );

  await donations.finishAttempt({
    donationId: first.donationId,
    attemptStatus: "REJECTED",
  });
  assert.equal(await donations.findById(first.donationId), null);

  const retry = await donations.claimAttempt(input);
  assert.equal(retry.claimed, true);
  await donations.finishAttempt({
    donationId: first.donationId,
    attemptStatus: "READY",
    paymentId: "pay_ready_test",
    donorName: input.donorName,
    donorEmail: input.donorEmail,
  });
  const persistedDonation = await donations.findById(first.donationId);
  assert.equal(persistedDonation?.gatewayPaymentId, "pay_ready_test");
  assert.equal(persistedDonation?.donorName, input.donorName);
});

test("creates donation from an accepted webhook that arrives before checkout persistence", async () => {
  const donations = new InMemoryDonationRepository();
  const events = new InMemoryPaymentEventRepository();
  const attempt = await donations.claimAttempt(createAttemptInput(crypto.randomUUID()));

  const result = await events.processAsaasEvent({
    eventId: "evt-before-persistence",
    eventType: "PAYMENT_CREATED",
    paymentId: "pay-before-persistence",
    externalReference: attempt.donationId,
  });

  assert.equal(result.processed, true);
  assert.equal(result.donationId, attempt.donationId);
  assert.equal((await donations.findById(attempt.donationId))?.gatewayPaymentId, "pay-before-persistence");
  assert.equal((await donations.findAttemptById(attempt.donationId))?.attempt.attemptStatus, "READY");
});

test("deduplicates webhook events and prevents stale pending events from downgrading a received payment", async () => {
  const donations = new InMemoryDonationRepository();
  const events = new InMemoryPaymentEventRepository();
  const attempt = await donations.claimAttempt(createAttemptInput(crypto.randomUUID()));
  await donations.finishAttempt({
    donationId: attempt.donationId,
    attemptStatus: "READY",
    paymentId: "pay_webhook_test",
  });

  const created = await events.processAsaasEvent({
    eventId: "evt-created-test",
    eventType: "PAYMENT_CREATED",
    paymentId: "pay_webhook_test",
    externalReference: attempt.donationId,
  });
  assert.equal(created.processed, true);
  assert.equal((await donations.findById(attempt.donationId))?.paymentStatus, "PENDING");

  const received = await events.processAsaasEvent({
    eventId: "evt-received-test",
    eventType: "PAYMENT_RECEIVED",
    paymentId: "pay_webhook_test",
    externalReference: attempt.donationId,
  });
  assert.equal(received.processed, true);
  assert.equal((await donations.findById(attempt.donationId))?.paymentStatus, "RECEIVED");

  const duplicate = await events.processAsaasEvent({
    eventId: "evt-received-test",
    eventType: "PAYMENT_RECEIVED",
    paymentId: "pay_webhook_test",
    externalReference: attempt.donationId,
  });
  assert.equal(duplicate.duplicate, true);

  await events.processAsaasEvent({
    eventId: "evt-stale-overdue-test",
    eventType: "PAYMENT_OVERDUE",
    paymentId: "pay_webhook_test",
    externalReference: attempt.donationId,
  });
  assert.equal((await donations.findById(attempt.donationId))?.paymentStatus, "RECEIVED");
});

test("tracks partial refunds and ignores stale payment events after a partial refund", async () => {
  const donations = new InMemoryDonationRepository();
  const events = new InMemoryPaymentEventRepository();
  const attempt = await donations.claimAttempt(createAttemptInput(crypto.randomUUID()));
  await donations.finishAttempt({
    donationId: attempt.donationId,
    attemptStatus: "READY",
    paymentId: "pay_partial_refund_test",
  });
  await events.processAsaasEvent({
    eventId: "evt-partial-refund-test",
    eventType: "PAYMENT_PARTIALLY_REFUNDED",
    paymentId: "pay_partial_refund_test",
    externalReference: attempt.donationId,
    refundedAmount: 5,
  });

  const partiallyRefunded = await donations.findById(attempt.donationId);
  assert.equal(partiallyRefunded?.paymentStatus, "PARTIALLY_REFUNDED");
  assert.equal(partiallyRefunded?.refundedAmount, 5);

  await events.processAsaasEvent({
    eventId: "evt-stale-received-after-refund",
    eventType: "PAYMENT_RECEIVED",
    paymentId: "pay_partial_refund_test",
    externalReference: attempt.donationId,
  });
  const afterStaleEvent = await donations.findById(attempt.donationId);
  assert.equal(afterStaleEvent?.paymentStatus, "PARTIALLY_REFUNDED");
  assert.equal(afterStaleEvent?.refundedAmount, 5);
});

test("enforces in-memory rate limits and surfaces Supabase attempt-update failures", async () => {
  const donations = new InMemoryDonationRepository();
  const rateIdentity = crypto.randomUUID();
  for (let index = 0; index < 5; index += 1) {
    assert.equal(await donations.consumeRateLimit(rateIdentity, 5), true);
  }
  assert.equal(await donations.consumeRateLimit(rateIdentity, 5), false);

  const supabaseClient = {
    rpc: async () => ({ data: null, error: { message: "private database detail" } }),
  } as unknown as SupabaseClient;
  const repository = new SupabaseDonationRepository(supabaseClient);
  await assert.rejects(
    repository.finishAttempt({ donationId: crypto.randomUUID(), attemptStatus: "UNKNOWN" }),
    /Não foi possível atualizar a tentativa de doação/,
  );
});
