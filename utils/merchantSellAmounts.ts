/** Cent-aligned display for a merchant sell order's saved settlement values. */
export function merchantSellAmounts(principalUsd: number, rateGapUsd: number, chargeUsd: number) {
  const totalCents = Math.round((principalUsd + rateGapUsd + chargeUsd + Number.EPSILON) * 100);
  const chargeCents = Math.round((chargeUsd + Number.EPSILON) * 100);
  return {
    sellAmount: (totalCents - chargeCents) / 100,
    charge: chargeCents / 100,
    total: totalCents / 100,
  };
}
