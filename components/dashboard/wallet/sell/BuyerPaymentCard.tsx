"use client";

import { getTradeAssetLabel } from "@/components/dashboard/p2p/p2pOrderDisplay";
import { getMerchantAccount } from "@/app/api/merchant";
import { acceptTradeCancellation, declineTradeCancellation, getTrade, requestTradeCancellation, updateTradeStatus } from "@/app/api/trade";
import { useExpiryTimer } from "@/hooks/useExpiryTimer";
import { getTradeEcho } from "@/utils/tradeEcho";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import PaymentCompleted from "./PaymentCompleted";
import { PaymentReceivedModel } from "./PaymentReceivedModel";
import TradeOverview from "../../p2p/TradeOverview";
import CancellationRequestCard from "../../p2p/CancellationRequestCard";
import { getUserInfo } from "@/utils/auth";
import { merchantSellAmounts, userSellAmounts } from "@/utils/merchantSellAmounts";
import CancelledTradeDetails from "../../p2p/CancelledTradeDetails";
import PendingTradeReview from "../../p2p/PendingTradeReview";
import TradeProgressSteps from "@/app/dashboard/local-buy-sell/my-orders/TradeProgressSteps";

// ─── Types ────────────────────────────────────────────────────────────────────

interface TradeData {
  id: number;
  order_id: string;
  type: string;
  status: number;
  is_client: boolean;
  is_ad_owner?: boolean;
  status_list: number[];
  payable_amount: number;
  receivable_amount: number;
  user_price: number;
  created_at: string;
  bonus_amount: number | null;
  bonus_percent?: number;
  merchant_rate_gap_usd?: number | null;
  merchant_tier?: { id: string; name: string; bonus_percent: number; charge_percent: number; bonus_usd: number; charge_usd: number } | null;
  notes: string | null;
  is_client_seller: boolean;
  pending_time_limit?: string | null;
  payment_expires_at: string | null; // ← new field
  release_expires_at?: string | null;
  cancel_requested_at?: string | null;
  cancel_requested_by?: number | null;
  seller_id?: number;
  buyer_id?: number;
  charge_amount?: number; // ← fee shown in Order details (release quantity / fee breakdown)
  charge_percent?: number;
  user_platform_charge_amount?: number | null;
  user_platform_charge_percent?: number | null;
  user_sell_charge_amount?: number | null;
  user_sell_charge_percent?: number | null;
  client: { id: number; name: string; avatar?: string };
  customer: { id: number; name: string; avatar?: string };
  customer_id: number;
  client_id: number;
  p2p_ad?: {
    ad_create_type?: "local" | "merchant";
    type?: "buy" | "sell";
    asset: string;
    with_fiat: string;
    order_limit_min: number;
    order_limit_max: number;
    payment_time_limit: number;
    payment_method?: {
      field_values?: { walletNumber?: string; bankName?: string };
      bankName?: string;
      sell_method?: { name: string };
    };
  };
  current_status?: {
    status: number;
    status_text: string;
    method?: string;
    with_fiat?: string;
    note?: string;
    user?: { id: number; name: string; avatar?: string };
  };
  user_payment_method?: {
    field_values: { walletNumber?: string; bankName?: string };
    sell_method?: { name: string };
  };
  trade_review?: any;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function copyText(text: string) {
  navigator.clipboard.writeText(text);
}

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handle = () => {
    copyText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button className="p2pCopyBtn" type="button" aria-label="copy" onClick={handle}>
      {copied
        ? <i className="fa-solid fa-check text-success" />
        : <i className="fa-regular fa-copy" />
      }
    </button>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function BuyerPaymentCard({ onStatusChange, panel = "user" }: { onStatusChange?: (status: number) => void; panel?: "user" | "merchant" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tradeId      = searchParams.get("trade_id");
  const tradeIdNum   = tradeId ? Number(tradeId) : NaN;

  const [trade,           setTrade]           = useState<TradeData | null>(null);
  const [loading,         setLoading]         = useState(true);
  const [submitting,      setSubmitting]      = useState(false);
  const [paymentReceived, setPaymentReceived] = useState(false);
  const [confirmPayment,  setConfirmPayment]  = useState(false);
  const [isMerchant,      setIsMerchant]      = useState(false);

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

  // ─── Fetch trade ────────────────────────────────────────────────────────────

  const fetchTrade = useCallback(async () => {
    if (!Number.isFinite(tradeIdNum) || tradeIdNum < 1) return;
    try {
      setLoading(true);
      const res = await getTrade(tradeIdNum);

      const t: TradeData = res?.data;
      setTrade(t);
      onStatusChange?.(t.status);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to load trade.");
    } finally {
      setLoading(false);
    }
  }, [tradeIdNum, onStatusChange]);

  useEffect(() => {
    if (!Number.isFinite(tradeIdNum) || tradeIdNum < 1) return;
    setTrade(null);
    setConfirmPayment(false);
    setPaymentReceived(false);
    setLoading(true);
    const timer = window.setTimeout(() => { void fetchTrade(); }, 2000);
    return () => window.clearTimeout(timer);
  }, [tradeIdNum, fetchTrade]);

  useEffect(() => {
    if (!Number.isFinite(tradeIdNum) || tradeIdNum < 1) return;

    const echo = getTradeEcho();
    if (!echo) return;

    const channelName = `p2p-order.${tradeIdNum}`;
    const channel = echo.private(channelName);
    const onStatusUpdate = (payload: { data?: { refresh?: boolean } }) => {
      if (payload?.data?.refresh) {
        void fetchTrade();
      }
    };

    channel.listen(".p2p-order-details.update", onStatusUpdate);

    return () => {
      channel.stopListening(".p2p-order-details.update", onStatusUpdate);
    };
  }, [tradeIdNum, fetchTrade]);

  useEffect(() => {
    if (!trade || trade.status !== 2) return;
    const timer = window.setInterval(() => {
      void getTrade(trade.id).then((response) => {
        if (response?.data) setTrade(response.data);
      }).catch(() => {});
    }, 15000);
    return () => window.clearInterval(timer);
  }, [trade?.id, trade?.status]);

  // 6 = payment received (release path); 9 = completed. 10 = appealed/claimed — not "Payment Completed".
  useEffect(() => {
    if (!trade) return;
    setConfirmPayment(trade.status === 6 || trade.status === 9);
  }, [trade?.status]);

  const sl = trade?.status_list ?? [];
  const releasePhaseActive =
    !!trade && trade.status === 5 && (sl.includes(6) || sl.includes(7) || sl.includes(10));

  // Status 2: payment window. Status 5: release / appeal window (expires_at refreshed on PAYMENT_SENT).
  const paymentTimer = useExpiryTimer(
    trade?.payment_expires_at ?? null,
    !!trade && trade.status === 2 && !confirmPayment
  );
  const releaseAppealTimer = useExpiryTimer(
    trade?.release_expires_at ?? trade?.payment_expires_at ?? null,
    releasePhaseActive
  );
  const pendingApprovalTimer = useExpiryTimer(
    trade?.pending_time_limit ?? null,
    !!trade && trade.status === 1
  );

  const mm = trade?.status === 5 ? releaseAppealTimer.mm : paymentTimer.mm;
  const ss = trade?.status === 5 ? releaseAppealTimer.ss : paymentTimer.ss;
  const appealCountdownBlocking =
    !!(trade?.release_expires_at ?? trade?.payment_expires_at) && releasePhaseActive && !releaseAppealTimer.expired;
  const pendingApprovalMm = pendingApprovalTimer.mm;
  const pendingApprovalSs = pendingApprovalTimer.ss;

  // ─── Status update ───────────────────────────────────────────────────────────

  const doUpdate = async (newStatus: number, notes?: string) => {
    if (!trade) return false;
    setSubmitting(true);
    try {
      const res = await updateTradeStatus(trade.id, newStatus, notes);
      // Use fresh trade from response so payment_expires_at is up to date
      const updated: TradeData = res?.data ?? { ...trade, status: newStatus };
      setTrade(updated);
      onStatusChange?.(updated.status);
      toast.success("Status updated.");
      return true;
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to update status.");
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handlePaymentReceived    = () => setPaymentReceived(true);
  const handleConfirmPayment     = async () => {
    const ok = await doUpdate(6, "Seller confirms payment received, releasing crypto");
    if (ok) { setPaymentReceived(false); setConfirmPayment(true); }
  };

  const handleAppeal = async () => {
    if (panel === "user" && trade) {
      const orderId = trade.order_id || String(trade.id);
      router.push(`/dashboard/appeal-center/create?order_id=${encodeURIComponent(orderId)}&trade_id=${trade.id}`);
      return;
    }
    await doUpdate(7, "Dispute raised by seller");
  };

  const handleClaimToAdmin = async () => {
    if (!trade) return;
    const orderId = trade.order_id || String(trade.id);
    router.push(`${panel === "merchant" ? "/dashboard/merchant/appeal-center/create" : "/dashboard/appeal-center/create"}?order_id=${encodeURIComponent(orderId)}&trade_id=${trade.id}`);
  };

  const handleApproveTrade = async () => {
    await doUpdate(2);
  };

  const handleCancelTrade = async () => {
    const result = await Swal.fire({
      title: "Cancel Order?",
      text: "This order cannot be resumed after cancellation.",
      icon: "warning",
      showCloseButton: true,
      showCancelButton: true,
      confirmButtonText: "Yes, Cancel Order",
      cancelButtonText: "No, Go Back!",
      iconColor: "#fb7185",
      background: "#1d2229",
      color: "#eef4f8",
      confirmButtonColor: "#fb7185",
      cancelButtonColor: "#353a42",
      customClass: {
        popup: "p2p-action-confirm",
        confirmButton: "p2p-action-confirm-yes",
        cancelButton: "p2p-action-confirm-no",
        closeButton: "p2p-action-confirm-close",
      },
    });
    if (result.isConfirmed) await doUpdate(8);
  };

  const handleCancellationRequest = async () => {
    if (!trade || submitting) return;
    const result = await Swal.fire({ title: "Request Cancellation?", text: "The buyer must accept before this order is cancelled.", icon: "question", showCancelButton: true, confirmButtonText: "Send Request", background: "#1d2229", color: "#eef4f8" });
    if (!result.isConfirmed) return;
    setSubmitting(true);
    try {
      const response = await requestTradeCancellation(trade.id);
      setTrade(response.data);
      toast.success("Cancellation request sent to the buyer.");
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "Could not request cancellation.");
    } finally { setSubmitting(false); }
  };

  const handleDeclineCancellation = async () => {
    if (!trade || submitting) return;
    setSubmitting(true);
    try {
      const response = await declineTradeCancellation(trade.id);
      setTrade(response.data);
      toast.success("Cancellation request declined. The order remains active.");
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "Could not decline cancellation.");
    } finally { setSubmitting(false); }
  };

  const handleAcceptCancellation = async () => {
    if (!trade || submitting) return;
    setSubmitting(true);
    try {
      const response = await acceptTradeCancellation(trade.id);
      setTrade(response.data);
      onStatusChange?.(response.data.status);
      toast.success("Order cancelled.");
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "Could not accept cancellation.");
    } finally { setSubmitting(false); }
  };

  // ─── Guards ──────────────────────────────────────────────────────────────────

  if (!tradeId) return <p className="text-center py-5 text-muted">No trade ID in URL.</p>;

  if (loading) {
    return (
      <div className="p2pOrderHeader placeholder-glow">
        <span className="placeholder col-8 mb-2 d-block rounded" />
        <span className="placeholder col-5 mb-2 d-block rounded" />
        <span className="placeholder col-6 d-block rounded" />
      </div>
    );
  }

  if (!trade) return <p className="text-center py-5 text-danger">Trade not found.</p>;

  // ─── Derived values ──────────────────────────────────────────────────────────

  const byerPaymentMethod = trade.user_payment_method?.sell_method?.name;
  const byerWalletNumber  = trade.user_payment_method?.field_values?.walletNumber
                         ?? trade.user_payment_method?.field_values?.bankName
                         ?? trade.p2p_ad?.payment_method?.field_values?.walletNumber ?? '--';
  const methodName        = trade.current_status?.method
                         ?? trade.p2p_ad?.payment_method?.sell_method?.name
                         ?? 'N/A';
  const orderId           = trade.order_id;
  const fiatAmountStr = Number(trade.payable_amount).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const cryptoAmountStr = Number(trade.receivable_amount).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  });
  const price             = Number(trade.user_price).toFixed(2);
  const withFiat          = trade.current_status?.with_fiat ?? trade.p2p_ad?.with_fiat ?? '';
  const buyerName         = trade.customer?.name ?? 'Buyer';
  const sellerName        = trade.client?.name ?? 'Seller';
  const isBuyerDispatched = trade.status === 5;
  const statusList = trade.status_list ?? [];
  const canRelease = statusList.includes(6);
  const canDispute = statusList.includes(7);
  const canClaim = statusList.includes(10);
  const canApprove = statusList.includes(2);
  const canReject = statusList.includes(3);
  const isPendingReview = trade.status === 1 && (canApprove || canReject);
  const approvalWindowExpired =
    trade.status === 1 && !!trade.pending_time_limit && pendingApprovalTimer.expired;
  const showExpiredPendingState = approvalWindowExpired || trade.status === 3 || trade.status === 4 || trade.status === 8;
  const backToP2PHref = isMerchant ? "/dashboard/merchant/orders/" : "/dashboard/orders";
  const bonusPercent = Number(trade.bonus_percent ?? 0);
  const sellFeePercent = Number(trade.charge_percent ?? 0);
  const adjustedTotalAmount = trade.type === "buy"
    ? Math.max(0, Number(trade.receivable_amount || 0) + Number(trade.bonus_amount || 0) - Number(trade.charge_amount || 0))
    : Number(trade.receivable_amount || 0) + Number(trade.charge_amount || 0);
  const totalAmountCurrency = trade.type === "buy"
    ? getTradeAssetLabel(trade.p2p_ad)
    : withFiat || "BDT";

