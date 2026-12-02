import { z } from "zod";

export const MIN_DONATION = 1;
export const MAX_DONATION = 50000;

const AMOUNT_FORMAT_MESSAGE =
  "Informe um valor válido usando até duas casas decimais (ex.: R$ 25,50).";

export function parseDonationAmount(value: string): number | null {
  let normalized = value.trim().replace(/^R\$\s*/i, "").replace(/\s+/g, "");
  if (!normalized || !/^[\d.,]+$/.test(normalized)) return null;

  const hasComma = normalized.includes(",");
  const hasDot = normalized.includes(".");

  if (hasComma && hasDot) {
    const decimalSeparator =
      normalized.lastIndexOf(",") > normalized.lastIndexOf(".") ? "," : ".";
    const groupSeparator = decimalSeparator === "," ? "." : ",";
    const [integerPart, fractionalPart, ...extraParts] = normalized.split(decimalSeparator);
    const escapedGroupSeparator = groupSeparator === "." ? "\\." : ",";
    const groupedIntegerPattern = new RegExp(
      `^\\d{1,3}(?:${escapedGroupSeparator}\\d{3})+$`
    );

    if (
      extraParts.length > 0 ||
      (!/^\d+$/.test(integerPart) && !groupedIntegerPattern.test(integerPart)) ||
      !/^\d{1,2}$/.test(fractionalPart)
    ) {
      return null;
    }

    normalized = `${integerPart.split(groupSeparator).join("")}.${fractionalPart}`;
  } else {
    const separator = hasComma ? "," : hasDot ? "." : null;
    if (!separator) return Number(normalized);

    const parts = normalized.split(separator);
    const escapedSeparator = separator === "." ? "\\." : ",";
    const groupedAmountPattern = new RegExp(
      `^\\d{1,3}(?:${escapedSeparator}\\d{3})+$`
    );

    if (parts.length > 2) {
      if (!groupedAmountPattern.test(normalized)) return null;
      normalized = normalized.split(separator).join("");
    } else {
      const [integerPart, fractionalPart] = parts;
      if (!/^\d+$/.test(integerPart)) return null;

      if (/^\d{1,2}$/.test(fractionalPart)) {
        normalized = `${integerPart}.${fractionalPart}`;
      } else if (/^\d{3}$/.test(fractionalPart) && groupedAmountPattern.test(normalized)) {
        normalized = `${integerPart}${fractionalPart}`;
      } else {
        return null;
      }
    }
  }

  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : null;
}

const amountSchema = z
  .union([z.number(), z.string()])
  .transform((value, context) => {
    const amount = typeof value === "string" ? parseDonationAmount(value) : value;

    if (amount === null) {
      context.addIssue({ code: "custom", message: AMOUNT_FORMAT_MESSAGE });
      return z.NEVER;
    }

    return amount;
  })
  .pipe(
    z
      .number()
      .finite()
      .min(MIN_DONATION, `O valor mínimo é R$ ${MIN_DONATION}.`)
      .max(MAX_DONATION, `O valor máximo é R$ ${MAX_DONATION}.`)
      .refine((value) => Math.round(value * 100) / 100 === value, {
        message: "Informe no máximo duas casas decimais.",
      })
  );

function hasValidCpfCheckDigits(value: string): boolean {
  if (!/^\d{11}$/.test(value) || /^(\d)\1{10}$/.test(value)) return false;
  const digits = value.split("").map(Number);
  const firstSum = digits.slice(0, 9).reduce((sum, digit, index) => sum + digit * (10 - index), 0);
  const firstCheck = (firstSum * 10) % 11 % 10;
  const secondSum = digits.slice(0, 10).reduce((sum, digit, index) => sum + digit * (11 - index), 0);
  const secondCheck = (secondSum * 10) % 11 % 10;
  return digits[9] === firstCheck && digits[10] === secondCheck;
}

function hasValidCnpjCheckDigits(value: string): boolean {
  if (!/^\d{14}$/.test(value) || /^(\d)\1{13}$/.test(value)) return false;
  const digits = value.split("").map(Number);
  const calculateDigit = (values: number[]) => {
    const weights = values.length === 12
      ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
      : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const remainder = values.reduce((sum, digit, index) => sum + digit * weights[index], 0) % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };
  const firstCheck = calculateDigit(digits.slice(0, 12));
  const secondCheck = calculateDigit([...digits.slice(0, 12), firstCheck]);
  return digits[12] === firstCheck && digits[13] === secondCheck;
}

export function isValidCpfCnpj(value: string): boolean {
  return hasValidCpfCheckDigits(value) || hasValidCnpjCheckDigits(value);
}

export function formatCpfCnpj(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 14);
  if (digits.length <= 11) {
    return digits
      .replace(/^(\d{3})(\d)/, "$1.$2")
      .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/\.(\d{3})(\d)/, ".$1-$2");
  }
  return digits
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

const cpfCnpjSchema = z.string()
  .trim()
  .min(1, "Informe seu CPF ou CNPJ.")
  .transform((value) => value.replace(/\D/g, ""))
  .refine(isValidCpfCnpj, "Informe um CPF ou CNPJ válido.");

const donationBaseSchema = z.object({
  campaignId: z.string().uuid("Campanha inválida."),
  amount: amountSchema,
  acceptTerms: z
    .boolean()
    .refine((val) => val === true, {
      message: "Você deve aceitar os termos e a política de privacidade.",
    }),
});

const pixDonationSchema = donationBaseSchema.extend({
  paymentMethod: z.literal("PIX"),
  donorName: z.string().trim().min(2, "Informe seu nome completo.").max(120, "Nome muito longo.")
    .transform((value) => value.replace(/\s+/g, " ")),
  donorEmail: z.string().trim().max(254, "E-mail muito longo.")
    .email("Informe um e-mail válido.")
    .transform((value) => value.toLowerCase()),
  cpfCnpj: cpfCnpjSchema,
});

const cardDonationSchema = donationBaseSchema.extend({
  paymentMethod: z.literal("CREDIT_CARD"),
});

export const donationSchema = z.discriminatedUnion("paymentMethod", [
  pixDonationSchema,
  cardDonationSchema,
]);

export type DonationFormInput = z.infer<typeof donationSchema>;
export const donationRequestSchema = z.discriminatedUnion("paymentMethod", [
  pixDonationSchema.extend({
    idempotencyKey: z.string().uuid("Identificador de tentativa inválido."),
  }),
  cardDonationSchema.extend({
    idempotencyKey: z.string().uuid("Identificador de tentativa inválido."),
  }),
]);
export type DonationRequestInput = z.infer<typeof donationRequestSchema>;

export const suggestedAmounts = [10, 25, 50, 100] as const;

function getStringField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export function donationInputFromFormData(formData: FormData) {
  const amountOption = getStringField(formData, "amountOption");
  const paymentMethod = getStringField(formData, "paymentMethod");

  return {
    campaignId: getStringField(formData, "campaignId"),
    ...(paymentMethod === "PIX"
      ? {
          donorName: getStringField(formData, "donorName"),
          donorEmail: getStringField(formData, "donorEmail"),
          cpfCnpj: getStringField(formData, "cpfCnpj"),
        }
      : {}),
    amount: amountOption === "custom"
      ? getStringField(formData, "customAmount")
      : amountOption,
    paymentMethod,
    acceptTerms: formData.get("acceptTerms") === "on",
    idempotencyKey: getStringField(formData, "idempotencyKey"),
  };
}

export function validateDonationInput(input: unknown) {
  return donationSchema.safeParse(input);
}
