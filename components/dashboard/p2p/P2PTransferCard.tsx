"use client";

import { getMerchantAccount } from "@/app/api/merchant";
import { acceptTradeCancellation, declineTradeCancellation, extendTradePaymentTime, getTrade, requestTradeCancellation, sendTradeMessage, updateTradeStatus } from "@/app/api/trade";
import { getTradeEcho } from "@/utils/tradeEcho";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import OrderCompleted from "./OrderCompleted";
import { getCompletionThemeSide, getTradeAssetLabel, getViewerOrderAmountDisplay } from "./p2pOrderDisplay";
import P2PPendingAmmountCard from "./P2PPendingAmmountCard";
import OrderDetailsCard from "../wallet/sell/OrderDetailsCard";
import PendingTradeReview from "./PendingTradeReview";
import TradeProgressSteps from "@/app/dashboard/local-buy-sell/my-orders/TradeProgressSteps";
import TradeOverview from "./TradeOverview";
import CancellationRequestCard from "./CancellationRequestCard";
import { getUserInfo } from "@/utils/auth";
import CancelledTradeDetails from "./CancelledTradeDetails";
import { useExpiryTimer } from "@/hooks/useExpiryTimer";
import proofStyles from "@/app/dashboard/local-buy-sell/my-orders/buy-view/PaymentProofModal.module.css";
import paymentTimeStyles from "@/app/dashboard/local-buy-sell/my-orders/PaymentTimeExtension.module.css";

// ─── Types ────────────────────────────────────────────────────────────────────

export type PaymentStatus = "payment" | "pending" | "completed" | "rejected";

export interface SellMethodField {
  key: string;
  label: string;
  type: string;
  required: boolean;
  placeholder?: string;
  pattern?: string;
  mono?: boolean;
}

