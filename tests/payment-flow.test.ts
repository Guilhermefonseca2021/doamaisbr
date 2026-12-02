import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  AsaasRequestError,
  createCheckout,
  createPixPayment,
  findOrCreateCustomer,
  getPaymentRefundedAmount,
  getPixQrCode,
} from "@/lib/asaas/client";
import {
  InMemoryCampaignRepository,
  InMemoryDonationRepository,
  InMemoryPaymentEventRepository,
} from "@/lib/repositories/adapters/in-memory.repository";
import { SupabaseDonationRepository } from "@/lib/repositories/adapters/supabase.repository";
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