  // "From" is always the seller side, "To" is always the buyer side.
  const fromName = trade.is_client_seller ? sellerName : buyerName;
  const toName    = trade.is_client_seller ? buyerName : sellerName;
  const fee       = Number(trade.charge_amount ?? 0);
  const bonus     = Number(trade.bonus_amount ?? 0);
  // On a merchant sell ad the stored charge belongs to the fiat-paying buyer.
  // The merchant releases the saved USD principal, without that buyer charge.
  const isAdOwner = trade.is_ad_owner === true;
  const isMerchantAdOwner = isAdOwner && trade.p2p_ad?.ad_create_type === 'merchant';
  const isMerchantSellOwner = isMerchantAdOwner && trade.p2p_ad?.type === 'sell';
  const userSell = !isMerchantAdOwner && trade.user_sell_charge_amount != null && trade.user_platform_charge_amount != null
    ? userSellAmounts(Number(trade.receivable_amount), Number(trade.user_sell_charge_amount), Number(trade.user_platform_charge_amount))
    : null;
  const sellerFee = isMerchantSellOwner ? Number(trade.merchant_tier?.charge_usd ?? 0) : isMerchantAdOwner ? 0 : userSell ? userSell.sellingFee + userSell.platformCharge : fee;
  const sellerChargePercent = isMerchantSellOwner ? Number(trade.merchant_tier?.charge_percent ?? 0) : isMerchantAdOwner ? 0 : Number(trade.charge_percent ?? 0);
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
  const merchantTierCharge = isMerchantSellOwner ? Number(trade.merchant_tier?.charge_usd ?? 0) : 0;
  const merchantSell = isMerchantSellOwner
    ? merchantSellAmounts(Number(trade.receivable_amount), Number(trade.merchant_rate_gap_usd ?? 0), merchantTierCharge, Number(trade.merchant_tier?.bonus_usd ?? 0))
    : null;