export interface TradeData {
  id: number;
  order_id: string;
  user_price: string;
  payable_amount: string;
  receivable_amount: string;
  is_client: boolean;
  is_ad_owner?: boolean;
  /**
   * 1=pending  2=approved  3=rejected  4=rejected_for_balance
   * 5=dispatched  6=dispatch_approved  7=dispatch_rejected
   * 8=dispatch_timeout  9=completed (feedback allowed)  10=appealed
   */
  status: number;
  notes: string | null;
  type: string; // "buy" | "sell"
  is_client_seller: boolean;
  created_at: string;
  pending_time_limit: string;
  status_list: number[];
  payment_expires_at?: string | null;
  release_expires_at?: string | null;
  cancel_requested_at?: string | null;
  cancel_requested_by?: number | null;
  seller_id?: number;
  buyer_id?: number;
  charge_amount?: number;
  charge_percent?: number;
  user_platform_charge_amount?: number | null;
  user_platform_charge_percent?: number | null;
  user_sell_charge_amount?: number | null;
  user_sell_charge_percent?: number | null;
  bonus_amount?: number;
  bonus_percent?: number;
  merchant_rate_gap_usd?: number | null;
  merchant_tier?: { id: string; name: string; bonus_percent: number; charge_percent: number; bonus_usd: number; charge_usd: number; bonus_side?: "buy" | "sell" } | null;
  current_status: {
    id: number;
    note: string;
    status: string;
    status_text: string;
    method: string;
    with_fiat: string;
    user: { id: number; name: string; avatar: string } | null;
  } | null;
  p2p_ad: {
    ad_create_type?: "local" | "merchant";
    type?: "buy" | "sell";
    asset: string;
    with_fiat: string;
    payment_time_limit: number;
    payment_method: {
      remarks: string | null;
      qr_code: string | null;
      field_values: Record<string, string>;
      sell_method: {
        name: string;
        fields: SellMethodField[];
        icon: string;
      };
    };
  };
  client: { id: number; name: string; avatar: string };
  customer: { id: number; name: string; avatar: string };
  trade_review?: any;
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface P2PTransferCardProps {
  /** Raw trade.status from the parent (1 = pending). */
  pendingStatus?: number;
  /** Remaining seconds in the pending window. */
  pendingTimeLeft?: number;
  /** ISO string for pending_time_limit from backend. */
  pendingExpireTime?: string | null;
  /** Optional callback fired when the countdown hits zero. */
  onTradeExpired?: () => void;
  /** Keep the parent detail layout in sync so it can mount the chat on approval. */
  onStatusChange?: (status: number) => void;
  /** Hide rejection from the order-detail UI and control the summary default. */
  hideRejectAction?: boolean;
  summaryDefaultOpen?: boolean;
  /** Panel context determines where a submitted review returns. */
  panel?: "user" | "merchant";
}

// ─── Status helpers ───────────────────────────────────────────────────────────

export function resolveUIStatus(status: number): PaymentStatus {
  if ([9, 6].includes(status)) return "completed";
  if (status === 5) return "pending";
  if ([3, 4, 7, 8, 10].includes(status)) return "rejected";
  return "payment"; // 1, 2
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function parseApiDateToMs(dateStr?: string | null): number | null {
  if (!dateStr) return null;
  const direct = new Date(dateStr).getTime();
  if (!Number.isNaN(direct)) return direct;
  const normalized = dateStr.includes("T")
    ? dateStr
    : dateStr.replace(" ", "T");
  const retry = new Date(normalized).getTime();
  return Number.isNaN(retry) ? null : retry;
}

// ─── Status Banner ────────────────────────────────────────────────────────────

function StatusBanner({ status, canApprove = false }: { status: number; canApprove?: boolean }) {
  const map: Record<number, React.ReactElement> = {
    1: (
      <div className="toast-body p-2 rounded-2 text-white toast-bg-warning">
        <span className="spinner-border spinner-border-sm me-2" role="status" />
        {canApprove ? "Action required — review this trade request" : "Pending — waiting for approval"}
      </div>
    ),
    2: (
      <div className="toast-body p-2 rounded-2 text-white toast-bg-success p2pOrderAccepted d-flex align-items-center">
        <i className="fas fa-check me-2" />
        Buy Request Accepted — please transfer payment now
      </div>
    ),
    3: (
      <div className="toast-body p-2 rounded-2 text-white toast-bg-danger d-flex align-items-center">
        <i className="fas fa-times me-2" />
        Order Rejected by Seller
      </div>
    ),
    4: (
      <div className="toast-body p-2 rounded-2 text-white toast-bg-danger d-flex align-items-center">
        <i className="fas fa-times me-2" />
        Order Rejected — Insufficient Balance
      </div>
    ),
    5: (
      <div className="toast-body p-2 rounded-2 text-white toast-bg-warning d-flex align-items-center">
        <span className="spinner-border spinner-border-sm me-2" role="status" />
        Payment Dispatched — waiting for seller to release crypto
      </div>
    ),
    7: (
      <div className="toast-body p-2 rounded-2 text-white toast-bg-danger d-flex align-items-center">
        <i className="fas fa-times me-2" />
        Dispatch Rejected — sent to admin for review
      </div>
    ),
    9: (
      <div className="toast-body p-2 rounded-2 text-white toast-bg-success d-flex align-items-center">
        <i className="fas fa-check me-2" />
        Order Completed Successfully
      </div>
    ),
  };
  return map[status] ?? null;
}

// ─── Copy Button ──────────────────────────────────────────────────────────────

export function CopyBtn({ text, id }: { text: string; id: string }) {
  const [copied, setCopied] = useState(false);
  const handle = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <button className="p2pCopyBtn" type="button" aria-label="copy" onClick={handle}>
      {copied ? (
        <i className="fa-solid fa-check text-success" />
      ) : (
        <i className="fa-regular fa-copy" />
      )}
    </button>
  );
}

// ─── Order Details Accordion (legacy — kept for the proof modal's inline summary) ──

function OrderDetailsAccordion({
  rows,
}: {
  rows: Array<{ label: string; value: string }>;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="p2pOrderDetails">
      <button
        className="p2pOrderDetailsHeader"
        type="button"
        onClick={() => setOpen((o) => !o)}
      >
        <span>Order details</span>
        <i className={`fa-solid fa-angle-${open ? "up" : "down"}`} />
      </button>
      {open && (
        <div className="p2pOrderDetailsBody">
          {rows.map((row, i) => (
            <div key={`${row.label}-${i}`} className="p2pDetailRow">
              <span className="p2pMuted">{row.label}</span>
              <span className={`p2pDetailVal ${i === 0 ? "green" : ""}`}>
                {row.value}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PaymentProofModal({
  isOpen,
  trade,
  onClose,
  onSuccess,
}: {
  isOpen: boolean;
  trade: TradeData | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [note, setNote] = useState("I have paid the seller.");
  const [proofFiles, setProofFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [uploadedProofCount, setUploadedProofCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [activeUploadIndex, setActiveUploadIndex] = useState<number | null>(null);
  const [proofError, setProofError] = useState(false);
  const [orderDetailsExpanded, setOrderDetailsExpanded] = useState(false);
  const uploadInputId = useId();
  const orderDetailsId = useId();
  const receiptInputRef = useRef<HTMLInputElement>(null);
  const orderView = trade ? getViewerOrderAmountDisplay(trade) : null;
  const merchantBuyProof = trade?.is_ad_owner === true && trade.p2p_ad?.ad_create_type === "merchant" && trade.p2p_ad?.type === "buy";

  useEffect(() => {
    const urls = proofFiles.map(file => URL.createObjectURL(file));
    setPreviewUrls(urls);
    return () => urls.forEach(URL.revokeObjectURL);
  }, [proofFiles]);

  useEffect(() => {
    if (!isOpen) {
      setOrderDetailsExpanded(false);
      setProofFiles([]);
      setUploadedProofCount(0);
      setNote(merchantBuyProof ? "I have paid the buyer." : "I have paid the seller.");
      setSubmitting(false);
      setActiveUploadIndex(null);
      setProofError(false);
      return;
    }
  }, [isOpen, merchantBuyProof]);

  if (!isOpen || !trade) return null;

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (uploadedProofCount > 0 || submitting) {
      toast.error("Finish submitting these receipts before changing the selection.");
      return;
    }
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);
    const validFiles = selectedFiles.filter(file => allowedTypes.has(file.type) && file.size <= 5 * 1024 * 1024);
    if (validFiles.length !== selectedFiles.length) toast.error("Use JPEG, PNG, GIF or WebP images up to 5 MB each.");
    if (validFiles.length > 0) {
      setProofFiles(current => [...current, ...validFiles]);
      setProofError(false);
    }
  };

  const removeProof = (indexToRemove: number) => {
    if (submitting || uploadedProofCount > 0) return;
    setProofFiles(current => current.filter((_, index) => index !== indexToRemove));
  };

  const adjustedTotalAmount = Number(trade.receivable_amount || 0)
    + Number(trade.bonus_amount || 0) - Number(trade.charge_amount || 0);
  const merchantTier = trade.is_ad_owner === true && trade.p2p_ad?.ad_create_type === "merchant" ? trade.merchant_tier : null;
  const displayedReceiveAmount = merchantTier
    ? Math.max(0, Number(trade.receivable_amount || 0) - Number(trade.merchant_rate_gap_usd || 0) + Number(merchantTier.bonus_usd || 0) - Number(merchantTier.charge_usd || 0))
    : adjustedTotalAmount;
  const merchantBaseAmount = Number(trade.receivable_amount || 0) - Number(trade.merchant_rate_gap_usd || 0);
  const totalAmountCurrency = getTradeAssetLabel(trade.p2p_ad);
  const proofDetailRows = merchantBuyProof ? [
    { label: "Order ID", value: trade.order_id },
    { label: "Currency", value: trade.p2p_ad.with_fiat },
    { label: `Merchant Rate (1 ${totalAmountCurrency})`, value: `${Number(trade.user_price).toFixed(2)} ${trade.p2p_ad.with_fiat}` },
    { label: "You Pay", value: orderView?.youPayLine ?? "—" },
  ] : orderView?.detailRows ?? [];
  const paymentProofSide = getCompletionThemeSide(
    trade.p2p_ad?.type,
    trade.is_ad_owner,
    trade.is_client ? "sell" : "buy",
  );

  const handleSubmit = async () => {
    if (!merchantBuyProof && proofFiles.length === 0) {
      setProofError(true);
      toast.error("Please upload at least one payment proof image before submitting.");
      return;
    }

    setProofError(false);
    setSubmitting(true);
    let uploadedCount = uploadedProofCount;
    try {
      for (let index = uploadedCount; index < proofFiles.length; index += 1) {
        setActiveUploadIndex(index);
        await sendTradeMessage(trade.id, {
          message: index === 0 ? note.trim() || "I have paid the seller." : `Additional payment receipt ${index + 1} of ${proofFiles.length}.`,
          attachment: proofFiles[index],
        });
        uploadedCount = index + 1;
        setUploadedProofCount(uploadedCount);
      }
      setActiveUploadIndex(null);
      await updateTradeStatus(trade.id, 5, merchantBuyProof ? note.trim() || "Merchant confirms payment sent." : "Buyer confirms payment sent with proof attachment");
      toast.success(proofFiles.length === 0 ? "Payment sent confirmation submitted." : proofFiles.length === 1 ? "Payment proof sent successfully." : `${proofFiles.length} payment receipts sent successfully.`);
      onSuccess();
      onClose();
    } catch (e: any) {
      const error = e?.response?.data?.message ?? "Please try again.";
      toast.error(uploadedCount > 0
        ? uploadedCount === proofFiles.length
          ? `Receipts uploaded, but order status did not update. Retry to notify the seller. ${error}`
          : `${uploadedCount} of ${proofFiles.length} receipts uploaded. Retry to send the rest. ${error}`
        : `Failed to send payment proof. ${error}`);
    } finally {
      setSubmitting(false);
      setActiveUploadIndex(null);
    }
  };

  return (
    <div className={`modal-overlay ${proofStyles.overlay}`} style={{ display: "flex" }} role="dialog" aria-modal="true" aria-labelledby="p2p-proof-title">
      <div className={`${proofStyles.modal} p2pTradeProofModal ${paymentProofSide === "sell" ? "p2pTradeProofModal--sell" : "p2pTradeProofModal--buy"}`}>
        <div className={proofStyles.header}>
          <div className={proofStyles.headerCopy}>
            <span className={proofStyles.eyebrow}><i className="fa-solid fa-shield-halved" aria-hidden="true" />Payment Confirmation</span>
            <h2 id="p2p-proof-title" className={proofStyles.title}>Submit Payment <span>Proof</span></h2>
            <p className={proofStyles.subtitle}>{merchantBuyProof ? "Confirm your payment to the buyer. You can attach a receipt if available." : "Upload a clear receipt so the seller can verify your payment."}</p>
          </div>
          <div className={proofStyles.headerArt} aria-hidden="true"><i className="fa-solid fa-receipt" /><span><i className="fa-solid fa-check" /></span></div>
          <button type="button" className={proofStyles.closeButton} aria-label="Close modal" onClick={onClose} disabled={submitting || uploadedProofCount > 0} title={uploadedProofCount > 0 ? "Finish submitting uploaded receipts" : undefined}><i className="fas fa-times" /></button>
        </div>

        <form
          className={proofStyles.form}
          onSubmit={(event) => {
            event.preventDefault();
            if (!merchantBuyProof && proofFiles.length === 0) {
              setProofError(true);
              toast.error("Please upload at least one payment proof image before submitting.");
              return;
            }
            setProofError(false);
            void handleSubmit();
          }}
        >
          <div className={proofStyles.body}>
            {orderView && <div className={proofStyles.payAmount}>
              <span className={proofStyles.payAmountLabel}><span className={proofStyles.payAmountIcon}><i className="fa-solid fa-sack-dollar" /></span>You Pay</span>
              <strong>{orderView.youPayLine}</strong>
              <small className={proofStyles.receiveBadge}>You Will Receive: <b>+ {Number(displayedReceiveAmount).toFixed(2)} {totalAmountCurrency}</b></small>
            </div>}

            <section className={proofStyles.orderDetails}>
              <button type="button" className={proofStyles.orderDetailsToggle} aria-expanded={orderDetailsExpanded} aria-controls={orderDetailsId} onClick={() => setOrderDetailsExpanded(value => !value)}>
                <span><i className="fa-solid fa-clipboard-list" aria-hidden="true" />Order Summary</span><i className="fa-solid fa-chevron-down" aria-hidden="true" />
              </button>
              {orderDetailsExpanded && <div id={orderDetailsId} className={proofStyles.orderDetailsContent}>
                {proofDetailRows.map((row, index) => <div key={`${row.label}-${index}`} className={`${proofStyles.summaryRow} ${String(row.value).trimStart().startsWith("+") ? proofStyles.p2pPositiveAmount : ""}`}><span><i className="fa-solid fa-coins" aria-hidden="true" />{row.label}</span><strong>{row.value}</strong></div>)}
                {!merchantTier && Number(trade.bonus_amount || 0) > 0 && <div className={`${proofStyles.summaryRow} ${proofStyles.summaryPositive}`}><span><i className="fa-solid fa-gift" aria-hidden="true" />Buy Commission{trade.bonus_percent != null ? ` (${Number(trade.bonus_percent).toFixed(2)}%)` : ""}</span><strong>+ {Number(trade.bonus_amount).toFixed(2)} {totalAmountCurrency}</strong></div>}
                {!merchantTier && Number(trade.user_platform_charge_amount || 0) > 0 && <div className={`${proofStyles.summaryRow} ${proofStyles.summaryNegative}`}><span><i className="fa-solid fa-percent" aria-hidden="true" />Platform Charge ({Number(trade.user_platform_charge_percent || 0).toFixed(2)}%)</span><strong>- {Number(trade.user_platform_charge_amount).toFixed(2)} {totalAmountCurrency}</strong></div>}
                {!merchantTier && Number(trade.user_sell_charge_amount || 0) > 0 && <div className={`${proofStyles.summaryRow} ${proofStyles.summaryNegative}`}><span><i className="fa-solid fa-percent" aria-hidden="true" />Selling Fee ({Number(trade.user_sell_charge_percent || 0).toFixed(2)}%)</span><strong>- {Number(trade.user_sell_charge_amount).toFixed(2)} {totalAmountCurrency}</strong></div>}
                {merchantBuyProof && <div className={`${proofStyles.summaryRow} ${proofStyles.p2pPositiveAmount}`}><span><i className="fa-solid fa-wallet" aria-hidden="true" />Amount USD</span><strong>+ {merchantBaseAmount.toFixed(2)} {totalAmountCurrency}</strong></div>}
                {merchantTier && Number(merchantTier.bonus_usd || 0) > 0 && <div className={`${proofStyles.summaryRow} ${proofStyles.summaryPositive}`}><span><i className="fa-solid fa-gift" aria-hidden="true" />{merchantTier.bonus_side === "sell" ? "Sell" : "Buy"} Commission ({Number(merchantTier.bonus_percent || 0).toFixed(2)}%)</span><strong>+ {Number(merchantTier.bonus_usd).toFixed(2)} {totalAmountCurrency}</strong></div>}
                {merchantTier && Number(merchantTier.charge_usd || 0) > 0 && <div className={`${proofStyles.summaryRow} ${proofStyles.summaryNegative}`}><span><i className="fa-solid fa-percent" aria-hidden="true" />Platform Charge ({Number(merchantTier.charge_percent || 0).toFixed(2)}%)</span><strong>- {Number(merchantTier.charge_usd).toFixed(2)} {totalAmountCurrency}</strong></div>}
                <div className={`${proofStyles.summaryRow} ${proofStyles.summaryTotal}`}><span><i className="fa-solid fa-wallet" aria-hidden="true" />Total Receive USD</span><strong>{displayedReceiveAmount.toFixed(2)} {totalAmountCurrency}</strong></div>
              </div>}
            </section>

            <section className={proofStyles.uploadSection}>
              <div className={proofStyles.sectionHeading}><div><span className={proofStyles.sectionTitle}>Payment Receipt {merchantBuyProof && "(Optional)"}</span><span className={proofStyles.sectionHint}>JPEG, PNG, GIF or WebP · Multiple images allowed · 5 MB each</span></div><i className="fa-regular fa-image" aria-hidden="true" /></div>
              {proofFiles.length === 0 && <label htmlFor={uploadInputId} className={`${proofStyles.uploadDropzone} ${proofError ? proofStyles.uploadError : ""}`}>
                <span className={proofStyles.uploadIcon}><i className="fa-solid fa-cloud-arrow-up" aria-hidden="true" /></span>
                <span className={proofStyles.uploadCopy}><strong>Choose receipt images</strong><span>Tap to browse from your device</span></span>
                <span className={proofStyles.browseButton}><i className="fa-regular fa-folder-open" aria-hidden="true" />Browse</span>
              </label>}
              <input ref={receiptInputRef} id={uploadInputId} type="file" accept="image/jpeg,image/png,image/gif,image/webp" multiple className={proofStyles.fileInput} onChange={handleFileChange} disabled={submitting || uploadedProofCount > 0} aria-required={!merchantBuyProof} aria-invalid={proofError} />
              <div className={proofStyles.uploadHelp}><i className="fa-solid fa-circle-info" aria-hidden="true" />{activeUploadIndex !== null ? `Uploading receipt ${activeUploadIndex + 1} of ${proofFiles.length}…` : uploadedProofCount > 0 ? `${uploadedProofCount} of ${proofFiles.length} images uploaded.` : merchantBuyProof ? "Receipt image is optional for this merchant payment." : "Use a receipt showing the amount, recipient and transaction time."}</div>
              {proofError && !merchantBuyProof && <div className={proofStyles.errorMessage}>Please upload at least one payment proof image.</div>}
            </section>

            {proofFiles.length > 0 && <div className={proofStyles.previewSection}>
              <div className={proofStyles.previewHeading}>Selected receipts <span>{proofFiles.length}</span></div>
              <div className={proofStyles.previewGrid}>
                {proofFiles.map((file, index) => <div key={`${file.name}-${file.lastModified}-${index}`} className={proofStyles.previewCard}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewUrls[index]} alt={`Payment receipt ${index + 1}`} className={proofStyles.previewImage} />
                  {activeUploadIndex === index && <span className={proofStyles.uploadingOverlay} role="status" aria-label={`Uploading receipt ${index + 1}`}><i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /></span>}
                  {uploadedProofCount > index && <span className={proofStyles.uploadedBadge} aria-label="Uploaded"><i className="fa-solid fa-check" aria-hidden="true" /></span>}
                  <button type="button" className={proofStyles.removeButton} aria-label={`Remove ${file.name}`} onClick={() => removeProof(index)} disabled={submitting || uploadedProofCount > 0}><i className="fa-solid fa-xmark" aria-hidden="true" /></button>
                  <span className={proofStyles.fileName}>{file.name}</span>
                </div>)}
                <button type="button" className={proofStyles.addReceiptTile} onClick={() => receiptInputRef.current?.click()} disabled={submitting || uploadedProofCount > 0} aria-label="Add another receipt"><i className="fa-solid fa-plus" aria-hidden="true" /><span>Add receipt</span></button>
              </div>
            </div>}

            <section className={proofStyles.messageSection}><label className={proofStyles.sectionTitle} htmlFor="p2p-proof-note">Message <span>(Optional)</span></label><div className={proofStyles.messageField}><i className="fa-solid fa-pencil" aria-hidden="true" /><textarea id="p2p-proof-note" className={proofStyles.messageInput} rows={2} value={note} onChange={event => setNote(event.target.value)} placeholder="Payment proof." /></div></section>
          </div>

          <div className={proofStyles.footer}>
            <button type="button" className={proofStyles.cancelButton} onClick={onClose} disabled={submitting || uploadedProofCount > 0}>Cancel</button>
            <button type="submit" className={proofStyles.submitButton} disabled={submitting}><i className={submitting ? "fa-solid fa-spinner fa-spin" : "fa-regular fa-paper-plane"} aria-hidden="true" />{submitting ? activeUploadIndex !== null ? `Uploading ${activeUploadIndex + 1}/${proofFiles.length}…` : "Confirming payment…" : "Submit Proof"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Payment Info Card ────────────────────────────────────────────────────────

export function PaymentInfoCard({
  trade,
  view,
}: {
  trade: TradeData;
  view: ReturnType<typeof getViewerOrderAmountDisplay>;
}) {
  const pm = trade.p2p_ad?.payment_method;
  const sellMethod = pm?.sell_method;
  const fieldDefs = sellMethod?.fields ?? [];
  const fieldValues = pm?.field_values ?? {};
  const remarks = pm?.remarks;
  const qrCode = pm?.qr_code;
  const orderId = trade.order_id;
  const bonusPercent = Number(trade.bonus_percent ?? 0);
  const sellFeePercent = trade.type === "sell" && Number(trade.receivable_amount) > 0
    ? Number(trade.charge_amount ?? 0) / Number(trade.receivable_amount) * 100 : 0;

  const extraFeeOrBonusRow =
    trade.type === "buy" && bonusPercent > 0
      ? { label: "Buy Commission", value: `+${bonusPercent}%` }
      : trade.type === "sell" && sellFeePercent > 0
        ? { label: "Selling Fee", value: `${sellFeePercent}%` }
        : null;

  const totalAmount = trade.type === "buy"
    ? Math.max(0, Number(trade.receivable_amount || 0) + Number(trade.bonus_amount || 0) - Number(trade.charge_amount || 0))
    : Number(trade.receivable_amount || 0) + Number(trade.charge_amount || 0);

  const totalAmountCurrency = getTradeAssetLabel(trade.p2p_ad);

  return (
    <div className="p2pCard p-0">
      <div className="p2pCardRow px-3 bg-dark p2pRoleAmount rounded-top-3">
        <div className="p2pCardLabel">{view.youPayLabel}</div>
        <div className="p2pCardValue green">
          {view.youPayLine}
          <CopyBtn text={view.youPayCopyText} id="payable" />
        </div>
      </div>

      <div className="p2pCardRow px-3">
        <div className="p2pCardLabel">
          Reference message <i className="fa-regular fa-circle-question p2pInfo" />
        </div>
        <div className="p2pCardValue">
          {orderId}
          <CopyBtn text={orderId} id="ref" />
        </div>
      </div>

      {extraFeeOrBonusRow && (
        <div className="p2pCardRow px-3">
          <div className="p2pCardLabel">{extraFeeOrBonusRow.label}</div>
          <div className="p2pCardValue text-warning">
            {extraFeeOrBonusRow.value}
          </div>
        </div>
      )}

      <div className="p2pCardRow px-3">
        <div className="p2pCardLabel">Total Amount</div>
        <div className="p2pCardValue green">
          {totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })} {totalAmountCurrency}
        </div>
      </div>

      {fieldDefs.map((field) => {
        const val = fieldValues[field.key];
        if (!val) return null;
        return (
          <div key={field.key} className="p2pCardRow px-3">
            <div className="p2pCardLabel">{field.label}</div>
            <div className={`p2pCardValue ${field.mono ? "font-monospace" : ""}`}>
              {val}
              <CopyBtn text={val} id={field.key} />
            </div>
          </div>
        );
      })}

      {qrCode && (
        <div className="p2pCardRow px-3">
          <div className="p2pCardLabel">QR Code</div>
          <div className="p2pCardValue">
            <img
              src={qrCode}
              alt="Payment QR"
              style={{ width: 80, height: 80, objectFit: "contain" }}
            />
          </div>
        </div>
      )}

      {remarks && (
        <div className="p2pCardRow px-3">
          <div className="p2pCardLabel">Remarks</div>
          <div className="p2pRemark">{remarks}</div>
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function P2PTransferCard({
  pendingStatus = 0,
  pendingTimeLeft = 0,
  pendingExpireTime = null,
  onTradeExpired,
  onStatusChange,
  hideRejectAction = false,
  summaryDefaultOpen = true,
  panel = "user",
}: P2PTransferCardProps = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tradeId = searchParams.get("trade_id");

  const [trade, setTrade] = useState<TradeData | null>(null);
  const [uiStatus, setUiStatus] = useState<PaymentStatus>("payment");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<number | null>(null);
  const [timerExpired, setTimerExpired] = useState(false);
  const [showProofModal, setShowProofModal] = useState(false);
  const [showTimeExtension, setShowTimeExtension] = useState(false);
  const [extensionMinutes, setExtensionMinutes] = useState(5);
  const [extendingTime, setExtendingTime] = useState(false);
  const autoExtensionPromptedFor = useRef<string | null>(null);
  const releaseCountdown = useExpiryTimer(trade?.release_expires_at ?? trade?.payment_expires_at ?? null, trade?.status === 5);
  const activePhaseSeconds = trade?.status === 5 ? releaseCountdown.secondsLeft : secondsLeft;
  const activePhaseExpiry = trade?.status === 5 ? trade.release_expires_at ?? trade.payment_expires_at : trade?.payment_expires_at;
  const [isMerchant, setIsMerchant] = useState(false);
  const tradeRequest = useRef(0);

  useEffect(() => {
    const checkMerchant = async () => {
      try {
        const res = await getMerchantAccount();
        setIsMerchant(res?.data?.application?.status === "approved");
      } catch {
        setIsMerchant(false);
      }
    };

    void checkMerchant();
  }, []);

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const fetchTrade = useCallback(async (silent = false) => {
    if (!tradeId) return;
    const request = ++tradeRequest.current;
    try {
      if (!silent) setLoading(true);
      const res = await getTrade(Number(tradeId));
      if (request !== tradeRequest.current) return;
      const t: TradeData = res?.data;
      setTrade(t);
      setUiStatus(resolveUIStatus(t.status));
      onStatusChange?.(t.status);
      if (t.status === 2 && t.payment_expires_at) {
        const expiresAtMs = parseApiDateToMs(t.payment_expires_at);
        const sec = expiresAtMs
          ? Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000))
          : 0;
        setSecondsLeft(sec);
        setTimerExpired(sec <= 0);
      }
    } catch (e: any) {
      if (!silent && request === tradeRequest.current) toast.error(e?.response?.data?.message ?? "Failed to load trade.");
    } finally {
      if (request === tradeRequest.current) setLoading(false);
    }
  }, [tradeId, onStatusChange]);

  useEffect(() => {
    fetchTrade();
  }, [fetchTrade]);

  // ── Realtime ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!tradeId) return;
    const tradeIdNum = Number(tradeId);
    if (!Number.isFinite(tradeIdNum) || tradeIdNum < 1) return;

    const echo = getTradeEcho();
    if (!echo) return;

    const channelName = `p2p-order.${tradeIdNum}`;
    const channel = echo.private(channelName);
    const onOrderUpdate = () => { void fetchTrade(true); };

    channel.listen(".p2p-order-details.update", onOrderUpdate);

    return () => {
      channel.stopListening(".p2p-order-details.update", onOrderUpdate);
    };
  }, [tradeId, fetchTrade]);

  // Reconcile after a websocket reconnect, a missed event, or tab suspension.
  useEffect(() => {
    if (!tradeId || !trade || [3, 4, 8, 9].includes(trade.status)) return;
    const refresh = () => { if (!document.hidden) void fetchTrade(true); };
    const poll = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(poll);
      window.removeEventListener("focus", refresh);
    };
  }, [tradeId, trade?.status, fetchTrade]);

  // ── Poll while pending (status=1) ─────────────────────────────────────────
  useEffect(() => {
    if (!tradeId || !trade || trade.status !== 1) return;

    const poll = setInterval(async () => {
      try {
        const res = await getTrade(Number(tradeId));
        const t: TradeData = res?.data;

        if (t.status === 2) {
          setTrade(t);
          setUiStatus(resolveUIStatus(t.status));
          onStatusChange?.(t.status);
          if (t.payment_expires_at) {
            const expiresAtMs = parseApiDateToMs(t.payment_expires_at);
            const sec = expiresAtMs
              ? Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000))
              : 0;
            setSecondsLeft(sec);
            setTimerExpired(sec <= 0);
          }
          toast.success(
            "Your request has been approved! Please complete the payment."
          );
          clearInterval(poll);
        }

        if ([3, 4, 5, 6, 7, 8, 9].includes(t.status)) {
          setTrade(t);
          setUiStatus(resolveUIStatus(t.status));
          onStatusChange?.(t.status);
          clearInterval(poll);
        }
      } catch {
        // silent
      }
    }, 2000);

    return () => clearInterval(poll);
  }, [trade?.status, tradeId, onStatusChange]);

  // ── Countdown for status=2 payment window ─────────────────────────────────
  useEffect(() => {
    if (trade?.status !== 2 || secondsLeft <= 0) return;

    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(t);
          setTimerExpired(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);

    return () => clearInterval(t);
  }, [trade?.status, secondsLeft]);

  useEffect(() => {
    if (trade?.status === 2 && trade.payment_expires_at) {
      const expiresAtMs = parseApiDateToMs(trade.payment_expires_at);
      const sec = expiresAtMs
        ? Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000))
        : 0;
      setTimerExpired(sec <= 0);
    } else {
      setTimerExpired(false);
    }
  }, [trade?.status, trade?.payment_expires_at]);

  useEffect(() => {
    if (![2, 5].includes(trade?.status ?? 0) || !activePhaseExpiry || activePhaseSeconds <= 0 ||
        activePhaseSeconds > 5 * 60 || autoExtensionPromptedFor.current === activePhaseExpiry) return;
    autoExtensionPromptedFor.current = activePhaseExpiry;
    setShowTimeExtension(true);
  }, [trade?.status, activePhaseExpiry, activePhaseSeconds]);

  // ── Status Update ─────────────────────────────────────────────────────────
  const handleStatusUpdate = async (newStatus: number, notes?: string) => {
    if (!trade) return;

    if (newStatus === 10) {
      const orderId = trade.order_id || String(trade.id);
      router.push(`${panel === "merchant" ? "/dashboard/merchant/appeal-center/create" : "/dashboard/appeal-center/create"}?order_id=${encodeURIComponent(orderId)}&trade_id=${trade.id}`);
      return;
    }

    const v = getViewerOrderAmountDisplay(trade);

    const confirmMap: Record<
      number,
      {
        title: string;
        html: string;
        confirmText: string;
        icon: "warning" | "question" | "info";
      }
    > = {
      2: {
        title: "Approve Order?",
        html: `Approving will deduct <strong>${v.asset} ${v.cryptoStr}</strong> from your wallet.<br/>Are you sure you want to approve this trade?`,
        confirmText: "Yes, Approve!",
        icon: "question",
      },
      3: {
        title: "Reject / Cancel Order?",
        html: `Are you sure you want to <strong>cancel this order</strong>?<br/>This action cannot be undone.`,
        confirmText: "Yes, Cancel!",
        icon: "warning",
      },
      8: {
        title: "Cancel Order?",
        html: "This order will be cancelled and cannot be resumed.",
        confirmText: "Yes, Cancel Order",
        icon: "warning",
      },
      5: {
        title: "Confirm Payment Sent?",
        html: `Please confirm you have transferred <strong>${v.fiat} ${v.fiatStr}</strong> to the seller.<br/>Only click if you have <strong>already sent the payment</strong>.`,
        confirmText: "Yes, I Transferred!",
        icon: "info",
      },
      6: {
        title: "Release Crypto?",
        html: `Confirm you have received <strong>${v.fiat} ${v.fiatStr}</strong> from the buyer.<br/>This will release <strong>${v.cryptoStr} ${v.asset}</strong> to the buyer's wallet.`,
        confirmText: "Yes, Release!",
        icon: "question",
      },
      7: {
        title: "Submit Dispute?",
        html: `Are you sure you want to <strong>dispute this trade</strong>?<br/>An admin will review and resolve the issue.`,
        confirmText: "Yes, Dispute!",
        icon: "warning",
      },
      10: {
        title: "Submit Claim to Admin?",
        html: `Your payment time has expired.<br/>Do you want to <strong>submit a claim</strong> for admin review?`,
        confirmText: "Yes, Submit Claim!",
        icon: "warning",
      },
    };

    const confirm = confirmMap[newStatus];

    if (confirm) {
      const actionSide = getCompletionThemeSide(
        trade.p2p_ad?.type,
        trade.is_ad_owner,
        trade.is_client ? "sell" : "buy",
      );
      const actionAccent = actionSide === "sell" ? "#fb7185" : "#9cecfe";
      const result = await Swal.fire({
        title: confirm.title,
        html: confirm.html,
        icon: confirm.icon,
        iconColor: actionAccent,
        background: "#1d2229",
        color: "#eef4f8",
        showCloseButton: true,
        showCancelButton: true,
        confirmButtonText: confirm.confirmText,
        cancelButtonText: "No, Go Back!",
        confirmButtonColor: actionAccent,
        cancelButtonColor: "#353a42",
        customClass: {
          popup: "p2p-action-confirm",
          confirmButton: "p2p-action-confirm-yes",
          cancelButton: "p2p-action-confirm-no",
          closeButton: "p2p-action-confirm-close",
        },
      });

      if (!result.isConfirmed) return;
    }

    setSubmitting(newStatus);
    try {
      const response = await updateTradeStatus(trade.id, newStatus, notes);
      const updated = response?.data ?? { ...trade, status: newStatus };
      setTrade(updated as TradeData);
      setUiStatus(resolveUIStatus(newStatus));
      onStatusChange?.(newStatus);

      const msgs: Record<number, string> = {
        2: "Trade approved! Buyer can now send payment.",
        3: "Order rejected.",
        8: "Order cancelled.",
        5:
          trade.type === "buy"
            ? "Seller notified. Waiting for crypto release."
            : "Buyer notified. Waiting for you to confirm receipt.",
        6:
          trade.type === "buy"
            ? "Crypto released successfully. Trade complete!"
            : "Trade completed successfully.",
        7: "Dispatch disputed. Admin will review.",
        10: "Claim submitted. Admin will review shortly.",
      };
      toast.success(msgs[newStatus] ?? "Status updated.");
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to update status.");
    } finally {
      setSubmitting(null);
    }
  };

  const handleCancellationRequest = async () => {
    if (!trade || submitting !== null) return;
    const result = await Swal.fire({ title: "Request Cancellation?", text: "The buyer must accept before this order is cancelled.", icon: "question", showCancelButton: true, confirmButtonText: "Send Request", background: "#1d2229", color: "#eef4f8" });
    if (!result.isConfirmed) return;
    setSubmitting(11);
    try {
      const response = await requestTradeCancellation(trade.id);
      setTrade(response.data);
      toast.success("Cancellation request sent to the buyer.");
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "Could not request cancellation.");
    } finally { setSubmitting(null); }
  };

  const handleDeclineCancellation = async () => {
    if (!trade || submitting !== null) return;
    setSubmitting(13);
    try {
      const response = await declineTradeCancellation(trade.id);
      setTrade(response.data);
      toast.success("Cancellation request declined. The order remains active.");
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "Could not decline cancellation.");
    } finally { setSubmitting(null); }
  };

  const handleAcceptCancellation = async () => {
    if (!trade || submitting !== null) return;
    setSubmitting(12);
    try {
      const response = await acceptTradeCancellation(trade.id);
      setTrade(response.data);
      setUiStatus(resolveUIStatus(response.data.status));
      onStatusChange?.(response.data.status);
      toast.success("Order cancelled.");
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "Could not accept cancellation.");
    } finally { setSubmitting(null); }
  };

  const handleExtendPaymentTime = async () => {
    if (!trade || ![5, 10, 15, 20, 30, 40].includes(extensionMinutes)) return;
    setExtendingTime(true);
    try {
      await extendTradePaymentTime(trade.id, extensionMinutes);
      setShowTimeExtension(false);
      await fetchTrade();
      toast.success(`Order time extended by ${extensionMinutes} minutes.`);
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "Could not extend the order time.");
    } finally {
      setExtendingTime(false);
    }
  };

