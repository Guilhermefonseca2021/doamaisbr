import { z } from "zod";
import { isValidCpfCnpj } from "@/lib/validations/donation";

const DEFAULT_ASAAS_API_URL = "https://api-sandbox.asaas.com/v3";
const TRANSPARENT_PIXEL =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Jx8AAAAASUVORK5CYII=";

type AsaasErrorDetail = {
  code?: string;
  description?: string;
};

export class AsaasRequestError extends Error {
  constructor(
    message: string,
    readonly outcome: "rejected" | "unknown",
    readonly status?: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "AsaasRequestError";
  }
}

export type AsaasCustomer = {
  id: string;
  cpfCnpj?: string | null;
};

export type AsaasCheckout = {
  id: string;
  checkoutUrl: string;
};

export async function getPaymentRefundedAmount(paymentId: string, attemptId?: string): Promise<number> {
  const response = await asaasRequest<unknown>(
    `/payments/${encodeURIComponent(paymentId)}`,
    {},
    { attemptId, operation: "retrieve_payment_refunds" },
  );
  const result = z.object({
    refunds: z.array(z.object({
      value: z.number().positive(),
      status: z.string(),
    }).passthrough()).nullable().optional(),
  }).safeParse(response);
  if (!result.success || !result.data.refunds) {
    throw new AsaasRequestError(
      "O Asaas não retornou os dados necessários para confirmar o estorno.",
      "unknown",
    );
  }

  const refundedAmount = result.data.refunds
    .filter((refund) => refund.status === "DONE")
    .reduce((total, refund) => total + refund.value, 0);
  if (refundedAmount <= 0) {
    throw new AsaasRequestError(
      "O Asaas ainda não confirmou o valor do estorno.",
      "unknown",
    );
  }
  return refundedAmount;
}

export async function cancelPendingPayment(paymentId: string, attemptId: string): Promise<void> {
  const payment = await asaasRequest<unknown>(
    `/payments/${encodeURIComponent(paymentId)}`,
    {},
    { attemptId, operation: "verify_payment_before_campaign_deletion" },
  );
  const parsedPayment = z.object({
    id: z.string().min(1),
    status: z.string().min(1),
  }).safeParse(payment);
  if (!parsedPayment.success || parsedPayment.data.id !== paymentId) {
    throw new AsaasRequestError(
      "O Asaas não confirmou o status da cobrança. Nenhum registro foi excluído.",
      "unknown",
    );
  }
  if (!["PENDING", "OVERDUE"].includes(parsedPayment.data.status)) {
    throw new AsaasRequestError(
      parsedPayment.data.status === "CONFIRMED" || parsedPayment.data.status === "RECEIVED"
        ? "O Asaas indica que este pagamento foi processado. A campanha e o histórico foram preservados."
        : "O Asaas indica que a cobrança não está aberta. Nenhum registro foi excluído.",
      "unknown",
    );
  }

  const deletion = await asaasRequest<unknown>(
    `/payments/${encodeURIComponent(paymentId)}`,
    { method: "DELETE" },
    { attemptId, operation: "cancel_payment_before_campaign_deletion" },
  );
  const parsedDeletion = z.object({
    id: z.string().min(1),
    deleted: z.literal(true),
  }).safeParse(deletion);
  if (!parsedDeletion.success || parsedDeletion.data.id !== paymentId) {
    throw new AsaasRequestError(
      "O Asaas não confirmou o cancelamento da cobrança. Nenhum registro foi excluído.",
      "unknown",
    );
  }
}

export async function cancelActiveCheckout(checkoutId: string, attemptId: string): Promise<void> {
  let checkout: unknown;
  try {
    checkout = await asaasRequest<unknown>(
      `/checkouts/${encodeURIComponent(checkoutId)}/cancel`,
      { method: "POST" },
      { attemptId, operation: "cancel_checkout_before_campaign_deletion" },
    );
  } catch (caught) {
    if (
      caught instanceof AsaasRequestError &&
      caught.status === 400 &&
      caught.message.toLowerCase().includes("checkout não está ativo")
    ) {
      throw new AsaasRequestError(
        "O Asaas informou que o checkout não está ativo. Ele pode ter sido cancelado, expirado ou pago. Como não é possível confirmar o estado por esta resposta, os registros foram preservados. Confira os webhooks CHECKOUT_CANCELED, CHECKOUT_EXPIRED e CHECKOUT_PAID e tente novamente após a sincronização.",
        "unknown",
        caught.status,
        caught.code,
      );
    }
    throw caught;
  }

  const parsed = z.object({
    id: z.string().min(1),
    status: z.string().min(1),
  }).safeParse(checkout);
  if (!parsed.success || parsed.data.id !== checkoutId) {
    throw new AsaasRequestError(
      "O Asaas não confirmou o cancelamento do checkout. Nenhum registro foi excluído.",
      "unknown",
    );
  }
  if (parsed.data.status === "PAID") {
    throw new AsaasRequestError(
      "O Asaas informa que o checkout foi pago. A campanha e o histórico foram preservados.",
      "unknown",
    );
  }
  if (!["CANCELED", "EXPIRED"].includes(parsed.data.status)) {
    throw new AsaasRequestError(
      "O Asaas não confirmou que o checkout foi cancelado. Nenhum registro foi excluído.",
      "unknown",
    );
  }
}

