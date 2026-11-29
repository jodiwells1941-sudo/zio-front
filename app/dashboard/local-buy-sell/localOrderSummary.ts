export const YOU_PAY_LABEL = "You Pay";
export const YOU_RECEIVE_LABEL = "You Receive";

export type LocalOrderSummaryRow = {
  label: string;
  value: string;
  icon: string;
  tone?: "positive" | "negative" | "received";
  total?: boolean;
};

type LocalOrderSummaryInput = {
  side: "buy" | "sell";
  fiat: string;
  asset: string;
  fiatAmount: number;
  assetAmount: number;
  price: number;
  priceLabel?: string;
  bonusAmount?: number;
  feeAmount?: number;
  feePercent?: number;
  feeLabel?: string;
};

const money = (value: number) =>
  (Number.isFinite(value) ? value : 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export function localOrderSummaryRows({
  side,
  fiat,
  asset,
  fiatAmount,
  assetAmount,
  price,
  bonusAmount = 0,
  feeAmount = 0,
  feePercent = 0,
  feeLabel,
}: LocalOrderSummaryInput): LocalOrderSummaryRow[] {
  const assetName = asset.toUpperCase() === "USDT" ? "USD" : asset;
  const common: LocalOrderSummaryRow[] = [
    { label: "Currency", value: fiat || "—", icon: "fa-coins" },
    { label: `Market Price (1 ${assetName})`, value: `${money(price)} ${fiat}`, icon: "fa-arrow-trend-up" },
  ];

  if (side === "sell") {
    return [
      ...common,
      { label: YOU_RECEIVE_LABEL, value: `+ ${money(fiatAmount)} ${fiat}`, icon: "fa-layer-group", tone: "negative" },
      { label: "Sell Amount", value: `- ${money(assetAmount)} ${assetName}`, icon: "fa-layer-group", tone: "negative" },
      { label: feeLabel ?? `Fee (${money(feePercent)}%)`, value: `- ${money(feeAmount)} ${assetName}`, icon: "fa-percent", tone: "negative" },
      // { label: "Total Amount", value: `- ${money(assetAmount + feeAmount)} ${assetName}`, icon: "fa-wallet", tone: "negative" },
      { label: `Total Amount (${assetName})`, value: `- ${money(assetAmount + feeAmount)} ${assetName}`, icon: "fa-hand-holding-dollar", tone: "received", total: true },
      // { label: `You Receive (${fiat})`, value: `${money(fiatAmount)} ${fiat}`, icon: "fa-hand-holding-dollar", tone: "received", total: true },
    ];
  }

  return [
    ...common,
    { label: YOU_PAY_LABEL, value: `${money(fiatAmount)} ${fiat}`, icon: "fa-layer-group" },
    { label: "Received USD", value: `+ ${money(assetAmount)} ${assetName}`, icon: "fa-wallet", tone: "positive" },
    { label: "Bonus", value: `+ ${money(bonusAmount)} ${assetName}`, icon: "fa-gift", tone: "positive" },
    { label: "Total You Will Receive", value: `+ ${money(assetAmount + bonusAmount)} ${assetName}`, icon: "fa-coins", tone: "positive", total: true },
  ];
}
