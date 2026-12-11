/** Keep settlement components at eight decimal places; format only at the UI boundary. */
const SCALE = 100_000_000n;

function units(value: number): bigint {
  if (!Number.isFinite(value)) throw new RangeError("Settlement amount must be finite");
  const fixed = value.toFixed(8);
  const negative = fixed.startsWith("-");
  const [whole, fraction = ""] = (negative ? fixed.slice(1) : fixed).split(".");
  const result = BigInt(whole) * SCALE + BigInt(fraction.padEnd(8, "0"));
  return negative ? -result : result;
}

function amount(value: bigint): number {
  return Number(value) / Number(SCALE);
}

/** Convert a fiat amount to USD at the order's saved rate, rounding to storage precision. */
export function fiatToAssetAmount(fiat: number, rate: number): number {
  if (!Number.isFinite(fiat) || !Number.isFinite(rate) || fiat < 0 || rate <= 0) {
    throw new RangeError("Fiat amount and rate must be valid");
  }
  const rateUnits = units(rate);
  if (rateUnits === 0n) throw new RangeError("Rate is too small");
  return amount((units(fiat) * SCALE + rateUnits / 2n) / rateUnits);
}

/** Buy checkout converts between the order's base USD and the net USD shown to the user. */
export function merchantBuyNetMultiplier(marketRate: number, savedRate: number, bonusPercent: number, platformChargePercent: number): number {
  return savedRate > 0 ? 1 + (marketRate / savedRate) * (bonusPercent - platformChargePercent) / 100 : 1;
}

export function merchantBuyNetFromBase(baseUsd: number, multiplier: number): number {
  return baseUsd * multiplier;
}

export function merchantBuyBaseFromNet(netUsd: number, multiplier: number): number {
  return multiplier > 0 ? netUsd / multiplier : 0;
}

export function merchantSellAmounts(principalUsd: number, rateGapUsd: number, chargeUsd: number, bonusUsd = 0) {
  const principal = units(principalUsd);
  const rateGap = units(rateGapUsd);
  const charge = units(chargeUsd);
  const bonus = units(bonusUsd);
  const sellAmount = principal + rateGap;
  const total = sellAmount + charge;
  return {
    sellAmount: amount(sellAmount),
    charge: amount(charge),
    total: amount(total),
    bonus: amount(bonus),
    netTotal: amount(total - bonus),
  };
}

/** Seller cost on a merchant buy ad, using the saved user fee components. */
export function userSellAmounts(principalUsd: number, sellingFeeUsd: number, platformChargeUsd: number) {
  const principal = units(principalUsd);
  const sellingFee = units(sellingFeeUsd);
  const platformCharge = units(platformChargeUsd);
  return {
    sellAmount: amount(principal),
    sellingFee: amount(sellingFee),
    platformCharge: amount(platformCharge),
    total: amount(principal + sellingFee + platformCharge),
  };
}
