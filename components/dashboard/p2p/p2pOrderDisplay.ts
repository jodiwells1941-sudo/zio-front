import { formatUsdLabel } from "@/utils/formatUsdLabel";

/**
 * P2P API uses `payable_amount` = fiat total and `receivable_amount` = crypto (asset) amount.
 * The buyer always pays fiat and receives crypto; the seller locks/sends crypto and receives fiat.
 * UI must swap labels/primary rows when the viewer is the seller (`is_client`).
 */

export type P2pOrderAmountsInput = {
  payable_amount: string | number;
  receivable_amount: string | number;
  user_price: string | number;
  /** `buy` | `sell` from API */
  type: string;
  /** True when the authenticated user is the seller (crypto side). */
  is_client: boolean;
  p2p_ad?: { with_fiat?: string; asset?: string; ad_create_type?: string };
};

function fmtFiat(n: number): string {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtCrypto(n: number): string {
  return n.toFixed(2);
}

export function normalizeCryptoAsset(asset?: string | null): string {
  const normalizedAsset = asset?.trim();
  if (!normalizedAsset || normalizedAsset.toUpperCase() === "USD") return "USDT";
  return normalizedAsset;
}

export function getTradeAssetLabel(ad?: { asset?: string; ad_create_type?: string } | null): string {
  return ad?.ad_create_type === "merchant"
    ? formatUsdLabel(ad.asset?.trim() || "USD")
    : ad?.asset ?? "USDT";
}

export function getCompletionThemeSide(
  adType: string | undefined,
  isAdOwner: boolean | undefined,
  viewerSide: "buy" | "sell",
): "buy" | "sell" {
  if ((adType !== "buy" && adType !== "sell") || typeof isAdOwner !== "boolean") return viewerSide;
  if (isAdOwner) return adType;
  return adType === "buy" ? "sell" : "buy";
}

export type ViewerOrderAmountDisplay = {
  fiat: string;
  asset: string;
  fiatAmount: number;
  cryptoAmount: number;
  fiatStr: string;
  cryptoStr: string;
  priceStr: string;
  /** Primary card / "You pay" row */
  youPayLabel: string;
  youPayLine: string;
  youPayCopyText: string;
  /** Order details accordion rows (3 lines: primary leg, price, counter leg) */
  detailRows: Array<{ label: string; value: string; copyText: string }>;
};

export function getViewerOrderAmountDisplay(trade: P2pOrderAmountsInput): ViewerOrderAmountDisplay {
  const fiat = trade.p2p_ad?.with_fiat ?? "BDT";
  const asset = trade.p2p_ad?.ad_create_type === "merchant"
    ? getTradeAssetLabel(trade.p2p_ad)
    : normalizeCryptoAsset(trade.p2p_ad?.asset);
  const fiatAmount = Number(trade.payable_amount);
  const cryptoAmount = Number(trade.receivable_amount);
  const fiatStr = fmtFiat(fiatAmount);
  const cryptoStr = fmtCrypto(cryptoAmount);
  const priceStr = Number(trade.user_price).toFixed(2);
  const isSeller = trade.is_client;

  if (!isSeller) {
    return {
      fiat,
      asset,
      fiatAmount,
      cryptoAmount,
      fiatStr,
      cryptoStr,
      priceStr,
      youPayLabel: "You pay",
      youPayLine: `${fiat} ${fiatStr}`,
      youPayCopyText: fiatStr,
      detailRows: [
        { label: `Fiat amount (${fiat})`, value: `${fiat} ${fiatStr}`, copyText: fiatStr },
        { label: "Price", value: `${fiat} ${priceStr}`, copyText: priceStr },
        { label: `You receive (${asset})`, value: `${cryptoStr} ${asset}`, copyText: cryptoStr },
      ],
    };
  }

  return {
    fiat,
    asset,
    fiatAmount,
    cryptoAmount,
    fiatStr,
    cryptoStr,
    priceStr,
    youPayLabel: "You pay",
    youPayLine: `${cryptoStr} ${asset}`,
    youPayCopyText: cryptoStr,
    detailRows: [
      { label: `${asset} amount (you sell)`, value: `${cryptoStr} ${asset}`, copyText: cryptoStr },
      { label: "Price", value: `${fiat} ${priceStr}`, copyText: priceStr },
      { label: `Fiat you receive (${fiat})`, value: `${fiat} ${fiatStr}`, copyText: fiatStr },
    ],
  };
}

/** Amounts actually exchanged when an order completes, including its saved bonus or fee. */
export function getCompletedOrderAmounts(
  trade: P2pOrderAmountsInput & {
    bonus_amount?: string | number | null;
    charge_amount?: string | number | null;
    ad_fee_amount?: string | number | null;
  },
): { receivedAmount: string; paidAmount: string } {
  const display = getViewerOrderAmountDisplay(trade);
  // Both local buy flows credit the order's saved bonus to the buyer:
  // a buyer taking a sell ad (side=buy), and a buy-ad owner (side=sell).
  const bonus = !trade.is_client ? Number(trade.bonus_amount ?? 0) : 0;
  const fee = trade.type.toLowerCase() === "sell"
    ? Number(trade.charge_amount ?? 0)
    : trade.is_client ? Number(trade.ad_fee_amount ?? 0) : 0;
  const formatAsset = (amount: number) => {
    const isUsd = /^(USDT|USD)$/i.test(display.asset);
    // Keep the first two decimal digits of the displayed USD amount.
    const shownAmount = isUsd ? Number(amount.toFixed(8).replace(/(\.\d{2})\d+$/, "$1")) : amount;
    return `${shownAmount.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: isUsd ? 2 : 8,
    })} ${display.asset}`;
  };
  const fiat = `${display.fiat} ${display.fiatStr}`;

  return trade.is_client
    ? { receivedAmount: fiat, paidAmount: formatAsset(display.cryptoAmount + fee) }
    : { receivedAmount: formatAsset(display.cryptoAmount + bonus), paidAmount: fiat };
}
