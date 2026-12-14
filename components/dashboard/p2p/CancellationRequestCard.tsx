"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import styles from "./CancellationRequestCard.module.css";

type Props = {
  side: "buy" | "sell";
  orderId: string;
  fiatAmount: number;
  fiat: string;
  summary: ReactNode;
  busy: boolean;
  onDecline: () => void;
  onAccept: () => void;
};

export default function CancellationRequestCard({ side, orderId, fiatAmount, fiat, summary, busy, onDecline, onAccept }: Props) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(true);

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (!open || busy) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [open, busy]);

  return (
    <>
      {!open && <button type="button" className={`${styles.reopen} ${styles[side]}`} onClick={() => setOpen(true)}><i className="fa-solid fa-circle-exclamation" aria-hidden="true" /> Review cancellation request</button>}
      {mounted && open && createPortal(
        <div className={`${styles.overlay} ${styles[side]}`}>
          <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="cancellation-request-title" aria-describedby="cancellation-request-description">
            <button type="button" className={styles.close} onClick={() => setOpen(false)} disabled={busy} aria-label="Close cancellation request"><i className="fa-solid fa-xmark" aria-hidden="true" /></button>
            <div className={styles.heading}><span className={styles.icon}><i className="fa-solid fa-circle-exclamation" aria-hidden="true" /></span><div><small>Order cancellation</small><h2 id="cancellation-request-title">Cancellation Requested</h2><p id="cancellation-request-description">The other party asked to cancel this order.</p></div></div>
            <div className={styles.orderInfo}><div><span>Order ID</span><strong>{orderId}</strong></div><div><span>Payment amount</span><strong>{Number(fiatAmount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {fiat}</strong></div></div>
            <div className={styles.summary}>{summary}</div>
            <p className={styles.note}>Cancel keeps the order active. Accept cancels the order and refunds reserved funds.</p>
            <div className={styles.actions}>
              <button type="button" className={styles.decline} onClick={onDecline} disabled={busy}><i className="fa-solid fa-xmark" aria-hidden="true" /> Cancel</button>
              <button type="button" className={styles.accept} onClick={onAccept} disabled={busy}>{busy ? <><i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> Processing…</> : <><i className="fa-solid fa-check" aria-hidden="true" /> Accept</>}</button>
            </div>
          </section>
        </div>, document.body
      )}
    </>
  );
}
