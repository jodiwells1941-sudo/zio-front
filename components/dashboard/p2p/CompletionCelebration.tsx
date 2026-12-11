"use client";

import { YOU_PAY_LABEL, YOU_RECEIVE_LABEL, type LocalOrderSummaryRow } from "@/app/dashboard/local-buy-sell/localOrderSummary";
import { toast } from "react-toastify";

const displayCurrency = (value: string) => value.replace(/\bUSDT\b/gi, "USD");

type Props = {
  isOpen: boolean;
  onClose: () => void;
  receivedAmount?: string;
  paidAmount?: string;
  summaryRows?: LocalOrderSummaryRow[];
  themeSide?: "buy" | "sell";
  p2pTheme?: boolean;
};

export default function CompletionCelebration({
  isOpen,
  onClose,
  receivedAmount,
  paidAmount,
  summaryRows = [],
  themeSide = "buy",
  p2pTheme = false,
}: Props) {
  if (!isOpen) return null;

  const paidDisplay = paidAmount ? displayCurrency(paidAmount) : null;
  const isUsdSale = themeSide === "sell" && !!paidDisplay?.endsWith(" USD");

  const copyOrderId = async (orderId: string) => {
    try {
      await navigator.clipboard.writeText(orderId);
      toast.success("Order ID copied.");
    } catch {
      toast.error("Could not copy the order ID.");
    }
  };

  return (
    <div className={`completionCelebration ${p2pTheme ? `completionCelebration--p2p completionCelebration--p2p-${themeSide}` : ""}`} role="dialog" aria-modal="true" aria-labelledby="completion-celebration-title">
      <section className={`completionCard completionCard--${themeSide} ${p2pTheme ? "completionCard--p2p" : ""}`}>
        <div className="completionHeader">
          <button type="button" className="completionClose" onClick={onClose} aria-label="Close completion dialog">
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
          <div className="completionBadge" aria-hidden="true">
            <i className="fa-solid fa-check" />
          </div>
          <span className="completionSparkles" aria-hidden="true">✦</span>
          <span className="completionEyebrow mt-2">Order Completed</span>
          <h2 className="mt-3" id="completion-celebration-title">
            {themeSide === "sell" ? "Sell" : "Buy"} <span>Successfull</span>
          </h2>
        </div>
        <div className="completionBody">
          {receivedAmount ? (
            <>
              <div className="completionAmounts mb-2 pb-2" aria-label="Completed trade amounts">
                <div className="completionReceivedBlock">
                  <span className="completionReceivedIcon">
                    <i className={`fa-solid ${themeSide === "sell" ? "fa-download" : "fa-cart-shopping"}`} aria-hidden="true" />
                  </span>
                  <div>
                    <span className="completionAmountLabel">{YOU_RECEIVE_LABEL}</span>
                    <p className="completionReceivedAmount">{displayCurrency(receivedAmount)}</p>
                  </div>
                  <span className="completionWallet" aria-hidden="true">
                    <i className="fa-solid fa-money-bill" />
                    <i className="fa-solid fa-wallet" />
                  </span>
                  {paidDisplay && (
                    <small className="completionPaidBadge">
                      {isUsdSale ? "Sell USD =" : YOU_PAY_LABEL} <b>{isUsdSale ? "$" : ""}{paidDisplay}</b>
                    </small>
                  )}
                </div>
              </div>
              {/* <p className="completionMessage"><i className="fa-solid fa-circle-check" aria-hidden="true" />Your local trade has been completed successfully.</p> */}
            </>
          ) : (
            <p className="completionMessage">Your order has been completed successfully.</p>
          )}
          {summaryRows.length > 0 && <details className={`completionSummary completionSummary--${themeSide}`}>
            <summary>
              <span><i className="fa-solid fa-receipt" aria-hidden="true" /> Order Summary</span>
              <i className="fa-solid fa-chevron-down completionSummaryChevron" aria-hidden="true" />
            </summary>
            <dl className="completionSummaryRows">
              {summaryRows.map((row, index) => <div className={`completionSummaryRow ${row.total ? "completionSummaryRow--total" : ""} ${!row.total && row.value.trimStart().startsWith("+") ? "completionSummaryRow--positive-amount" : ""} ${row.tone ? `completionSummaryRow--${row.tone}` : ""} ${row.label === YOU_RECEIVE_LABEL ? "completionSummaryRow--fiat-received" : row.label === YOU_PAY_LABEL ? "completionSummaryRow--fiat-paid" : ""}`} key={`${row.label}-${index}`}>
                <dt><i className={`fa-solid ${row.label === YOU_RECEIVE_LABEL ? "fa-arrow-down" : row.icon}`} aria-hidden="true" />{displayCurrency(row.label)}</dt>
                <dd>
                  {displayCurrency(row.value)}
                  {row.label === "Order ID" && (
                    <button type="button" className="completionCopy" aria-label="Copy order ID" onClick={() => void copyOrderId(row.value)}>
                      <i className="fa-regular fa-copy" aria-hidden="true" />
                    </button>
                  )}
                </dd>
              </div>)}
            </dl>
          </details>}
        </div>
        <div className="completionFooter">
          <button type="button" className="completionButton" onClick={onClose}>
            <i className="fa-regular fa-comment-dots" aria-hidden="true" />
            Leave Feedback
            <i className="fa-solid fa-arrow-right" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
