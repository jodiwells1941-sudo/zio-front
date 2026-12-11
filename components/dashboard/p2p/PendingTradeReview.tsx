"use client";

import { type ReactNode } from "react";
import styles from "./PendingTradeReview.module.css";
import TradeOverview from "./TradeOverview";

type PendingTradeReviewProps = {
  orderId: string;
  isSeller: boolean;
  counterpartyName: string;
  sellerName: string;
  buyerName: string;
  fiatAmount: number;
  assetAmount: number;
  price: number;
  fiat: string;
  asset: string;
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
  secondsLeft: number;
  actions?: ReactNode;
  onCancel?: () => void;
  cancelling?: boolean;
  summaryDefaultOpen?: boolean;
};

export default function PendingTradeReview({
  orderId, isSeller, counterpartyName, sellerName, buyerName, fiatAmount,
  assetAmount, price, fiat, asset, paymentMethod, fee = 0, chargePercent = 0, platformChargeAmount, platformChargePercent, sellChargeAmount, sellChargePercent, bonus = 0, bonusPercent, merchantTier, merchantRateGapUsd = 0,
  secondsLeft, actions, onCancel, cancelling = false, summaryDefaultOpen = true,
}: PendingTradeReviewProps) {
  const safeSeconds = Math.max(0, Math.floor(secondsLeft || 0));
  const countdown = `${String(Math.floor(safeSeconds / 60)).padStart(2, "0")}:${String(safeSeconds % 60).padStart(2, "0")}`;

  return (
    <section className={isSeller ? `${styles.review} ${styles.sell}` : styles.review} aria-label="Pending trade request">
      <div className={styles.hero}>
        <span className={styles.heroIcon}><i className={`fa-solid ${actions ? "fa-clipboard-check" : "fa-hourglass-half"}`} aria-hidden="true" /></span>
        <div className={styles.heroText}>
          <span className={styles.eyebrow}>{actions ? "Action required" : "Request submitted"}</span>
          <h2>{actions ? "Review trade request" : "Waiting for approval"}</h2>
          <p>{actions ? `${counterpartyName} placed an order. Check the amounts before you respond.` : `Your request is with ${counterpartyName}. This page updates when they respond.`}</p>
        </div>
        <div className={styles.timer} aria-label={`${countdown} remaining to review`}>
          <span>Time left</span><strong>{countdown}</strong>
        </div>
      </div>

      <div className={styles.body}>
        <TradeOverview side={isSeller ? "sell" : "buy"} orderId={orderId} fiatAmount={fiatAmount} assetAmount={assetAmount} price={price} fiat={fiat} paymentMethod={paymentMethod} fee={fee} chargePercent={chargePercent} platformChargeAmount={platformChargeAmount} platformChargePercent={platformChargePercent} sellChargeAmount={sellChargeAmount} sellChargePercent={sellChargePercent} bonus={bonus} bonusPercent={bonusPercent} merchantTier={merchantTier} merchantRateGapUsd={merchantRateGapUsd} secondsLeft={secondsLeft} defaultOpen={summaryDefaultOpen} />

        {actions && <div className={styles.actionArea}>
          <div><strong>Confirm this request</strong><span>Approval starts the payment step. Cancelling closes the request.</span></div>
          <div className={styles.actions}>{onCancel && <button type="button" data-decision="cancel" onClick={onCancel} disabled={cancelling}>Cancel Order</button>}{actions}</div>
        </div>}
        {!actions && <div className={styles.waiting}><span className={styles.waitingIcon}><i className="fa-solid fa-hourglass-half" aria-hidden="true" /></span><small>Request submitted</small><span className={styles.waitingClock}><i className="fa-regular fa-clock" aria-hidden="true" />{countdown}</span><strong>{isSeller ? "Waiting for buyer's payment" : "Waiting for seller approval"}</strong><p>Your request is being reviewed. This panel will update when the {isSeller ? "buyer" : "seller"} responds.</p><span className={styles.waitingDots} aria-hidden="true">•••</span>{onCancel && <button type="button" className={styles.cancelButton} onClick={onCancel} disabled={cancelling}>Cancel Order</button>}</div>}
      </div>
    </section>
  );
}