  const bonusPercent = Number(trade?.bonus_percent ?? 0);
  const sellFeePercent = trade?.type === "sell" && Number(trade.receivable_amount) > 0
    ? Number(trade.charge_amount ?? 0) / Number(trade.receivable_amount) * 100 : 0;

  // ── Guards ────────────────────────────────────────────────────────────────
  if (!tradeId)
    return <p className="text-center py-5 text-muted">No trade ID found in URL.</p>;

  if (loading)
    return (
      <div className="p2pOrderHeader placeholder-glow">
        <span className="placeholder col-8 mb-2 d-block rounded" />
        <span className="placeholder col-5 mb-2 d-block rounded" />
        <span className="placeholder col-6 d-block rounded" />
      </div>
    );

  if (!trade)
    return <p className="text-center py-5 text-danger">Trade not found.</p>;

  // ── Derived ───────────────────────────────────────────────────────────────
  const orderId = trade.order_id;
  const vd = getViewerOrderAmountDisplay(trade);
  const fiat = vd.fiat;
  const asset = vd.asset;
  const methodName = trade.p2p_ad?.payment_method?.sell_method?.name ?? "N/A";
  const orderDetailRows = [...vd.detailRows];
  if (trade.type === "buy" && bonusPercent > 0) {
    orderDetailRows.push({ label: "Buy Commission", value: `+${bonusPercent}%`, copyText: `${bonusPercent}%` });
  }
  if (trade.type === "sell" && sellFeePercent > 0) {
    orderDetailRows.push({ label: "Selling Fee", value: `${sellFeePercent}%`, copyText: `${sellFeePercent}%` });
  }
  const mm = Math.floor(secondsLeft / 60);
  const ss = secondsLeft % 60;