function getAsaasApiUrl(): URL {
  const rawUrl = process.env.ASAAS_API_URL ||
    (process.env.NODE_ENV === "production" ? "" : DEFAULT_ASAAS_API_URL);
  if (!rawUrl) {
    throw new Error("ASAAS_API_URL deve ser configurada explicitamente em produção.");
  }
  let url: URL;

  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("ASAAS_API_URL deve ser uma URL válida do Asaas.");
  }

  const allowedHosts = new Set(["api-sandbox.asaas.com", "api.asaas.com"]);
  if (
    url.protocol !== "https:" ||
    !allowedHosts.has(url.hostname) ||
    !["/v3", "/v3/"].includes(url.pathname) ||
    url.port ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error("ASAAS_API_URL deve usar HTTPS e um domínio oficial do Asaas.");
  }

  return url;
}

function parseAsaasErrorDetails(body: string): AsaasErrorDetail[] {
  if (!body) return [];

  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch (caught) {
    if (caught instanceof SyntaxError) return [];
    throw caught;
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("errors" in payload) ||
    !Array.isArray(payload.errors)
  ) {
    return [];
  }

  return payload.errors.flatMap((item): AsaasErrorDetail[] => {
    if (typeof item !== "object" || item === null) return [];

    const detail: AsaasErrorDetail = {};
    if ("code" in item && typeof item.code === "string") {
      detail.code = item.code.slice(0, 80);
    }
    if ("description" in item && typeof item.description === "string") {
      detail.description = item.description.replace(/[\r\n]+/g, " ").slice(0, 300);
    }

    return detail.code || detail.description ? [detail] : [];
  });
}

function collectRequestStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(collectRequestStrings);
  if (typeof value !== "object" || value === null) return [];
  return Object.values(value).flatMap(collectRequestStrings);
}

function getRequestBodyStrings(body: RequestInit["body"]): string[] {
  if (typeof body !== "string") return [];
  try {
    return collectRequestStrings(JSON.parse(body) as unknown)
      .filter((value) => value.length >= 3)
      .sort((left, right) => right.length - left.length);
  } catch {
    return [];
  }
}

function sanitizeAsaasDescription(description: string, requestValues: string[]): string {
  let safeDescription = description
    .replace(/[\r\n]+/g, " ")
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[e-mail redigido]")
    .replace(/\b\d(?:[\s./-]*\d){10,13}\b/g, "[documento redigido]");

  for (const value of requestValues) {
    safeDescription = safeDescription.split(value).join("[dado redigido]");
  }

  return safeDescription.slice(0, 300);
}