  const paymentModalDetails = [
    { icon: 'fa-hashtag', label: 'Order ID', value: orderId },
    { icon: 'fa-coins', label: 'Currency', value: withFiat || 'BDT' },
    { icon: 'fa-arrow-trend-up', label: isMerchantSellOwner ? 'Merchant Rate (1 USD)' : 'Market Price (1 USD)', value: `${price} ${withFiat || 'BDT'}` },
    { icon: 'fa-arrow-down', label: 'You Receive', value: `+ ${fiatAmountStr} ${withFiat || 'BDT'}` },
    { icon: 'fa-layer-group', label: 'Sell Amount', value: `- ${Number(merchantSell?.sellAmount ?? trade.receivable_amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`, tone: 'negative' as const },
    ...(isMerchantSellOwner ? [] : trade.user_platform_charge_amount != null ? [
      { icon: 'fa-percent', label: `Selling Fee (${Number(trade.user_sell_charge_percent ?? 0).toFixed(2)}%)`, value: `- ${Number(userSell?.sellingFee ?? trade.user_sell_charge_amount ?? 0).toFixed(2)} USD`, tone: 'negative' as const },
      { icon: 'fa-percent', label: `Platform Charge (${Number(trade.user_platform_charge_percent ?? 0).toFixed(2)}%)`, value: `- ${Number(userSell?.platformCharge ?? trade.user_platform_charge_amount).toFixed(2)} USD`, tone: 'negative' as const },
    ] : [
      { icon: 'fa-percent', label: `Platform Charge (${Number(trade.charge_percent ?? 0).toFixed(2)}%)`, value: `- ${sellerFee.toFixed(2)} USD`, tone: 'negative' as const },
    ]),
    ...(isMerchantSellOwner && merchantTierCharge > 0 ? [{ icon: 'fa-percent', label: `Platform Charge (${Number(trade.merchant_tier?.charge_percent ?? 0).toFixed(2)}%)`, value: `- ${merchantSell?.charge.toFixed(2)} USD`, tone: 'negative' as const }] : []),
    ...(isMerchantSellOwner && Number(trade.merchant_tier?.bonus_usd ?? 0) > 0 ? [{ icon: 'fa-gift', label: `Sell Commission (${Number(trade.merchant_tier?.bonus_percent ?? 0).toFixed(2)}%)`, value: `+ ${merchantSell?.bonus.toFixed(2)} USD`, tone: 'receive' as const }] : []),
    { icon: 'fa-coins', label: isMerchantSellOwner ? 'Total Sell (USD)' : 'Sell Total (USD)', value: `- ${Number(merchantSell?.netTotal ?? userSell?.total ?? (Number(trade.receivable_amount) + sellerFee)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`, total: true },
  ];