  const statusList = trade.status_list ?? [];
  const canApprove = statusList.includes(2);
  const canReject = statusList.includes(3) && !hideRejectAction;
  const canDispatch = statusList.includes(5);
  const canRelease = statusList.includes(6);
  const canDispute = statusList.includes(7);
  const canClaim = statusList.includes(10);
  const isBuyFlow = trade.type === "buy";
  const extensionThemeSide = getCompletionThemeSide(
    trade.p2p_ad?.type,
    trade.is_ad_owner,
    trade.is_client ? "sell" : "buy",
  );
  const notifyTransferredLabel = isBuyFlow && !isMerchant ? "Submit Proof" : isBuyFlow ? "I Have Paid" : "Payment Proof";

  // Pending countdown (status === 1) — derived values
  const isPending = trade.status === 1;
  const pendingMm = Math.floor(pendingTimeLeft / 60);
  const pendingSs = pendingTimeLeft % 60;
  const backToP2PHref = isMerchant ? "/dashboard/merchant/orders/" : "/dashboard/wallet/?tab=tab3";

  // "From" is always the seller side, "To" is always the buyer side —
  // matches the "USDT Order details" card in the merchant screenshots.
  const fromName = trade.is_client_seller ? trade.client?.name ?? "—" : trade.customer?.name ?? "—";
  const toName    = trade.is_client_seller ? trade.customer?.name ?? "—" : trade.client?.name ?? "—";
  const fee       = Number(trade.charge_amount ?? 0);
  const bonus     = Number(trade.bonus_amount ?? 0);
  const isAdOwner = trade.is_ad_owner === true;
  const isMerchantAdOwner = isAdOwner && trade.p2p_ad?.ad_create_type === "merchant";
  const merchantChargeProps = isMerchantAdOwner ? {
    platformChargeAmount: null,
    platformChargePercent: null,
    sellChargeAmount: null,
    sellChargePercent: null,
  } : {
    platformChargeAmount: trade.user_platform_charge_amount,
    platformChargePercent: trade.user_platform_charge_percent,
    sellChargeAmount: trade.user_sell_charge_amount,
    sellChargePercent: trade.user_sell_charge_percent,
  };
  const merchantTierProps = isMerchantAdOwner ? {
    merchantTier: trade.merchant_tier ?? null,
    merchantRateGapUsd: Number(trade.merchant_rate_gap_usd ?? 0),
  } : {};
  const overviewFee = isMerchantAdOwner ? Number(trade.merchant_tier?.charge_usd ?? 0) : fee;
  const overviewBonus = isMerchantAdOwner ? Number(trade.merchant_tier?.bonus_usd ?? 0) : bonus;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      {/* ── Header ──────────────────────────────────────────────────────── */}
      {!isPending && ![3, 4, 8].includes(trade.status) && <div className="p2pOrderHeader p2pOrderHeader--detail">
        <StatusBanner status={trade.status} canApprove={canApprove} />

        {/* Pending countdown banner (status === 1) */}
        {isPending && pendingExpireTime && (
          <div className="alert bg-warning alert-warning d-flex justify-content-between align-items-center mt-4 mb-2 py-2">
            <span className="d-flex align-items-center gap-2">
              <i className="fa-regular fa-clock" />
              {canApprove ? "Review this request — time left" : "Waiting for approval — expires in"}
            </span>
            <strong className="font-monospace fs-20">
              {pad(pendingMm)}:{pad(pendingSs)}
            </strong>
          </div>
        )}

        {uiStatus === "completed" ? (
          <div className="d-flex justify-content-between align-items-center">
            <h2 className="p2pTitle text-white">Order Completed</h2>
            <span className="p2pCompletionIconFrame w-15 h-15 border rounded-pill d-flex justify-content-center align-items-center mt-3">
              <span className="p2pCompletionIcon p-3 m-2 rounded-pill d-flex justify-content-center align-items-center">
                <i className="fa-solid fa-check" />
              </span>
            </span>
            {trade.status != 1 && (
              <Link href="/dashboard/chat/" className="chat-notification d-md-none">
                <i className="fa-solid fa-message" />
                <span className="chat-badge">0</span>
              </Link>
            )}
          </div>
        ) : uiStatus === "rejected" ? (
          <div className="d-flex justify-content-between align-items-center">
            <h2 className="p2pTitle text-danger">
              {trade.current_status?.status_text ?? "Order Cancelled"}
            </h2>
          </div>
        ) : (
          <div className="d-flex justify-content-between align-items-center">
            <h2 className="p2pTitle p2pCountdownTitle">
              {/* Payment countdown for status=2 */}
              {uiStatus === "payment" && trade.status === 2 && (
                <>
                  <span>{isBuyFlow ? "Pay the Seller within" : "Pay the Buyer within"}</span>
                  <span className="p2pTimer" role="timer" aria-label="Time left to pay">
                    <i className="fa-regular fa-clock" aria-hidden="true" /> {pad(mm)}:{pad(ss)}
                  </span>
                </>
              )}

              {uiStatus === "pending" && (
                <>
                  {isBuyFlow ? (
                    <>
                      <span>Pending the Seller to Release <i className="fa-regular fa-circle-question text-xs" /></span>
                      <span className="p2pTimer" role="timer" aria-label="Time left to release"><i className="fa-regular fa-clock" aria-hidden="true" /> {pad(releaseCountdown.mm)}:{pad(releaseCountdown.ss)}</span>
                    </>
                  ) : (
                    <>
                      <span>Pending the Buyer to Confirm <i className="fa-regular fa-circle-question text-xs" /></span>
                      <span className="p2pTimer" role="timer" aria-label="Time left to confirm"><i className="fa-regular fa-clock" aria-hidden="true" /> {pad(releaseCountdown.mm)}:{pad(releaseCountdown.ss)}</span>
                    </>
                  )}
                </>
              )}
            </h2>
            {trade.status != 1 && (
              <Link href="/dashboard/chat/" className="chat-notification d-md-none">
                <i className="fa-solid fa-message" />
                <span className="chat-badge">0</span>
              </Link>
            )}
          </div>
        )}

      </div>}

