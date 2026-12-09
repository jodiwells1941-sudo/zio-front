'use client';

import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import styles from '@/app/dashboard/local-buy-sell/my-orders/sell-view/PaymentReceivedModel.module.css';

export interface PaymentSummaryRow {
  label: string;
  value: string;
  icon?: string;
  tone?: 'negative' | 'receive';
  total?: boolean;
}

interface PaymentReceivedModelProps {
  isOpen: boolean;
  onClose: () => void;
  setConfirmPayment: () => void;
  buyerName: string;
  amount: number;
  currency: string;
  details?: PaymentSummaryRow[];
  p2pVariant?: boolean;
}

export function PaymentReceivedModel({ isOpen, onClose, setConfirmPayment, buyerName, amount, currency, details = [], p2pVariant = false }: PaymentReceivedModelProps) {
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    if (!isOpen) setVerified(false);
  }, [isOpen]);

  if (!isOpen) return null;

  const formattedAmount = Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const total = details.find(row => row.total);
  const copyOrderId = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success('Order ID copied.');
    } catch {
      toast.error('Could not copy the Order ID.');
    }
  };

  return (
    <div className={styles.overlay} onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`${styles.dialog} ${styles.confirmDialog} ${styles.sell} ${p2pVariant ? styles.p2pConfirm : ''} p2p-payment-received-confirm`} role="dialog" aria-modal="true" aria-labelledby="p2p-confirm-payment-title">
        <div className={styles.scrollBody}>
          <header className={styles.header}>
            <span className={styles.headerIcon} aria-hidden="true"><i className="fa-solid fa-shield-halved" /></span>
            <button type="button" className={styles.close} onClick={onClose} aria-label="Close modal">×</button>
            <div className={styles.headerCopy}>
              <h2 id="p2p-confirm-payment-title">Confirm Payment</h2>
              <p>Verify the payment and buyer&apos;s name before releasing USD.</p>
            </div>
          </header>

          <ol className={styles.steps} aria-label="Order progress">
            <li><span aria-hidden="true">1</span>Request</li>
            <li aria-current="step"><span aria-hidden="true">2</span>Confirm</li>
            <li><span aria-hidden="true">3</span>Submitted</li>
          </ol>

          <div className={styles.expectedPayment}>
            <span><i className="fa-solid fa-hand-holding-dollar" aria-hidden="true" />You Receive</span>
            <div className={styles.expectedPaymentValue}><strong>{formattedAmount} {currency}</strong></div>
            {total && <small className={styles.expectedPaymentNote}>Sell USD = <b>{total.value}</b></small>}
          </div>

          {details.length > 0 && (
            <details className={styles.orderSummary}>
              <summary className={styles.summaryToggle}>
                <span><i className="fa-solid fa-clipboard-list" aria-hidden="true" />Order Summary</span>
                <i className="fa-solid fa-chevron-down" aria-hidden="true" />
              </summary>
              <div className={styles.summaryContent}>
                {details.map((row, index) => (
                  <div key={`${row.label}-${index}`} className={`${styles.summaryRow} ${row.total ? styles.summaryTotal : ''} ${row.label === 'You Receive' ? `${styles.received} p2p-summary-row-received` : row.tone === 'negative' ? styles.negative : ''}`}>
                    <span><i className={`fa-solid ${row.icon || 'fa-circle'}`} aria-hidden="true" />{row.label}</span>
                    <div className={styles.summaryValue}>
                      <strong>{row.value}</strong>
                      {row.label === 'Order ID' && <button type="button" className={styles.copyButton} onClick={() => void copyOrderId(row.value)} aria-label="Copy Order ID"><i className="fa-regular fa-copy" aria-hidden="true" /></button>}
                    </div>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>

        <label className={styles.verification}>
          <input type="checkbox" checked={verified} onChange={event => setVerified(event.target.checked)} />
          <span>I confirm receipt of <strong>{currency} {formattedAmount}</strong> from <strong>{buyerName}</strong> in my account.</span>
        </label>
        <footer className={styles.footer}>
          <button type="button" className={styles.cancelButton} onClick={onClose}>Cancel</button>
          <button type="button" className={styles.confirmButton} disabled={!verified} onClick={setConfirmPayment}>
            <i className="fa-regular fa-paper-plane" aria-hidden="true" />Confirm &amp; Release
          </button>
        </footer>
      </section>
    </div>
  );
}
