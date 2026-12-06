"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { donate, resumeDonationAttempt } from "@/lib/actions/donations";
import {
  MAX_DONATION,
  MIN_DONATION,
  formatCpfCnpj,
  parseDonationAmount,
  suggestedAmounts,
} from "@/lib/validations/donation";
import type { PaymentStatus } from "@/types/domain";

type PixDetails = {
  encodedImage: string;
  payload: string;
  expirationDate: string | null;
};

type ActiveAttempt = {
  donationId: string;
  method: "PIX" | "PIX_PENDING_QR" | "CREDIT_CARD";
  paymentStatus: PaymentStatus;
  attemptStatus: "CREATING" | "READY" | "REJECTED" | "UNKNOWN";
  pix: PixDetails | null;
  checkoutUrl: string | null;
  qrPending: boolean;
  qrMessage: string | null;
};

type DonationFormProps = {
  campaignId: string;
  campaignSlug: string;
  campaignTitle: string;
};

const paymentStatusLabels: Record<PaymentStatus, string> = {
  PENDING: "Aguardando pagamento",
  CONFIRMED: "Pagamento confirmado",
  RECEIVED: "Pagamento recebido",
  OVERDUE: "Cobrança vencida",
  EXPIRED: "Cobrança expirada",
  PARTIALLY_REFUNDED: "Pagamento parcialmente estornado",
  REFUNDED: "Pagamento estornado",
  CANCELLED: "Cobrança cancelada",
};