      {uiStatus !== "rejected" && <div className="p2pMerchantSteps"><TradeProgressSteps tone={uiStatus === "completed" ? getCompletionThemeSide(trade.p2p_ad?.type, trade.is_ad_owner, trade.is_client ? "sell" : "buy") : "buy"} currentStep={uiStatus === "completed" ? 3 : 2} p2pTheme /></div>}

      {isPending && <PendingTradeReview
        orderId={orderId}
        isSeller={trade.is_client}
        counterpartyName={trade.is_client ? trade.customer?.name ?? "Buyer" : trade.client?.name ?? "Seller"}
        sellerName={trade.client?.name ?? "Seller"}
        buyerName={trade.customer?.name ?? "Buyer"}
        fiatAmount={Number(trade.payable_amount)}
        assetAmount={Number(trade.receivable_amount)}
        price={Number(trade.user_price)}
        fiat={fiat}
        asset={asset}
        paymentMethod={methodName}
        chargePercent={Number(trade.charge_percent ?? 0)}
        {...merchantChargeProps}
        {...merchantTierProps}
        fee={overviewFee}
        bonus={overviewBonus} bonusPercent={trade.bonus_percent ?? null}
        secondsLeft={pendingTimeLeft}
        summaryDefaultOpen={summaryDefaultOpen}
        onCancel={panel === "merchant" ? undefined : () => void handleStatusUpdate(8)}
        cancelling={submitting !== null}
        actions={(canApprove || canReject) ? <>
          {canApprove && <button type="button" data-decision="approve" onClick={() => handleStatusUpdate(2)} disabled={submitting !== null}>
            {submitting === 2 ? "Approving…" : "Approve Order"}
          </button>}
          {canReject && <button type="button" data-decision="reject" onClick={() => handleStatusUpdate(3)} disabled={submitting !== null}>
            {submitting === 3 ? "Rejecting…" : "Reject Trade"}
          </button>}
        </> : undefined}
      />}

