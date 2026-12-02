import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getPaymentRefundedAmount } from "@/lib/asaas/client";
import { repositories } from "@/lib/repositories";

const webhookEventSchema = z.object({
  id: z.string().min(1).max(200),
  event: z.string().min(1).max(100),
  checkout: z.object({
    id: z.string().min(1).max(200).optional(),
    externalReference: z.string().max(200).optional(),
  }).passthrough().optional(),
  payment: z.object({
    id: z.string().min(1).max(200).optional(),
    externalReference: z.string().max(200).optional(),
  }).passthrough().optional(),
}).passthrough();

function isValidWebhookToken(received: string | null, expected: string): boolean {
  if (!received) return false;
  const receivedBytes = Buffer.from(received);
  const expectedBytes = Buffer.from(expected);
  return receivedBytes.length === expectedBytes.length &&
    timingSafeEqual(receivedBytes, expectedBytes);
}

export async function POST(request: Request) {
  const expectedToken = process.env.ASAAS_WEBHOOK_TOKEN;
  if (!expectedToken) {
    return NextResponse.json({ error: "Webhook não configurado." }, { status: 500 });
  }

  if (!isValidWebhookToken(request.headers.get("asaas-access-token"), expectedToken)) {
    return NextResponse.json({ error: "Token inválido." }, { status: 401 });
  }

  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > 1_000_000) {
    return NextResponse.json({ error: "Corpo muito grande." }, { status: 413 });
  }

  let body: unknown;
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 1_000_000) {
      return NextResponse.json({ error: "Corpo muito grande." }, { status: 413 });
    }
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Corpo inválido." }, { status: 400 });
  }

  const parsed = webhookEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Evento incompleto." }, { status: 400 });
  }

  const { id: eventId, event: eventType, checkout, payment } = parsed.data;
  if (eventType === "PAYMENT_PARTIALLY_REFUNDED" && !payment?.id) {
    return NextResponse.json({ error: "Evento de estorno incompleto." }, { status: 400 });
  }
  const startedAt = Date.now();
  try {
    const refundedAmount = eventType === "PAYMENT_PARTIALLY_REFUNDED" && payment?.id
      ? await getPaymentRefundedAmount(payment.id)
      : undefined;
    const result = await repositories.paymentEvents.processAsaasEvent({
      eventId,
      eventType,
      checkoutId: checkout?.id,
      paymentId: payment?.id,
      externalReference: payment?.externalReference ?? checkout?.externalReference,
      refundedAmount,
    });

    console.info("[asaas] webhook processed", {
      attemptId: result.donationId ?? undefined,
      eventType,
      stage: "webhook",
      operation: "process_event",
      duplicate: result.duplicate,
      processed: result.processed,
      durationMs: Date.now() - startedAt,
    });

    return NextResponse.json({
      received: true,
      duplicate: result.duplicate,
      processed: result.processed,
    });
  } catch (caught) {
    console.error("[asaas] webhook processing failed", {
      stage: "webhook",
      operation: "process_event",
      status: 500,
      errorName: caught instanceof Error ? caught.name : "UnknownError",
      durationMs: Date.now() - startedAt,
    });
    return NextResponse.json({ error: "Erro ao processar o webhook." }, { status: 500 });
  }
}
