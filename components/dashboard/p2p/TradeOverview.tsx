"use client";

import { useEffect, useState } from "react";
import styles from "./TradeOverview.module.css";
import { merchantSellAmounts, userSellAmounts } from "@/utils/merchantSellAmounts";

type Props = {
  side: "buy" | "sell";
  orderId: string;
  fiatAmount: number;
  assetAmount: number;
  price: number;
  fiat: string;
  paymentMethod: string;
  fee?: number;
  chargePercent?: number;
  platformChargeAmount?: number | null;
  platformChargePercent?: number | null;
  sellChargeAmount?: number | null;
  sellChargePercent?: number | null;
  bonus?: number;
  bonusPercent?: number | null;
  merchantTier?: { name?: string; charge_percent: number; charge_usd: number; bonus_percent: number; bonus_usd: number; bonus_side?: "buy" | "sell" } | null;
  merchantRateGapUsd?: number;
  secondsLeft?: number;
  paymentFields?: Record<string, string | number | null | undefined>;
  methodNameOnly?: boolean;
  defaultOpen?: boolean;
  summaryOnly?: boolean;
};

const money = (value: number) => Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function TradeOverview({ side, orderId, fiatAmount, assetAmount, price, fiat, paymentMethod, fee = 0, chargePercent = 0, platformChargeAmount, platformChargePercent, sellChargeAmount, sellChargePercent, bonus = 0, bonusPercent, merchantTier, merchantRateGapUsd = 0, secondsLeft, paymentFields, methodNameOnly = false, defaultOpen = true, summaryOnly = false }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const [copied, setCopied] = useState(false);
  useEffect(() => setOpen(defaultOpen), [defaultOpen]);
  const copyOrderId = async () => {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  const isSell = side === "sell";
  // The order saves the USD principal when it is created. The displayed rate can
  // differ from the settlement rate, so deriving USD from fiat / price is unsafe.
  const base = Math.max(0, assetAmount - (merchantTier && !isSell ? merchantRateGapUsd : 0));
  const merchantSell = isSell && merchantTier
    ? merchantSellAmounts(assetAmount, merchantRateGapUsd, merchantTier.charge_usd, merchantTier.bonus_usd)
    : null;
  const userSell = isSell && !merchantTier && sellChargeAmount != null && platformChargeAmount != null
    ? userSellAmounts(base, sellChargeAmount, platformChargeAmount)
    : null;
  const total = merchantSell?.netTotal ?? userSell?.total ?? (isSell ? base + fee : merchantTier ? Math.max(0, base + Number(merchantTier.bonus_usd || 0) - Number(merchantTier.charge_usd || 0)) : Math.max(0, base + bonus - fee));
  const clock = secondsLeft == null ? null : `${String(Math.floor(Math.max(0, secondsLeft) / 60)).padStart(2, "0")}:${String(Math.max(0, secondsLeft) % 60).padStart(2, "0")}`;
  const rows: Array<{ icon: string; label: string; value: string; kind?: string }> = [
    { icon: "fa-hashtag", label: "Order ID", value: orderId },
    { icon: "fa-credit-card", label: "Payment Method", value: paymentMethod },
    { icon: "fa-coins", label: "Currency", value: fiat },
    { icon: "fa-arrow-trend-up", label: merchantTier ? "Merchant Rate (1 USD)" : "Market Price (1 USD)", value: `${money(price)} ${fiat}` },
    ...(isSell ? [
      { icon: "fa-coins", label: "You Receive", value: `+ ${money(fiatAmount)} ${fiat}`, kind: "receive" },
      { icon: "fa-layer-group", label: "Sell Amount", value: `- ${money(merchantSell?.sellAmount ?? base)} USD`, kind: "negative" },
      ...(platformChargeAmount != null ? [
        { icon: "fa-percent", label: `Selling Fee${(sellChargePercent ?? 0) > 0 ? ` (${money(sellChargePercent!)}%)` : ""}`, value: `- ${money(userSell?.sellingFee ?? sellChargeAmount ?? 0)} USD`, kind: "negative" },
        { icon: "fa-percent", label: `Platform Charge${(platformChargePercent ?? 0) > 0 ? ` (${money(platformChargePercent!)}%)` : ""}`, value: `- ${money(userSell?.platformCharge ?? platformChargeAmount)} USD`, kind: "negative" },
      ] : merchantTier ? [] : [{ icon: "fa-percent", label: `Platform Charge${chargePercent > 0 ? ` (${money(chargePercent)}%)` : ""}`, value: `- ${money(fee)} USD`, kind: "negative" }]),
    ] : [
      { icon: "fa-layer-group", label: "You Pay", value: `${money(fiatAmount)} ${fiat}`, kind: "pay" },
      { icon: "fa-wallet", label: merchantTier ? "Amount USD" : "Received USD", value: `+ ${money(base)} USD`, kind: "positive" },
      ...(!merchantTier ? [{ icon: "fa-gift", label: `Buy Commission${bonusPercent == null ? "" : ` (${money(bonusPercent)}%)`}`, value: `+ ${money(bonus)} USD`, kind: "positive" }] : []),
      ...(!merchantTier ? [{ icon: "fa-percent", label: `Platform Charge${(platformChargePercent ?? chargePercent) > 0 ? ` (${money(platformChargePercent ?? chargePercent)}%)` : ""}`, value: `- ${money(platformChargeAmount ?? fee)} USD`, kind: "negative" }] : []),
    ]),
  ];
  if (merchantTier) {
    if (merchantTier.bonus_usd > 0) rows.push({ icon: "fa-gift", label: `${merchantTier.bonus_side === "sell" ? "Sell" : "Buy"} Commission${merchantTier.bonus_percent > 0 ? ` (${money(merchantTier.bonus_percent)}%)` : ""}`, value: `+ ${money(merchantTier.bonus_usd)} USD`, kind: "positive" });
    if (merchantTier.charge_usd > 0) rows.push({ icon: "fa-percent", label: `Platform Charge${merchantTier.charge_percent > 0 ? ` (${money(merchantTier.charge_percent)}%)` : ""}`, value: `- ${money(merchantSell?.charge ?? merchantTier.charge_usd)} USD`, kind: "negative" });
  }
  const fields = Object.entries(paymentFields || {}).filter(([, value]) => value != null && String(value).trim() !== "");

  const summary = <div className={styles.summary}>
    <button type="button" className={styles.summaryButton} onClick={() => setOpen(!open)} aria-expanded={open}><span><i className="fa-solid fa-clipboard-list" aria-hidden="true" /> Order Summary</span><i className={`fa-solid fa-chevron-${open ? "up" : "down"}`} aria-hidden="true" /></button>
    {open && <div className={styles.rows}>
      {rows.map(row => <div key={row.label} className={`${styles.row} ${row.kind ? styles[row.kind as keyof typeof styles] : ""}`}><span><i className={`fa-solid ${row.icon}`} aria-hidden="true" />{row.label}</span><strong>{row.value}{row.label === "Order ID" && <button type="button" className={styles.copy} aria-label={copied ? "Order ID copied" : "Copy order ID"} title={copied ? "Copied" : "Copy order ID"} onClick={copyOrderId}><i className={`fa-${copied ? "solid fa-check" : "regular fa-copy"}`} aria-hidden="true" /></button>}</strong></div>)}
      <div className={`${styles.row} ${styles.total}`}><span><i className="fa-solid fa-coins" aria-hidden="true" />{isSell && merchantTier ? "Total Sell (USD)" : isSell ? "Sell Total (USD)" : "Total Receive USD"}</span><strong>{isSell ? "-" : "+"} {money(total)} USD</strong></div>
    </div>}
  </div>;

  if (summaryOnly) return <div className={`${styles.overview} ${isSell ? styles.sell : styles.buy}`}>{summary}</div>;

  return <div className={`${styles.overview} ${isSell ? styles.sell : styles.buy}`}>
    <div className={styles.amount}>
      <div className={styles.amountLabel}><i className={`fa-solid ${isSell ? "fa-hand-holding-dollar" : "fa-sack-dollar"}`} aria-hidden="true" /><strong>{isSell ? "You Receive" : "Pay Now"}</strong></div>
      <div className={styles.amountValue}><strong>{money(fiatAmount)} {fiat}</strong><small>{isSell && merchantSell ? "Sell Amount" : isSell ? "Sell USD" : "You Will Receive"}: {isSell ? "-" : "+"}{money(merchantSell?.netTotal ?? total)} USD</small></div>
    </div>
    {summary}
    <div className={styles.method}>
      <span className={styles.methodIcon}><i className="fa-solid fa-credit-card" aria-hidden="true" /></span>
      <span className={styles.methodName}><strong>{paymentMethod || "Payment Method"}</strong>{!methodNameOnly && <small>{fiat} Payment Details</small>}</span>
      {!methodNameOnly && clock && <span className={styles.methodTime}><i className="fa-solid fa-hourglass-half" aria-hidden="true" /><span><small>Order Time</small><strong>{clock}</strong></span></span>}
      {!methodNameOnly && fields.length > 0 && <div className={styles.methodFields}>{fields.map(([label, value]) => <div key={label}><span>{label.replaceAll("_", " ")}</span><strong>{value}</strong></div>)}</div>}
    </div>
  </div>;
}