      {/* ══════════════════════════════════════════════════════════════════
          PAYMENT PHASE  (trade.status = 1 or 2)
      ══════════════════════════════════════════════════════════════════ */}
      {uiStatus === "payment" && !isPending && (
        <div className="p2pStepWrap">
          {trade.status === 2 && trade.p2p_ad?.ad_create_type === "merchant" && trade.cancel_requested_at && Number(trade.buyer_id) === Number(getUserInfo()?.id) && <CancellationRequestCard side="buy" orderId={orderId} fiatAmount={Number(trade.payable_amount)} fiat={fiat} busy={submitting !== null} onDecline={() => void handleDeclineCancellation()} onAccept={() => void handleAcceptCancellation()} summary={<TradeOverview side="buy" orderId={orderId} fiatAmount={Number(trade.payable_amount)} assetAmount={Number(trade.receivable_amount)} price={Number(trade.user_price)} fiat={fiat} paymentMethod={methodName} fee={overviewFee} chargePercent={Number(trade.charge_percent ?? 0)} {...merchantChargeProps} {...merchantTierProps} bonus={overviewBonus} bonusPercent={trade.bonus_percent ?? null} defaultOpen={false} summaryOnly />} />}
          <TradeOverview side="buy" orderId={orderId} fiatAmount={Number(trade.payable_amount)} assetAmount={Number(trade.receivable_amount)} price={Number(trade.user_price)} fiat={fiat} paymentMethod={methodName} fee={overviewFee} chargePercent={Number(trade.charge_percent ?? 0)} {...merchantChargeProps} {...merchantTierProps} bonus={overviewBonus} bonusPercent={trade.bonus_percent ?? null} secondsLeft={secondsLeft} defaultOpen={summaryDefaultOpen} paymentFields={Object.fromEntries((trade.p2p_ad?.payment_method?.sell_method?.fields ?? []).map(field => [field.label, trade.p2p_ad?.payment_method?.field_values?.[field.key] ?? ""]))} />
          <div className="p2pStepRow">
            <div className="p2pStepNo d-flex justify-content-center align-items-center bg-warning">
              1
            </div>
          </div>

          <div className="p2pStepRow">
            <div className="p2pStepNo d-flex justify-content-center align-items-center bg-warning">
              2
            </div>

            <div className="p2pStep2">
              <div className="p2pStep2Body">
                <div className="p2pActions">
                  {trade.status === 2 && trade.p2p_ad?.ad_create_type === "merchant" && Number(trade.seller_id) === Number(getUserInfo()?.id) && <button className="p2pGhostBtn" type="button" onClick={() => void handleCancellationRequest()} disabled={submitting !== null || !!trade.cancel_requested_at}>{trade.cancel_requested_at ? "Cancel Request Sent" : "Request Cancellation"}</button>}
                  {trade.status === 2 && trade.p2p_ad?.ad_create_type === "merchant" && Number(trade.buyer_id) === Number(getUserInfo()?.id) && <button className="p2pGhostBtn" type="button" onClick={() => void handleStatusUpdate(8)} disabled={submitting !== null}>Cancel Order</button>}
                  {trade.status === 2 && trade.p2p_ad?.ad_create_type !== "merchant" && panel !== "merchant" && <button className="p2pGhostBtn" type="button" onClick={() => void handleStatusUpdate(8)} disabled={submitting !== null}>Cancel Order</button>}
                  {[2, 5].includes(trade.status) && activePhaseSeconds > 0 && activePhaseSeconds <= 5 * 60 && (
                    <button className={`${paymentTimeStyles.openExtension} ${paymentTimeStyles[extensionThemeSide === "buy" ? "p2pBuy" : "p2pSell"]}`} type="button" onClick={() => setShowTimeExtension(true)} disabled={extendingTime || submitting !== null}>
                      <i className="fa-regular fa-clock" aria-hidden="true" /> Need more time
                    </button>
                  )}
                  {canDispatch && (
                    <button
                      className="p2pPrimaryBtn"
                      type="button"
                      onClick={() => {
                        if (!isBuyFlow && !isMerchant) {
                          void handleStatusUpdate(5);
                          return;
                        }
                        setShowProofModal(true);
                      }}
                      disabled={submitting !== null}
                    >
                      {submitting === 5 ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" />
                          Notifying…
                        </>
                      ) : (
                        notifyTransferredLabel
                      )}
                    </button>
                  )}
                  {timerExpired && canClaim && (
                    <button
                      className="p2pPrimaryBtn bg-danger"
                      type="button"
                      onClick={() => handleStatusUpdate(10)}
                      disabled={submitting !== null}
                    >
                      {submitting === 10 ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" />
                          Submitting Claim…
                        </>
                      ) : (
                        "Appeal"
                      )}
                    </button>
                  )}
                </div>

