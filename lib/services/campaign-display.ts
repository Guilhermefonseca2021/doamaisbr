const NET_DISPLAY_THRESHOLD_CENTS = 50_000;

export function calculateNetDisplayAmount(grossAmount: number): number {
  if (!Number.isFinite(grossAmount) || grossAmount < 0) {
    throw new RangeError("O total bruto da campanha deve ser um valor não negativo e finito.");
  }

  const grossCents = Math.round(grossAmount * 100);
  const netCents = grossCents <= NET_DISPLAY_THRESHOLD_CENTS
    ? grossCents
    : NET_DISPLAY_THRESHOLD_CENTS +
      Math.round(((grossCents - NET_DISPLAY_THRESHOLD_CENTS) * 70) / 100);

  return netCents / 100;
}
