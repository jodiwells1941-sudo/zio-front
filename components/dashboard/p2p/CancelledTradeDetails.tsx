"use client";

import Link from "next/link";
import TradeOverview from "./TradeOverview";
import styles from "./CancelledTradeDetails.module.css";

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
  merchantTier?: { name?: string; charge_percent: number; charge_usd: number; bonus_percent: number; bonus_usd: number } | null;
  merchantRateGapUsd?: number;
  status: number;
  reason?: string | null;
  backHref: string;
  paymentFields?: Record<string, string | number | null | undefined>;
};

export default function CancelledTradeDetails({ side, orderId, fiatAmount, assetAmount, price, fiat, paymentMethod, fee, chargePercent, platformChargeAmount, platformChargePercent, sellChargeAmount, sellChargePercent, bonus, bonusPercent, merchantTier, merchantRateGapUsd, status, reason, backHref }: Props) {
  const title = status === 3 ? "Request Declined" : status === 4 ? "Request Unavailable" : "Order Cancelled";
  const description = status === 3
    ? "The trade request was declined. No further payment is required."
    : status === 4
      ? "The request could not continue because the required balance was unavailable."
      : "This order has been cancelled. No further payment is required.";
  return <section className={`${styles.panel} ${side === "sell" ? styles.sell : styles.buy}`} aria-label={title}>
    <div className={styles.status}>
      <span className={styles.icon}><i className="fa-solid fa-xmark" aria-hidden="true" /></span>
      <div className={styles.statusText}>
        <span className={styles.eyebrow}>Trade closed</span>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      <span className={styles.badge}>{title}</span>
    </div>
    {reason?.trim() && <div className={styles.reason}><i className="fa-regular fa-circle-info" aria-hidden="true" /><span><strong>Reason</strong>{reason}</span></div>}
    <div className={styles.details}>
      <TradeOverview side={side} orderId={orderId} fiatAmount={fiatAmount} assetAmount={assetAmount} price={price} fiat={fiat} paymentMethod={paymentMethod} fee={fee} chargePercent={chargePercent} platformChargeAmount={platformChargeAmount} platformChargePercent={platformChargePercent} sellChargeAmount={sellChargeAmount} sellChargePercent={sellChargePercent} bonus={bonus} bonusPercent={bonusPercent} merchantTier={merchantTier} merchantRateGapUsd={merchantRateGapUsd} methodNameOnly />
    </div>
    <div className={styles.footer}><span><i className="fa-solid fa-lock" aria-hidden="true" /> This trade is closed.</span><Link href={backHref}><i className="fa-solid fa-arrow-left" aria-hidden="true" /> Back to Orders</Link></div>
  </section>;
}