                {(canApprove || canReject) && (
                  <>
                    <div className="p2pStepTitle">Review Trade Request</div>
                    <div className="p2pMuted p2pSmall">
                      {trade.client?.name ?? "A seller"} wants to sell {vd.cryptoStr} {asset} to you.
                      Review the order details above, then approve the request.
                    </div>
                    <div className="p2pActions">
                      {canApprove && (
                        <button
                          className="p2pPrimaryBtn"
                          type="button"
                          onClick={() => handleStatusUpdate(2)}
                          disabled={submitting !== null}
                        >
                          {submitting === 2 ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-2" />
                              Approving…
                            </>
                          ) : (
                            "Approve Order"
                          )}
                        </button>
                      )}
                      {canReject && (
                        <button
                          className="p2pLinkBtn"
                          type="button"
                          onClick={() => handleStatusUpdate(3)}
                          disabled={submitting !== null}
                        >
                          Reject Trade
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          PENDING PHASE  (trade.status = 5)
      ══════════════════════════════════════════════════════════════════ */}
      {uiStatus === "pending" && (
        <>
        <TradeOverview side="buy" orderId={orderId} fiatAmount={Number(trade.payable_amount)} assetAmount={Number(trade.receivable_amount)} price={Number(trade.user_price)} fiat={fiat} paymentMethod={methodName} fee={overviewFee} chargePercent={Number(trade.charge_percent ?? 0)} {...merchantChargeProps} {...merchantTierProps} bonus={overviewBonus} bonusPercent={trade.bonus_percent ?? null} secondsLeft={releaseCountdown.secondsLeft} defaultOpen={summaryDefaultOpen} />
        <P2PPendingAmmountCard
          trade={trade}
          canRelease={canRelease}
          canDispute={canDispute}
          canClaim={canClaim}
          submitting={submitting}
          onStatusUpdate={handleStatusUpdate}
        />
        {activePhaseSeconds > 0 && activePhaseSeconds <= 5 * 60 && (
          <div className="d-flex justify-content-end mt-2">
            <button className={`${paymentTimeStyles.openExtension} ${paymentTimeStyles[extensionThemeSide === "buy" ? "p2pBuy" : "p2pSell"]}`} type="button" onClick={() => setShowTimeExtension(true)} disabled={extendingTime || submitting !== null}>
              <i className="fa-regular fa-clock" aria-hidden="true" /> Need more time
            </button>
          </div>
        )}
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          COMPLETED  (status 6 or 9)
      ══════════════════════════════════════════════════════════════════ */}
      {uiStatus === "completed" && <><TradeOverview side={getCompletionThemeSide(trade.p2p_ad?.type, trade.is_ad_owner, trade.is_client ? "sell" : "buy")} orderId={orderId} fiatAmount={Number(trade.payable_amount)} assetAmount={Number(trade.receivable_amount)} price={Number(trade.user_price)} fiat={fiat} paymentMethod={methodName} fee={overviewFee} chargePercent={Number(trade.charge_percent ?? 0)} {...merchantChargeProps} {...merchantTierProps} bonus={overviewBonus} bonusPercent={trade.bonus_percent ?? null} defaultOpen={summaryDefaultOpen} /><OrderCompleted trade={trade} from={panel} /></>}

      {/* ══════════════════════════════════════════════════════════════════
          REJECTED / CANCELLED  (status 3, 4, 7, 8, 10)
      ══════════════════════════════════════════════════════════════════ */}
      {[3, 4, 8].includes(trade.status) && <CancelledTradeDetails side="buy" orderId={orderId} fiatAmount={Number(trade.payable_amount)} assetAmount={Number(trade.receivable_amount)} price={Number(trade.user_price)} fiat={fiat} paymentMethod={methodName} fee={overviewFee} chargePercent={Number(trade.charge_percent ?? 0)} {...merchantChargeProps} {...merchantTierProps} bonus={overviewBonus} bonusPercent={trade.bonus_percent ?? null} reason={trade.current_status?.note ?? trade.notes} status={trade.status} backHref={backToP2PHref} paymentFields={Object.fromEntries((trade.p2p_ad?.payment_method?.sell_method?.fields ?? []).map(field => [field.label, trade.p2p_ad?.payment_method?.field_values?.[field.key] ?? ""]))} />}

      {uiStatus === "rejected" && ![3, 4, 8].includes(trade.status) && (
        <div className="p2pStepWrap">
          <div className="p2pCard p-3 text-center">
            <i className="fa-solid fa-circle-xmark text-danger fs-1 mb-3 d-block" />
            <div className="p2pStepTitle text-danger mb-1">
              {trade.current_status?.status_text ?? "Order Cancelled"}
            </div>
            <p className="p2pMuted p2pSmall">{trade.current_status?.note}</p>
            <Link
              href={backToP2PHref}
              className="p2pPrimaryBtn d-inline-block mt-3"
            >
              Back to P2P Market
            </Link>
          </div>
        </div>
      )}

      <PaymentProofModal
        isOpen={showProofModal}
        trade={trade}
        onClose={() => setShowProofModal(false)}
        onSuccess={() => {
          setShowProofModal(false);
          void fetchTrade();
        }}
      />
      {showTimeExtension && (
        <div className={`${paymentTimeStyles.modalOverlay} ${paymentTimeStyles[extensionThemeSide === "buy" ? "p2pBuy" : "p2pSell"]}`} onClick={() => !extendingTime && setShowTimeExtension(false)}>
          <section className={paymentTimeStyles.modal} role="dialog" aria-modal="true" aria-labelledby="p2p-time-extension-title" onClick={event => event.stopPropagation()}>
            <button className={paymentTimeStyles.modalClose} type="button" aria-label="Close" onClick={() => setShowTimeExtension(false)} disabled={extendingTime}>
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
            <span className={paymentTimeStyles.modalIcon}><i className="fa-regular fa-clock" aria-hidden="true" /></span>
            <h2 id="p2p-time-extension-title">Need more time?</h2>
            <p>The current order timer has 5 minutes or less remaining. Choose an extension to update the saved deadline.</p>
            <div className={paymentTimeStyles.modalChoices} role="group" aria-label="Additional order time">
              {[5, 10, 15, 20, 30, 40].map(minutes => (
                <button key={minutes} type="button" className={`${paymentTimeStyles.duration} ${extensionMinutes === minutes ? paymentTimeStyles.durationSelected : ""}`} onClick={() => setExtensionMinutes(minutes)} disabled={extendingTime} aria-pressed={extensionMinutes === minutes}>
                  <b>{minutes}</b><small>minutes</small>
                </button>
              ))}
            </div>
            <div className={paymentTimeStyles.modalActions}>
              <button className={paymentTimeStyles.cancel} type="button" onClick={() => setShowTimeExtension(false)} disabled={extendingTime}>Continue Order</button>
              <button className={paymentTimeStyles.submit} type="button" onClick={() => void handleExtendPaymentTime()} disabled={extendingTime}>
                {extendingTime ? <><span className="spinner-border spinner-border-sm" aria-hidden="true" /> Extending…</> : <>Extend Order Time <i className="fa-solid fa-arrow-right" aria-hidden="true" /></>}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