async function asaasRequest<T>(
  path: string,
  options: RequestInit = {},
  context: { attemptId?: string; operation: string },
): Promise<T> {
  const apiKey = process.env.ASAAS_API_KEY?.trim();
  if (!apiKey) {
    throw new AsaasRequestError(
      "A configuração de pagamentos não está completa no servidor. Fale com o suporte.",
      "rejected",
    );
  }

  let apiUrl: string;
  try {
    apiUrl = getAsaasApiUrl().toString().replace(/\/+$/, "");
  } catch (caught) {
    throw new AsaasRequestError(
      caught instanceof Error
        ? caught.message
        : "A URL da API do Asaas não está configurada corretamente.",
      "rejected",
    );
  }
  const startedAt = Date.now();
  let response: Response;
  try {
    response = await fetch(`${apiUrl}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "DoacoesPro",
        access_token: apiKey,
        ...options.headers,
      },
      signal: AbortSignal.timeout(15_000),
    });
  } catch (caught) {
    const isTimeout = caught instanceof Error && caught.name === "TimeoutError";
    console.error("[asaas] API transport failure", {
      path: path.split("?")[0],
      attemptId: context.attemptId,
      operation: context.operation,
      errorName: caught instanceof Error ? caught.name : "UnknownError",
      durationMs: Date.now() - startedAt,
    });
    throw new AsaasRequestError(
      isTimeout
        ? "O Asaas demorou para responder. A tentativa pode estar em processamento; verifique antes de tentar novamente."
        : "Não foi possível confirmar a resposta do Asaas. Verifique a tentativa antes de enviar novamente.",
      "unknown",
    );
  }

  if (!response.ok) {
    const responseBody = await response.text();
    const errors = parseAsaasErrorDetails(responseBody);
    const errorCodes = errors.flatMap((error) => error.code ? [error.code] : []);
    const requestValues = getRequestBodyStrings(options.body);
    const descriptions = errors.flatMap((error) =>
      error.description
        ? [sanitizeAsaasDescription(error.description, requestValues)]
        : [],
    );

    console.error("[asaas] API request rejected", {
      path: path.split("?")[0],
      attemptId: context.attemptId,
      operation: context.operation,
      status: response.status,
      errorCodes,
      errorDescriptions: descriptions,
      durationMs: Date.now() - startedAt,
    });

    const detail = descriptions.join(" ");
    const message = response.status === 401
      ? "O Asaas recusou a autenticação. Confira se a chave corresponde ao ambiente configurado."
      : response.status === 429
        ? "O Asaas limitou temporariamente as solicitações. Aguarde antes de tentar novamente."
        : response.status >= 500
          ? "O Asaas está temporariamente indisponível. Verifique a tentativa antes de enviar novamente."
          : detail
            ? `O Asaas não aceitou os dados enviados: ${detail}`
            : `O Asaas recusou a solicitação (HTTP ${response.status}) e não informou o motivo.`;

    throw new AsaasRequestError(
      message,
      response.status >= 500 || response.status === 408 ? "unknown" : "rejected",
      response.status,
      errorCodes[0],
    );
  }

  try {
    return (await response.json()) as T;
  } catch (caught) {
    console.error("[asaas] API returned an invalid success response", {
      path: path.split("?")[0],
      attemptId: context.attemptId,
      operation: context.operation,
      status: response.status,
      errorName: caught instanceof Error ? caught.name : "UnknownError",
      durationMs: Date.now() - startedAt,
    });
    throw new AsaasRequestError(
      "O Asaas retornou uma resposta inesperada. Verifique a tentativa antes de enviar novamente.",
      "unknown",
      response.status,
    );
  }
}

function getCheckoutUrl(id: string, link: string | null | undefined): string {
  if (link) {
    let url: URL;
    try {
      url = new URL(link);
    } catch {
      throw new AsaasRequestError("O Asaas retornou um link de checkout inválido.", "unknown");
    }

    const checkoutHosts = new Set(["sandbox.asaas.com", "asaas.com", "www.asaas.com"]);
    if (url.protocol !== "https:" || !checkoutHosts.has(url.hostname) || url.username || url.password) {
      throw new AsaasRequestError("O Asaas retornou um link de checkout inesperado.", "unknown");
    }
    return url.toString();
  }

  const apiUrl = getAsaasApiUrl();
  const checkoutHost = apiUrl.hostname === "api-sandbox.asaas.com"
    ? "https://sandbox.asaas.com"
    : "https://asaas.com";
  return `${checkoutHost}/checkoutSession/show/${encodeURIComponent(id)}`;
}

export async function findOrCreateCustomer(
  donorName: string,
  donorEmail: string,
  cpfCnpj: string,
  attemptId?: string,
): Promise<string> {
  const normalizedCpfCnpj = cpfCnpj.replace(/\D/g, "");
  if (!isValidCpfCnpj(normalizedCpfCnpj)) {
    throw new AsaasRequestError("Informe um CPF ou CNPJ válido para criar o pagador.", "rejected");
  }

  const normalizedEmail = donorEmail.trim().toLowerCase();
  const customers = await asaasRequest<unknown>(
    `/customers?email=${encodeURIComponent(normalizedEmail)}`,
    {},
    { attemptId, operation: "find_customer" },
  );

  const customerList = z.object({
    data: z.array(z.object({
      id: z.string().min(1),
      cpfCnpj: z.string().nullable().optional(),
    })),
  }).safeParse(customers);
  if (!customerList.success) {
    throw new AsaasRequestError("O Asaas retornou uma lista de clientes inválida.", "unknown");
  }

  const matchingCustomer = customerList.data.data.find(
    (customer) => customer.cpfCnpj?.replace(/\D/g, "") === normalizedCpfCnpj,
  );
  if (matchingCustomer) {
    return matchingCustomer.id;
  }

  const created = await asaasRequest<unknown>(
    "/customers",
    {
      method: "POST",
      body: JSON.stringify({
        name: donorName.trim(),
        email: normalizedEmail,
        cpfCnpj: normalizedCpfCnpj,
      }),
    },
    { attemptId, operation: "create_customer" },
  );
  const customer = z.object({ id: z.string().min(1) }).safeParse(created);
  if (!customer.success) {
    throw new AsaasRequestError("O Asaas não retornou um identificador de cliente válido.", "unknown");
  }
  return customer.data.id;
}

export async function createCheckout({
  amount,
  description,
  returnUrl,
  cancelUrl,
  billingType,
  externalReference,
  attemptId,
}: {
  amount: number;
  description: string;
  returnUrl: string;
  cancelUrl: string;
  billingType?: "PIX" | "CREDIT_CARD";
  externalReference: string;
  attemptId: string;
}): Promise<AsaasCheckout> {
  const checkout = await asaasRequest<unknown>(
    "/checkouts",
    {
      method: "POST",
      body: JSON.stringify({
        billingTypes: [billingType ?? "PIX"],
        chargeTypes: ["DETACHED"],
        minutesToExpire: 30,
        externalReference,
        items: [
          {
            name: `Doação ${description}`.slice(0, 30),
            description: description.slice(0, 150),
            quantity: 1,
            value: amount,
            imageBase64: TRANSPARENT_PIXEL,
          },
        ],
        callback: {
          successUrl: returnUrl,
          cancelUrl,
          expiredUrl: cancelUrl,
        },
      }),
    },
    { attemptId, operation: "create_checkout" },
  );

  const parsed = z.object({
    id: z.string().min(1),
    link: z.string().url().nullable().optional(),
  }).safeParse(checkout);
  if (!parsed.success) {
    throw new AsaasRequestError("O Asaas não retornou um checkout válido.", "unknown");
  }

  return {
    id: parsed.data.id,
    checkoutUrl: getCheckoutUrl(parsed.data.id, parsed.data.link),
  };
}

export type AsaasPixQrCode = {
  encodedImage: string;
  payload: string;
  expirationDate: string | null;
};

function getPixDueDate(): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const dateParts = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const tomorrow = new Date(Date.UTC(
    Number(dateParts.year),
    Number(dateParts.month) - 1,
    Number(dateParts.day) + 1,
  ));
  return tomorrow.toISOString().slice(0, 10);
}

export async function createPixPayment(input: {
  customerId: string;
  amount: number;
  description: string;
  externalReference: string;
  attemptId: string;
}): Promise<{ id: string }> {
  const response = await asaasRequest<unknown>(
    "/payments",
    {
      method: "POST",
      body: JSON.stringify({
        customer: input.customerId,
        billingType: "PIX",
        value: input.amount,
        dueDate: getPixDueDate(),
        description: input.description.slice(0, 500),
        externalReference: input.externalReference,
      }),
    },
    { attemptId: input.attemptId, operation: "create_pix_payment" },
  );
  const payment = z.object({ id: z.string().min(1) }).safeParse(response);
  if (!payment.success) {
    throw new AsaasRequestError("O Asaas não retornou uma cobrança Pix válida.", "unknown");
  }
  return payment.data;
}

export async function getPixQrCode(
  paymentId: string,
  attemptId: string,
): Promise<AsaasPixQrCode> {
  const response = await asaasRequest<unknown>(
    `/payments/${encodeURIComponent(paymentId)}/pixQrCode`,
    {},
    { attemptId, operation: "get_pix_qr_code" },
  );
  const parsed = z.object({
    encodedImage: z.string().min(1),
    payload: z.string().min(1),
    expirationDate: z.string().nullable().optional(),
  }).safeParse(response);
  if (!parsed.success) {
    throw new AsaasRequestError("O Asaas retornou um QR Code Pix inválido.", "unknown");
  }
  return {
    encodedImage: parsed.data.encodedImage.replace(/^data:image\/png;base64,/i, "").replace(/^=/, ""),
    payload: parsed.data.payload,
    expirationDate: parsed.data.expirationDate ?? null,
  };
}