export function DonationForm({ campaignId, campaignSlug, campaignTitle }: DonationFormProps) {
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [amountChoice, setAmountChoice] = useState<number | "custom" | null>(null);
  const [customAmount, setCustomAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"PIX" | "CREDIT_CARD">("PIX");
  const [donorName, setDonorName] = useState("");
  const [donorEmail, setDonorEmail] = useState("");
  const [cpfCnpj, setCpfCnpj] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [attemptKey, setAttemptKey] = useState("");
  const [activeAttempt, setActiveAttempt] = useState<ActiveAttempt | null>(null);
  const [copied, setCopied] = useState(false);

  const keyStorageName = `donation-attempt:${campaignId}`;
  const amountToDonate =
    amountChoice === "custom" ? parseDonationAmount(customAmount) : amountChoice;
  const isValidAmount =
    typeof amountToDonate === "number" &&
    amountToDonate >= MIN_DONATION &&
    amountToDonate <= MAX_DONATION;
  const amountError =
    amountChoice !== "custom"
      ? null
      : !customAmount.trim()
        ? "Informe o valor da doação."
        : amountToDonate === null
          ? "Use até duas casas decimais, por exemplo R$ 25,50."
          : amountToDonate < MIN_DONATION
            ? `O valor mínimo é R$ ${MIN_DONATION}.`
            : amountToDonate > MAX_DONATION
              ? `O valor máximo é R$ ${MAX_DONATION.toLocaleString("pt-BR")}.`
              : null;
  const isFormValid = isValidAmount && acceptTerms && Boolean(attemptKey);

  useEffect(() => {
    let cancelled = false;
    const storedKey = sessionStorage.getItem(keyStorageName);
    const key = storedKey || crypto.randomUUID();
    sessionStorage.setItem(keyStorageName, key);

    void resumeDonationAttempt(key)
      .then((result) => {
        if (cancelled) return;
        setAttemptKey(key);
        if (!result) return;
        if (!("error" in result)) {
          const resumed: ActiveAttempt = result.method === "PIX_PENDING_QR"
            ? {
                donationId: result.donationId,
                method: "PIX_PENDING_QR",
                paymentStatus: result.paymentStatus,
                attemptStatus: "READY",
                pix: null,
                checkoutUrl: null,
                qrPending: true,
                qrMessage: result.message ?? "Aguardando dados do Pix...",
              }
            : result.method === "PIX"
            ? {
                donationId: result.donationId,
                method: "PIX",
                paymentStatus: result.paymentStatus,
                attemptStatus: "READY",
                pix: result.pix,
                checkoutUrl: null,
                qrPending: false,
                qrMessage: null,
              }
            : {
                donationId: result.donationId,
                method: "CREDIT_CARD",
                paymentStatus: result.paymentStatus,
                attemptStatus: "READY",
                pix: null,
                checkoutUrl: result.checkoutUrl,
                qrPending: false,
                qrMessage: null,
              };
          setActiveAttempt(resumed);
          setServerError(resumed.qrMessage ?? null);
        } else if (
          result.donationId &&
          result.attemptStatus &&
          result.attemptStatus !== "REJECTED"
        ) {
          const resultMethod = result.method as
            | "PIX"
            | "PIX_PENDING_QR"
            | "CREDIT_CARD"
            | undefined;
          setActiveAttempt({
            donationId: result.donationId,
            method: resultMethod === "PIX_PENDING_QR" ? "PIX_PENDING_QR" : (resultMethod ?? "PIX"),
            paymentStatus: "PENDING",
            attemptStatus: result.attemptStatus,
            pix: null,
            checkoutUrl: null,
            qrPending: resultMethod === "PIX_PENDING_QR",
            qrMessage: resultMethod === "PIX_PENDING_QR" ? result.error.formErrors.join(" ") : null,
          });
          setServerError(result.error.formErrors.join(" "));
        } else if ("error" in result) {
          setServerError(result.error.formErrors.join(" "));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAttemptKey(key);
          setServerError("Não foi possível recuperar a tentativa salva. Tente novamente.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [keyStorageName]);

  const activeDonationId = activeAttempt?.donationId;
  const shouldPollStatus =
    activeAttempt?.paymentStatus === "PENDING" ||
    activeAttempt?.method === "PIX_PENDING_QR";
  useEffect(() => {
    const donationId = activeDonationId;
    if (typeof donationId !== "string" || !shouldPollStatus) return;
    let cancelled = false;

    async function refreshStatus(id: string) {
      try {
        const response = await fetch(
          `/api/donations/${encodeURIComponent(id)}/status`,
          { cache: "no-store" },
        );
        if (!response.ok) throw new Error("Status request failed");
        const status = await response.json() as {
          paymentStatus: PaymentStatus;
          attemptStatus: ActiveAttempt["attemptStatus"];
        };
        const allowedPaymentStatuses: PaymentStatus[] = [
          "PENDING",
          "CONFIRMED",
          "RECEIVED",
          "OVERDUE",
          "EXPIRED",
          "PARTIALLY_REFUNDED",
          "REFUNDED",
          "CANCELLED",
        ];
        const allowedAttemptStatuses: ActiveAttempt["attemptStatus"][] = [
          "CREATING",
          "READY",
          "REJECTED",
          "UNKNOWN",
        ];
        if (
          !allowedPaymentStatuses.includes(status.paymentStatus) ||
          !allowedAttemptStatuses.includes(status.attemptStatus)
        ) {
          throw new Error("Status response was invalid");
        }
        if (cancelled) return;
        setActiveAttempt((current) => {
          if (!current || current.donationId !== id) return current;
          const updated = {
            ...current,
            paymentStatus: status.paymentStatus,
            attemptStatus: status.attemptStatus,
          };
          return updated;
        });
        setStatusError(null);
      } catch {
        if (!cancelled) setStatusError("Não foi possível atualizar o status agora. Vamos tentar novamente.");
      }
    }

    void refreshStatus(donationId);
    const timer = window.setInterval(() => void refreshStatus(donationId), 5000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeDonationId, shouldPollStatus]);

  function rotateAttemptKey(clearError = true) {
    if (!attemptKey) return;
    const nextKey = crypto.randomUUID();
    setAttemptKey(nextKey);
    sessionStorage.setItem(keyStorageName, nextKey);
    if (clearError) setServerError(null);
  }

  function handleActionResult(result: Awaited<ReturnType<typeof donate>>) {
    if ("error" in result) {
      const formErrors = result.error.formErrors ?? [];
      const fieldErrors =
        "fieldErrors" in result.error
          ? Object.values(result.error.fieldErrors ?? {}).flatMap((errors) => errors ?? [])
          : [];
      setServerError([...formErrors, ...fieldErrors].join(" ") || "Erro ao processar a doação.");

      if (result.donationId && result.attemptStatus && result.attemptStatus !== "REJECTED") {
        const resultMethod = result.method as
          | "PIX"
          | "PIX_PENDING_QR"
          | "CREDIT_CARD"
          | undefined;
        const pending: ActiveAttempt = {
          donationId: result.donationId,
          method: resultMethod === "PIX_PENDING_QR" ? "PIX_PENDING_QR" : (resultMethod ?? "PIX"),
          paymentStatus: "PENDING",
          attemptStatus: result.attemptStatus,
          pix: null,
          checkoutUrl: null,
          qrPending: resultMethod === "PIX_PENDING_QR",
          qrMessage: resultMethod === "PIX_PENDING_QR" ? result.error.formErrors.join(" ") : null,
        };
        setActiveAttempt(pending);
      }
      if (result.attemptStatus === "REJECTED") rotateAttemptKey(false);
      return;
    }

    const active: ActiveAttempt = result.method === "PIX_PENDING_QR"
      ? {
          donationId: result.donationId,
          method: "PIX_PENDING_QR",
          paymentStatus: result.paymentStatus,
          attemptStatus: "READY",
          pix: null,
          checkoutUrl: null,
          qrPending: true,
          qrMessage: result.message ?? "Aguardando dados do Pix...",
        }
      : result.method === "PIX"
      ? {
          donationId: result.donationId,
          method: "PIX",
          paymentStatus: result.paymentStatus,
          attemptStatus: "READY",
          pix: result.pix,
          checkoutUrl: null,
          qrPending: false,
          qrMessage: null,
        }
      : {
          donationId: result.donationId,
          method: "CREDIT_CARD",
          paymentStatus: result.paymentStatus,
          attemptStatus: "READY",
          pix: null,
          checkoutUrl: result.checkoutUrl,
          qrPending: false,
          qrMessage: null,
        };
    setActiveAttempt(active);
    setServerError(active.qrMessage ?? null);
    if (active.method === "CREDIT_CARD" && active.checkoutUrl) {
      window.location.assign(active.checkoutUrl);
    }
  }

  async function handleSubmit(formData: FormData) {
    setServerError(null);
    formData.set("idempotencyKey", attemptKey);
    startTransition(async () => {
      try {
        const result = await donate(formData);
        handleActionResult(result);
      } catch {
        setServerError(
          "Não foi possível confirmar a resposta do pagamento. Sua tentativa foi mantida; tente novamente sem iniciar uma nova doação.",
        );
      }
    });
  }

  async function continueAttempt() {
    if (!attemptKey) return;
    setServerError(null);
    startTransition(async () => {
      try {
        const result = await resumeDonationAttempt(attemptKey);
        if (!result) {
          setServerError("Não encontramos uma tentativa salva para continuar.");
          return;
        }
        handleActionResult(result);
      } catch {
        setServerError(
          "Não foi possível consultar o Asaas agora. Aguarde e tente continuar esta mesma tentativa.",
        );
      }
    });
  }

  async function copyPixCode() {
    if (!activeAttempt?.pix) return;
    try {
      await navigator.clipboard.writeText(activeAttempt.pix.payload);
      setCopied(true);
    } catch {
      setServerError("Não foi possível copiar o código. Selecione e copie o texto manualmente.");
    }
  }

  function startNewDonation() {
    setActiveAttempt(null);
    setDonorName("");
    setDonorEmail("");
    setCpfCnpj("");
    setCustomAmount("");
    setAmountChoice(null);
    setAcceptTerms(false);
    rotateAttemptKey();
  }

  const paymentConfirmed =
    activeAttempt?.paymentStatus === "CONFIRMED" ||
    activeAttempt?.paymentStatus === "RECEIVED";
  const paymentCompleted =
    paymentConfirmed ||
    activeAttempt?.paymentStatus === "PARTIALLY_REFUNDED" ||
    activeAttempt?.paymentStatus === "REFUNDED";
  const canStartAnotherDonation =
    activeAttempt?.paymentStatus === "CONFIRMED" ||
    activeAttempt?.paymentStatus === "RECEIVED" ||
    activeAttempt?.paymentStatus === "EXPIRED" ||
    activeAttempt?.paymentStatus === "CANCELLED" ||
    activeAttempt?.paymentStatus === "PARTIALLY_REFUNDED" ||
    activeAttempt?.paymentStatus === "REFUNDED";

  if (activeAttempt) {
    return (
      <section className="space-y-5 rounded-2xl border border-emerald-950/10 bg-white p-6 lg:p-10">
        <div>
          <h2 className="text-2xl font-bold">
            {paymentConfirmed
              ? "Obrigado pela sua doação!"
              : activeAttempt.paymentStatus === "PARTIALLY_REFUNDED"
                ? "Sua doação teve um estorno parcial"
                : "Sua doação está em andamento"}
          </h2>
          <p className="mt-2 text-sm text-[#60716b]" role="status" aria-live="polite">
            {paymentStatusLabels[activeAttempt.paymentStatus]}
          </p>
        </div>

        {activeAttempt.method === "PIX" && activeAttempt.pix && !paymentCompleted && (
          <div className="flex flex-col items-center gap-4 rounded-xl bg-[#f7f8f5] p-5">
            <h3 className="text-center text-lg font-bold text-[#18332c]">Pix copia e cola</h3>
            <Image
              src={`data:image/png;base64,${activeAttempt.pix.encodedImage}`}
              alt="QR Code Pix para pagar a doação"
              width={240}
              height={240}
              unoptimized
              className="h-60 w-60"
            />
            <p className="text-center text-sm text-[#60716b]">
              Escaneie o QR Code no aplicativo do seu banco ou copie o código Pix.
            </p>
            <button
              type="button"
              onClick={copyPixCode}
              aria-live="polite"
              className="min-h-12 w-full rounded-full bg-[#18332c] px-5 py-3 font-bold text-white hover:bg-[#25483f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 sm:w-auto"
            >
              {copied ? "Código copiado" : "Copiar código Pix"}
            </button>
            <textarea
              readOnly
              aria-label="Código Pix copia e cola"
              value={activeAttempt.pix.payload}
              onFocus={(event) => event.currentTarget.select()}
              className="min-h-28 w-full select-all break-all rounded-lg border-2 border-emerald-700 bg-white p-3 font-mono text-sm leading-6 text-[#18332c] focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-emerald-700"
            />
            {activeAttempt.pix.expirationDate && (
              <p className="text-xs text-[#60716b]">
                Válido até {new Date(activeAttempt.pix.expirationDate).toLocaleString("pt-BR")}.
              </p>
            )}
          </div>
        )}

        {activeAttempt.method === "PIX_PENDING_QR" && !paymentCompleted && (
          <div className="flex flex-col items-center gap-4 rounded-xl bg-amber-50 p-5">
            <h3 className="text-center text-lg font-bold text-[#18332c]">Pix em andamento</h3>
            <p className="text-center text-sm text-amber-900" role="status" aria-live="polite">
              {activeAttempt.qrMessage ?? "A cobrança Pix foi criada, mas o QR Code ainda não está disponível."}
            </p>
            <button
              type="button"
              onClick={continueAttempt}
              disabled={isPending}
              className="w-full rounded-full border border-amber-950/20 px-6 py-3 font-bold text-amber-900 disabled:opacity-60"
            >
              {isPending ? "Consultando..." : "Carregar dados do Pix"}
            </button>
          </div>
        )}

        {activeAttempt.method === "CREDIT_CARD" && activeAttempt.checkoutUrl && !paymentCompleted && (
          <button
            type="button"
            onClick={() => window.location.assign(activeAttempt.checkoutUrl!)}
            className="w-full rounded-full bg-[#18332c] px-6 py-4 font-bold text-white hover:bg-[#25483f]"
          >
            Continuar para o checkout seguro
          </button>
        )}

        {activeAttempt.method === "CREDIT_CARD" &&
          !activeAttempt.checkoutUrl &&
          activeAttempt.attemptStatus === "READY" &&
          !paymentCompleted && (
            <button
              type="button"
              onClick={continueAttempt}
              disabled={isPending}
              className="w-full rounded-full border border-emerald-950/20 px-6 py-3 font-bold text-[#18332c] disabled:opacity-60"
            >
              {isPending ? "Verificando checkout..." : "Verificar e abrir checkout do Asaas"}
            </button>
          )}

        {activeAttempt.attemptStatus !== "READY" && !paymentConfirmed && (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="status">
            Não envie outra doação enquanto confirmamos esta tentativa.
          </p>
        )}

        {statusError && <p className="text-sm text-red-700" role="alert">{statusError}</p>}
        {serverError && <p className="text-sm text-red-700" role="alert">{serverError}</p>}

        {(activeAttempt.method === "PIX" || activeAttempt.method === "PIX_PENDING_QR") &&
          !activeAttempt.pix &&
          activeAttempt.attemptStatus === "READY" &&
          !paymentConfirmed &&
          !activeAttempt.qrPending && (
            <button
              type="button"
              onClick={continueAttempt}
              disabled={isPending}
              className="w-full rounded-full border border-emerald-950/20 px-6 py-3 font-bold text-[#18332c] disabled:opacity-60"
            >
              {isPending ? "Consultando..." : "Carregar dados do Pix"}
            </button>
          )}

        {canStartAnotherDonation && (
          <button
            type="button"
            onClick={startNewDonation}
            className="w-full rounded-full border border-emerald-950/20 px-6 py-3 font-bold text-[#18332c]"
          >
            Iniciar outra doação
          </button>
        )}
      </section>
    );
  }

  return (
    <form action={handleSubmit} className="space-y-5">
      <input type="hidden" name="campaignId" value={campaignId} />
      <input type="hidden" name="idempotencyKey" value={attemptKey} />

      <div className="rounded-2xl border border-emerald-950/10 bg-white p-6 lg:p-10">
        <h2 className="mb-6 text-2xl font-bold">Faça sua doação</h2>
        <p className="mb-4 text-sm text-[#60716b]">
          Campanha: <span className="font-semibold">{campaignTitle}</span>
        </p>

        <fieldset
          className="rounded-xl border border-emerald-950/10 p-4"
          aria-describedby={amountError ? "donation-amount-error" : undefined}
        >
          <legend className="px-2 text-sm font-bold text-[#18332c]">Valor da doação</legend>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {suggestedAmounts.map((suggested) => (
              <label key={suggested} className="block cursor-pointer">
                <input
                  type="radio"
                  name="amountOption"
                  value={String(suggested)}
                  required
                  checked={amountChoice === suggested}
                  onChange={() => {
                    setAmountChoice(suggested);
                    setCustomAmount("");
                    setServerError(null);
                  }}
                  className="rounded border-emerald-950/15 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="ml-2 text-sm font-medium">R$ {suggested}</span>
              </label>
            ))}
            <label className="block cursor-pointer">
              <input
                type="radio"
                name="amountOption"
                value="custom"
                required
                checked={amountChoice === "custom"}
                onChange={() => {
                  setAmountChoice("custom");
                  setServerError(null);
                }}
                className="mt-1 rounded border-emerald-950/15 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="ml-2 text-sm font-medium">Outro valor</span>
              <input
                id="customAmount"
                name="customAmount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                maxLength={20}
                required={amountChoice === "custom"}
                placeholder="Ex.: 25,50"
                value={customAmount}
                aria-invalid={Boolean(amountError)}
                aria-describedby={amountChoice === "custom" ? "donation-amount-error" : undefined}
                onChange={(event) => {
                  setAmountChoice("custom");
                  setCustomAmount(event.target.value);
                  setServerError(null);
                }}
                className="mt-2 h-10 w-full rounded-xl border border-emerald-950/15 px-3 text-sm focus:ring-2 focus:ring-emerald-500"
              />
            </label>
          </div>
          {amountChoice === "custom" && (
            <p
              id="donation-amount-error"
              role={amountError ? "alert" : undefined}
              className={`mt-2 text-xs ${amountError ? "text-red-600" : "text-[#60716b]"}`}
            >
              {amountError ?? "Você pode usar vírgula ou ponto nos centavos. Máximo: R$ 50.000."}
            </p>
          )}
        </fieldset>

        {paymentMethod === "PIX" && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-bold" htmlFor="donorName">
                Nome completo
              </label>
              <input
                id="donorName"
                name="donorName"
                type="text"
                autoComplete="name"
                required
                maxLength={120}
                value={donorName}
                onChange={(event) => {
                  setDonorName(event.target.value);
                  setServerError(null);
                }}
                className="h-12 w-full rounded-xl border border-emerald-950/15 px-4 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-bold" htmlFor="donorEmail">
                E-mail
              </label>
              <input
                id="donorEmail"
                name="donorEmail"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={donorEmail}
                onChange={(event) => {
                  setDonorEmail(event.target.value);
                  setServerError(null);
                }}
                className="h-12 w-full rounded-xl border border-emerald-950/15 px-4 focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-bold" htmlFor="cpfCnpj">
                CPF ou CNPJ
              </label>
              <input
                id="cpfCnpj"
                name="cpfCnpj"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                required
                maxLength={18}
                value={cpfCnpj}
                onChange={(event) => {
                  setCpfCnpj(formatCpfCnpj(event.target.value));
                  setServerError(null);
                }}
                className="h-12 w-full rounded-xl border border-emerald-950/15 px-4 focus:ring-2 focus:ring-emerald-500"
              />
              <p className="mt-1 text-xs text-[#60716b]">
                Necessário para gerar a cobrança Pix no Asaas.
              </p>
            </div>
          </div>
        )}

        <fieldset className="rounded-xl border border-emerald-950/10 p-4">
          <legend className="px-2 text-sm font-bold text-[#18332c]">Método de pagamento</legend>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-emerald-950/15 p-3 transition hover:bg-[#f7f8f5]">
              <input
                type="radio"
                name="paymentMethod"
                value="PIX"
                required
                checked={paymentMethod === "PIX"}
                onChange={() => {
                  setPaymentMethod("PIX");
                  setServerError(null);
                }}
                className="rounded border-emerald-950/15 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="font-semibold">Pix</span>
              <span className="ml-auto text-xs text-[#60716b]">Pagamento instantâneo</span>
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-emerald-950/15 p-3 transition hover:bg-[#f7f8f5]">
              <input
                type="radio"
                name="paymentMethod"
                value="CREDIT_CARD"
                required
                checked={paymentMethod === "CREDIT_CARD"}
                onChange={() => {
                  setPaymentMethod("CREDIT_CARD");
                  setServerError(null);
                }}
                className="rounded border-emerald-950/15 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="font-semibold">Cartão de crédito</span>
              <span className="ml-auto text-xs text-[#60716b]">Checkout seguro do Asaas</span>
            </label>
          </div>
        </fieldset>

        <div className="flex items-start gap-3">
          <input
            id="acceptTerms"
            name="acceptTerms"
            type="checkbox"
            required
            checked={acceptTerms}
            onChange={(event) => {
              setAcceptTerms(event.target.checked);
              setServerError(null);
            }}
            className="mt-1 rounded border-emerald-950/15 text-emerald-600 focus:ring-emerald-500"
          />
          <label htmlFor="acceptTerms" className="text-sm leading-6">
            Li e aceito os{" "}
            <Link href="/termos-de-uso" className="font-semibold text-emerald-700 hover:underline">
              Termos de uso
            </Link>{" "}
            e a{" "}
            <Link href="/politica-de-privacidade" className="font-semibold text-emerald-700 hover:underline">
              Política de privacidade
            </Link>
            .
          </label>
        </div>

        {serverError && (
          <div role="alert" aria-live="assertive" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {serverError}
          </div>
        )}

        <button
          type="submit"
          disabled={isPending || !isFormValid}
          className={`w-full rounded-full px-6 py-4 font-bold text-white transition disabled:opacity-60 ${
            isFormValid ? "bg-[#18332c] hover:bg-[#25483f]" : "bg-[#e8ede7] text-[#60716b]"
          }`}
        >
          {isPending
            ? "Processando..."
            : paymentMethod === "PIX"
              ? "Gerar QR Code Pix"
              : "Ir para o checkout seguro do Asaas"}
        </button>

        <p className="text-center text-xs text-[#60716b]">
          {paymentMethod === "PIX"
            ? "No Pix, o QR Code será exibido aqui."
            : "No cartão, você preencherá seus dados e pagará diretamente no checkout seguro do Asaas."}
        </p>
      </div>

      <div className="text-center">
        <Link
          href={`/campanhas/${campaignSlug}`}
          className="text-sm font-bold text-emerald-700 hover:underline"
        >
          ← Voltar para a campanha
        </Link>
      </div>
    </form>
  );
}