  // if (trade.type === "buy" && bonusPercent > 0) {
  //   paymentModalDetails.push({ label: "Buy Bonus", value: `+${bonusPercent}%` });
  // }
  // if (trade.type === "sell" && sellFeePercent > 0) {
  //   paymentModalDetails.push({ label: "Selling Fee", value: `${sellFeePercent}%` });
  // }

  // ─── Render ──────────────────────────────────────────────────────────────────

  return (
     <>
      {trade.status !== 1 && ![3, 4, 8].includes(trade.status) && <div className="p2pOrderHeader p2pOrderHeader--detail">

        {/* Status toasts */}
        {trade.status === 1 && (
          <div className="toast-body p-2 rounded-2 text-white toast-bg-warning">
            <div className="spinner-border spinner-border-sm me-2" role="status" />
            {isPendingReview
              ? "Pending — review this trade request"
              : "Pending trade request"}
          </div>
        )}
        {trade.status === 2 && (
          <div className="toast-body p-2 rounded-2 text-white toast-bg-success p2pOrderAccepted d-flex align-items-center">
            <i className="fas fa-check me-2" />
            Your Sell Request Is Accepted
          </div>
        )}
        {trade.status === 1 && trade.pending_time_limit && (
          <div className="alert bg-warning alert-warning d-flex justify-content-between align-items-center mt-4 mb-2 py-2">
            <span className="d-flex align-items-center gap-2">
              <i className="fa-regular fa-clock" />
              Waiting for approval — expires in
            </span>
            <strong className="font-monospace fs-20">
              {pad(pendingApprovalMm)}:{pad(pendingApprovalSs)}
            </strong>
          </div>
        )}
        {trade.status === 10 && (
          <div className="toast-body p-2 rounded-2 text-white toast-bg-warning d-flex align-items-center">
            <i className="fa-solid fa-scale-balanced me-2" />
            {trade.current_status?.status_text ?? "Appealed"} — awaiting admin review
          </div>
        )}

        {/* Title */}
        {confirmPayment ? (
          <div className="d-flex justify-content-between align-items-center">
            <h2 className="p2pTitle text-white">Payment Completed</h2>
            <span className="p2pCompletionIconFrame w-15 h-15 mt-3 border rounded-pill d-flex justify-content-center align-items-center">
              <span className="p2pCompletionIcon p-3 m-2 rounded-pill d-flex justify-content-center align-items-center">
                <i className="fa-solid fa-check" />
              </span>
            </span>
            {trade.status != 1 && (
              <Link href={`/dashboard/chat?trade_id=${trade.id}`} className="chat-notification d-md-none">
                <i className="fa-solid fa-message" />
              </Link>
            )}
          </div>
        ) : (
          <div className="d-flex justify-content-between align-items-center">
            <h2 className="p2pTitle p2pCountdownTitle">
              {isPendingReview ? (
                <>Review trade request</>
              ) : trade.status === 10 ? (
                <>{trade.current_status?.status_text ?? "Appealed"}</>
              ) : isBuyerDispatched ? (
                <><span>Buyer has paid — verify &amp; release crypto <i className="fa-regular fa-circle-question text-xs" /></span><span className="p2pTimer" role="timer" aria-label="Time left to release"><i className="fa-regular fa-clock" aria-hidden="true" /> {pad(mm)}:{pad(ss)}</span></>
              ) : (
                <><span>Waiting Buyer&apos;s Payment</span><span className="p2pTimer" role="timer" aria-label="Time left for buyer payment"><i className="fa-regular fa-clock" aria-hidden="true" /> {pad(mm)}:{pad(ss)}</span></>
              )}
            </h2>
            {trade.status != 1 && (
              <Link href={`/dashboard/chat?trade_id=${trade.id}`} className="chat-notification d-md-none">
                <i className="fa-solid fa-message" />
              </Link>
            )}
          </div>
        )}

      </div>}

      {![3, 4, 7, 8].includes(trade.status) && <div className="p2pMerchantSteps"><TradeProgressSteps tone="sell" currentStep={confirmPayment ? 3 : 2} p2pTheme /></div>}

      {/* ── STEPS (shown while not yet completed; not when appealed status 10) ── */}
      {!confirmPayment && trade.status !== 10 && showExpiredPendingState ? (
        [3, 4, 8].includes(trade.status) ? <CancelledTradeDetails side="sell" orderId={orderId} fiatAmount={Number(trade.payable_amount)} assetAmount={Number(trade.receivable_amount)} price={Number(trade.user_price)} fiat={withFiat || "BDT"} paymentMethod={methodName} fee={sellerFee} chargePercent={sellerChargePercent} {...merchantChargeProps} {...merchantTierProps} bonus={bonus} reason={trade.current_status?.note ?? trade.notes} status={trade.status} backHref={backToP2PHref} paymentFields={byerWalletNumber && byerWalletNumber !== "--" ? { [`${byerPaymentMethod || methodName} Number`]: byerWalletNumber } : undefined} /> :
        <div className="p2pStepWrap">
          <div className="p2pCard p-3 text-center">
            <i className="fa-solid fa-circle-xmark text-danger fs-1 mb-3 d-block" />
            <div className="p2pStepTitle text-danger mb-1">
              {trade.current_status?.status_text ?? "Order Cancelled"}
            </div>
            <p className="p2pMuted p2pSmall">{trade.current_status?.note ?? "The pending approval time has expired."}</p>
            <Link
              href={backToP2PHref}
              className="p2pPrimaryBtn d-inline-block mt-3"
            >
              Back to P2P Market
            </Link>
          </div>
        </div>
      ) : !confirmPayment && trade.status !== 10 && (
        trade.status === 1 ? (
          <PendingTradeReview
            orderId={orderId}
            isSeller={true}
            counterpartyName={buyerName}
            sellerName={sellerName}
            buyerName={buyerName}
            fiatAmount={Number(trade.payable_amount)}
            assetAmount={Number(trade.receivable_amount)}
            price={Number(trade.user_price)}
            fiat={withFiat || "BDT"}
            asset={getTradeAssetLabel(trade.p2p_ad)}
            paymentMethod={methodName}
            fee={sellerFee}
            chargePercent={sellerChargePercent}
            {...merchantChargeProps}
            {...merchantTierProps}
            bonus={bonus}
            secondsLeft={pendingApprovalMm * 60 + pendingApprovalSs}
            summaryDefaultOpen={false}
            onCancel={panel === "merchant" ? undefined : () => void handleCancelTrade()}
            cancelling={submitting}
            actions={isPendingReview ? <>
                    {canApprove && (
                      <button
                        data-decision="approve"
                        type="button"
                        onClick={() => void handleApproveTrade()}
                        disabled={submitting || approvalWindowExpired}
                      >
                        {submitting ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2" role="status" />
                            Approving…
                          </>
                        ) : approvalWindowExpired ? (
                          "Time Expired"
                        ) : (
                          "Approve Order"
                        )}
                      </button>
                    )}
            </> : undefined}
          />
        ) : (
        <div className="p2pStepWrap">
          {trade.status === 2 && trade.p2p_ad?.ad_create_type === "merchant" && trade.cancel_requested_at && Number(trade.buyer_id) === Number(getUserInfo()?.id) && <CancellationRequestCard side="sell" orderId={orderId} fiatAmount={Number(trade.payable_amount)} fiat={withFiat || "BDT"} busy={submitting} onDecline={() => void handleDeclineCancellation()} onAccept={() => void handleAcceptCancellation()} summary={<TradeOverview side="sell" orderId={orderId} fiatAmount={Number(trade.payable_amount)} assetAmount={Number(trade.receivable_amount)} price={Number(trade.user_price)} fiat={withFiat || "BDT"} paymentMethod={methodName} fee={sellerFee} chargePercent={sellerChargePercent} {...merchantChargeProps} {...merchantTierProps} bonus={bonus} defaultOpen={false} summaryOnly />} />}
          <TradeOverview side="sell" orderId={orderId} fiatAmount={Number(trade.payable_amount)} assetAmount={Number(trade.receivable_amount)} price={Number(trade.user_price)} fiat={withFiat || "BDT"} paymentMethod={methodName} fee={sellerFee} chargePercent={sellerChargePercent} {...merchantChargeProps} {...merchantTierProps} bonus={bonus} secondsLeft={mm * 60 + ss} defaultOpen={false} paymentFields={byerWalletNumber ? { [`${byerPaymentMethod} Number`]: byerWalletNumber } : undefined} />

          {/* Step 2 — action buttons from backend status_list */}
          <div className="p2pStepRow mt-3">
              <div className="mt-3 p2pStepNo d-flex justify-content-center align-items-center bg-warning">2</div>
              <div>
                <div className="p2pStep2">
                  <div className="p2pStep2Body">
                    <div className="p2pStepTitle">Confirm payment is received.</div>
                    <div className="p2pMuted p2pSmall">
                      Once you have confirmed the payment has been credited to your account, click the button below to release the crypto.
                    </div>
                    <div className="p2pActions">
                      {trade.status === 2 && trade.p2p_ad?.ad_create_type === "merchant" && Number(trade.seller_id) === Number(getUserInfo()?.id) && <button className="p2pGhostBtn" type="button" onClick={() => void handleCancellationRequest()} disabled={submitting || !!trade.cancel_requested_at}>{trade.cancel_requested_at ? "Cancel Request Sent" : "Request Cancellation"}</button>}
                      {trade.status === 2 && trade.p2p_ad?.ad_create_type === "merchant" && Number(trade.buyer_id) === Number(getUserInfo()?.id) && <button className="p2pGhostBtn" type="button" onClick={() => void handleCancelTrade()} disabled={submitting}>Cancel Order</button>}
                      {trade.status === 2 && trade.p2p_ad?.ad_create_type !== "merchant" && panel !== "merchant" && <button className="p2pGhostBtn" type="button" onClick={() => void handleCancelTrade()} disabled={submitting}>Cancel Order</button>}
                      
                      {isBuyerDispatched && canRelease && (
                        <button
                          className="p2pPrimaryBtn"
                          type="button"
                          onClick={handlePaymentReceived}
                          disabled={submitting}
                        >
                          Payment Received
                        </button>
                      )}

                      {canDispute && !canClaim && (
                        <button
                          className="p2pGhostBtn"
                          type="button"
                          onClick={handleAppeal}
                          disabled={submitting || appealCountdownBlocking}
                        >
                          {appealCountdownBlocking
                            ? `Appeal after ${pad(mm)}:${pad(ss)}`
                            : "Appeal"}
                        </button>
                      )}
                      {canClaim && (
                        <button
                          className="p2pGhostBtn"
                          type="button"
                          onClick={handleClaimToAdmin}
                          disabled={submitting}
                        >
                          Appeal
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
          </div>

        </div>
        )
      )}

      {!confirmPayment && trade.status === 10 && (
        <div className="p2pStepWrap mt-3">
          <div className="p2pCard p-3">
            <div className="p2pStepTitle">Order in admin review</div>
            {(trade.current_status?.note ?? trade.notes) && (
              <p className="p2pMuted p2pSmall mt-2 mb-0">{trade.current_status?.note ?? trade.notes}</p>
            )}
            <Link href={backToP2PHref} className="p2pPrimaryBtn d-inline-block mt-3">
              Back to P2P
            </Link>
          </div>
        </div>
      )}

      {/* ── COMPLETED ── */}
      {confirmPayment && <><TradeOverview side="sell" orderId={orderId} fiatAmount={Number(trade.payable_amount)} assetAmount={Number(trade.receivable_amount)} price={Number(trade.user_price)} fiat={withFiat || "BDT"} paymentMethod={methodName} fee={sellerFee} chargePercent={sellerChargePercent} {...merchantChargeProps} {...merchantTierProps} bonus={bonus} defaultOpen={false} /><PaymentCompleted trade={trade} from={panel} /></>}

      {/* ── PAYMENT RECEIVED MODAL ── */}
      {paymentReceived && canRelease && (
        <PaymentReceivedModel
          isOpen={paymentReceived}
          onClose={() => setPaymentReceived(false)}
          setConfirmPayment={handleConfirmPayment}
          buyerName={buyerName}
          amount={trade.payable_amount}
          currency={withFiat}
          details={paymentModalDetails}
          p2pVariant
        />
      )}
    </>
  );
}
