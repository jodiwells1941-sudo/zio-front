'use client';

import styles from './PaymentReceivedModel.module.css';
import { YOU_RECEIVE_LABEL, type LocalOrderSummaryRow } from '../../localOrderSummary';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';

// ─── Types ────────────────────────────────────────────────────────────────────

interface PaymentReceivedModelProps {
  isOpen: boolean;
  side: 'buy' | 'sell';
  onClose: () => void;
  setConfirmPayment: () => void;
  buyerName: string;
  amount: number;
  currency: string;
  details?: LocalOrderSummaryRow[];
}

// ─── Component ────────────────────────────────────────────────────────────────

export function PaymentReceivedModel({
  isOpen,
  side,
  onClose,
  setConfirmPayment,
  amount,
  currency,
  details = [],
}: PaymentReceivedModelProps) {
  const [paymentVerified, setPaymentVerified] = useState(false);

  useEffect(() => {
    if (!isOpen) setPaymentVerified(false);
  }, [isOpen]);

  if (!isOpen) return null;

  const formattedAmount = Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sellTotal = details.find(row => row.total);

  const copyOrderId = async (orderId: string) => {
    try {
      await navigator.clipboard.writeText(orderId);
      toast.success('Order ID copied.');
    } catch {
      toast.error('Could not copy the order ID.');
    }
  };

  return (
    <div className={styles.overlay} onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`${styles.dialog} ${styles.confirmDialog} ${styles[side]}`} role="dialog" aria-modal="true" aria-labelledby="payment-confirm-title">
        <div className={styles.scrollBody}>
          <header className={styles.header}>
            <span className={styles.headerIcon} aria-hidden="true"><i className="fa-solid fa-shield-halved" /></span>
            <button onClick={onClose} className={styles.close} aria-label="Close modal" type="button">×</button>
            <div className={styles.headerCopy}>
              <h2 id="payment-confirm-title">Confirm Payment</h2>
              <p>The buyer marked this order as paid. Verify that you received the payment before releasing the order.</p>
            </div>
          </header>

          <ol className={styles.steps} aria-label="Order progress">
            <li><span aria-hidden="true">1</span>Request</li>
            <li aria-current="step"><span aria-hidden="true">2</span>Confirm</li>
            <li><span aria-hidden="true">3</span>Submitted</li>
          </ol>

          <div className={styles.expectedPayment}>
            <span><i className="fa-solid fa-hand-holding-dollar" aria-hidden="true" />{YOU_RECEIVE_LABEL}</span>
            <div className={styles.expectedPaymentValue}>
              <strong>{formattedAmount} {currency}</strong>
            </div>
            {sellTotal && (
              <small className={styles.expectedPaymentNote}>
                Sell USD = <b>{sellTotal.value.replace(/^-s*/, '$')}</b>
              </small>
            )}
          </div>

          {details.length > 0 && (
            <details className={styles.orderSummary} open>
              <summary className={styles.summaryToggle}>
                <span><i className="fa-solid fa-clipboard-list" aria-hidden="true" /> Order Summary</span>
                <i className="fa-solid fa-chevron-down" aria-hidden="true" />
              </summary>
              <div className={styles.summaryContent}>
                {details.map((row, index) => {
                  const isReceivedAmount = row.label === YOU_RECEIVE_LABEL;
                  const tone = isReceivedAmount ? styles.received : row.tone === 'negative' ? styles.negative : '';
                  return (
                    <div key={`${row.label}-${index}`} className={`${styles.summaryRow} ${row.total ? styles.summaryTotal : ''} ${tone}`}>
                      <span><i className={`fa-solid ${isReceivedAmount ? 'fa-arrow-down' : row.icon || 'fa-circle'}`} aria-hidden="true" />{row.total ? 'Sell Total (USD)' : row.label}</span>
                      <div className={styles.summaryValue}>
                        <strong>{row.value}</strong>
                        {row.label === 'Order ID' && (
                          <button type="button" className={styles.copyButton} aria-label="Copy order ID" onClick={() => void copyOrderId(row.value)}>
                            <i className="fa-regular fa-copy" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </details>
          )}
        </div>

        <label className={styles.verification}>
          <input type="checkbox" checked={paymentVerified} onChange={event => setPaymentVerified(event.target.checked)} />
          <span>I confirm receipt of <strong>{currency} {formattedAmount}</strong>.</span>
        </label>
        <footer className={styles.footer}>
          <button type="button" className={styles.cancelButton} onClick={onClose}>Cancel</button>
          <button
            type="button"
            className={styles.confirmButton}
            disabled={!paymentVerified}
            onClick={setConfirmPayment}
          >
            <i className="fa-regular fa-paper-plane" aria-hidden="true" />
            Confirm &amp; Release
          </button>
        </footer>
      </section>
    </div>
  );
}
