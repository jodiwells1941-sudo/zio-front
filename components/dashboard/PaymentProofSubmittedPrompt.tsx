"use client";

import { getNotifications, type UserNotification } from "@/app/api/notifications";
import { getTrade } from "@/app/api/trade";
import { YOU_PAY_LABEL, YOU_RECEIVE_LABEL, localOrderSummaryRows, type LocalOrderSummaryRow } from "@/app/dashboard/local-buy-sell/localOrderSummary";
import { getUserInfo } from "@/utils/auth";
import { getTradeEcho } from "@/utils/tradeEcho";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "@/app/dashboard/local-buy-sell/my-orders/sell-view/PaymentReceivedModel.module.css";
import promptStyles from "./PaymentProofSubmittedPrompt.module.css";

type ProofOrder = {
  notificationId: number;
  id: number;
  orderId: string;
  viewerSide: "buy" | "sell";
  fiatAmount: number;
  fiat: string;
  asset: string;
  price: number;
  user_price_label?: string;
  assetAmount: number;
  bonusAmount: number;
  feeAmount: number;
  feePercent: number;
  paymentMethod: string;
};

type TradeResponse = {
  id: number;
  order_id?: string;
  type: "buy" | "sell";
  status: number;
  created_by: number;
  is_ad_owner?: boolean;
  is_client?: boolean;
  client_id?: number;
  payable_amount?: number;
  receivable_amount?: number;
  user_price?: number | string;
  user_price_label?: string;
  bonus_amount?: number | string | null;
  charge_amount?: number | string | null;
  charge_percent?: number | string | null;
  ad_fee_amount?: number | string | null;
  p2p_ad?: {
    with_fiat?: string;
    asset?: string;
    payment_method?: { method_name?: string; sell_method?: { name?: string } } | null;
  } | null;
};

const isLocalProofNotice = (item: UserNotification) =>
  item.type === "p2p.payment_sent" &&
  item.data?.scope === "Local Buy & Sell" &&
  Number.isSafeInteger(Number(item.data?.trade_id)) &&
  Number(item.data?.trade_id) > 0;

export default function PaymentProofSubmittedPrompt() {
  const router = useRouter();
  const pathname = usePathname();
  const isMerchantPanel = pathname === "/dashboard/merchant" || pathname?.startsWith("/dashboard/merchant/");
  const [userId, setUserId] = useState<number | null>(null);
  const [portalReady, setPortalReady] = useState(false);
  const [orders, setOrders] = useState<ProofOrder[]>([]);
  const activeUserId = useRef<number | null>(null);
  const seenIds = useRef<Set<number>>(new Set());
  const dismissedIds = useRef<Set<number>>(new Set());
  const loadingIds = useRef<Set<number>>(new Set());

  useEffect(() => {
    setPortalReady(true);
  }, []);

  useEffect(() => {
    const syncUser = () => {
      const rawId = Number(getUserInfo()?.id);
      const next = Number.isSafeInteger(rawId) && rawId > 0 ? rawId : null;
      if (activeUserId.current !== next) {
        activeUserId.current = next;
        setOrders([]);
        loadingIds.current.clear();
        try {
          const saved = next ? JSON.parse(sessionStorage.getItem(`local-proof-prompts-${next}`) || "[]") : [];
          dismissedIds.current = new Set(Array.isArray(saved) ? saved.map(Number) : []);
          seenIds.current = new Set(dismissedIds.current);
        } catch {
          dismissedIds.current = new Set();
          seenIds.current = new Set();
        }
      }
      setUserId(next);
    };

    syncUser();
    window.addEventListener("authStateChanged", syncUser);
    window.addEventListener("storage", syncUser);
    const authPoll = window.setInterval(syncUser, 1000);
    return () => {
      window.removeEventListener("authStateChanged", syncUser);
      window.removeEventListener("storage", syncUser);
      window.clearInterval(authPoll);
    };
  }, []);

  useEffect(() => {
    if (isMerchantPanel) {
      setOrders([]);
      return;
    }
    if (userId === null) return;
    let active = true;

    const loadProof = async (notice: UserNotification) => {
      const noticeId = Number(notice.id);
      const tradeId = Number(notice.data?.trade_id);
      if (!isLocalProofNotice(notice) || !Number.isSafeInteger(noticeId) || noticeId < 1 ||
          seenIds.current.has(noticeId) || loadingIds.current.has(noticeId)) return;

      loadingIds.current.add(noticeId);
      try {
        const response = await getTrade(tradeId);
        const trade = response?.data as TradeResponse | undefined;
        if (!active || !trade || Number(trade.id) !== tradeId || trade.status !== 5 ||
            !["buy", "sell"].includes(trade.type)) return;

        // Older notifications may also exist on the submitter's account.
        const isRecipient = trade.type === "buy"
          ? trade.is_ad_owner === true
          : Number(trade.created_by) === userId;
        if (!isRecipient) return;

        seenIds.current.add(noticeId);
        setOrders(current => current.some(item => item.notificationId === noticeId) ? current : [
          ...current,
          {
            notificationId: noticeId,
            id: tradeId,
            orderId: trade.order_id || `#${tradeId}`,
            viewerSide: (trade.is_client ?? Number(trade.client_id) === userId) ? "sell" : "buy",
            fiatAmount: Number(trade.payable_amount ?? 0),
            fiat: trade.p2p_ad?.with_fiat || "BDT",
            asset: (trade.p2p_ad?.asset || "USD").toUpperCase().replace("USDT", "USD"),
            price: Number(trade.user_price ?? 0),
            user_price_label: trade.user_price_label,
            assetAmount: Number(trade.receivable_amount ?? 0),
            bonusAmount: Number(trade.bonus_amount ?? 0),
            feeAmount: Number(trade.type === "sell" ? trade.charge_amount ?? 0 : trade.ad_fee_amount ?? trade.charge_amount ?? 0),
            feePercent: Number(trade.charge_percent ?? 0),
            paymentMethod: trade.p2p_ad?.payment_method?.method_name || trade.p2p_ad?.payment_method?.sell_method?.name || "—",
          },
        ]);
      } catch {
        // An unread notification can be retried by the next inbox poll.
      } finally {
        loadingIds.current.delete(noticeId);
      }
    };

    const recoverProofs = async () => {
      try {
        const response = await getNotifications(100);
        for (const notice of response.items) {
          if (!active) break;
          if (!notice.read_at && isLocalProofNotice(notice)) await loadProof(notice);
        }
      } catch {
        // Realtime delivery remains available while the inbox request fails.
      }
    };

    void recoverProofs();
    const poll = window.setInterval(() => {
      if (!document.hidden) void recoverProofs();
    }, 15000);

    const channel = getTradeEcho()?.private(`user.${userId}`);
    const onNotification = (payload: { notification?: UserNotification }) => {
      if (payload.notification) void loadProof(payload.notification);
    };
    channel?.listen(".notification.created", onNotification);

    return () => {
      active = false;
      window.clearInterval(poll);
      channel?.stopListening(".notification.created", onNotification);
    };
  }, [userId, isMerchantPanel]);

  const order = orders[0];
  if (!order || !portalReady || isMerchantPanel) return null;

  const dismiss = () => {
    dismissedIds.current.add(order.notificationId);
    try {
      sessionStorage.setItem(`local-proof-prompts-${userId}`, JSON.stringify([...dismissedIds.current]));
    } catch { /* Closing still works if session storage is unavailable. */ }
    setOrders(current => current.slice(1));
  };

  const viewOrder = () => {
    dismiss();
    router.push(`/dashboard/local-buy-sell/my-orders/${order.viewerSide}-view/?trade_id=${order.id}`);
  };

  const isSell = order.viewerSide === "sell";
  const fiatAmount = order.fiatAmount.toLocaleString("en-US", { maximumFractionDigits: 4 });
  const summaryRows: LocalOrderSummaryRow[] = [
    { label: "Order ID", value: order.orderId, icon: "fa-hashtag" },
    { label: "Payment Method", value: order.paymentMethod, icon: "fa-credit-card" },
    ...localOrderSummaryRows({
      side: order.viewerSide,
      fiat: order.fiat,
      asset: order.asset,
      fiatAmount: order.fiatAmount,
      assetAmount: order.assetAmount,
      price: order.price,
      priceLabel: order.user_price_label,
      bonusAmount: order.bonusAmount,
      feeAmount: order.feeAmount,
      feePercent: order.feePercent,
    }),
  ];
  const total = summaryRows.find(row => row.total);

  return createPortal((
    <div className={`${styles.overlay} ${promptStyles.overlay}`}>
      <section className={`${styles.dialog} ${promptStyles.dialog} ${styles[order.viewerSide]} ${order.viewerSide === "sell" ? promptStyles.deepRed : ""}`} role="dialog" aria-modal="true" aria-labelledby="local-proof-prompt-title">
        <div className={`${styles.scrollBody} ${promptStyles.body}`}>
          <header className={promptStyles.header}>
            <span className={promptStyles.headerIcon} aria-hidden="true"><i className="fa-solid fa-receipt" /></span>
            <button type="button" className={styles.close} onClick={dismiss} aria-label="Close payment proof notification">×</button>
            <div className={promptStyles.headerCopy}>
              <h2 id="local-proof-prompt-title">Received Payment Proof</h2>
              <p>Review the order and payment proof before releasing the order.</p>
            </div>
          </header>

          <ol className={styles.steps} aria-label="Order progress">
            <li><span aria-hidden="true">1</span>Request</li>
            <li aria-current="step"><span aria-hidden="true">2</span>Confirm</li>
            <li><span aria-hidden="true">3</span>Submitted</li>
          </ol>

          <div className={promptStyles.amountCard}>
            <span className={promptStyles.amountLabel}><i className={`fa-solid ${isSell ? "fa-hand-holding-dollar" : "fa-sack-dollar"}`} aria-hidden="true" />{isSell ? YOU_RECEIVE_LABEL : YOU_PAY_LABEL}</span>
            <div className={promptStyles.amountValue}>
              <strong>{fiatAmount} {order.fiat}</strong>
            </div>
            {total && (
              <small className={promptStyles.amountNote}>
                {isSell ? "Sell USD" : "You Will Receive"} = <b>{total.value}</b>
              </small>
            )}
          </div>

          <details key={order.id} className={`${styles.orderSummary} ${promptStyles.summary}`}>
            <summary className={`${styles.summaryToggle} ${promptStyles.summaryToggle}`}>
              <span><i className="fa-solid fa-clipboard-list" aria-hidden="true" /> Order Summary</span>
              <i className="fa-solid fa-chevron-down" aria-hidden="true" />
            </summary>
            <div className={`${styles.summaryContent} ${promptStyles.summaryList}`}>
              {summaryRows.map(row => {
                const tone = row.label === YOU_RECEIVE_LABEL ? styles.received : row.tone === "negative" ? styles.negative : "";
                return (
                  <div key={row.label} className={`${styles.summaryRow} ${row.total ? styles.summaryTotal : ""} ${tone}`}>
                    <span><i className={`fa-solid ${row.icon}`} aria-hidden="true" />{isSell && row.total ? "Sell Total (USD)" : row.label}</span>
                    <div className={styles.summaryValue}><strong>{row.value}</strong></div>
                  </div>
                );
              })}
            </div>
          </details>
          {orders.length > 1 && <p className={promptStyles.queueNote}>{orders.length - 1} more payment proof{orders.length > 2 ? "s" : ""}</p>}
        </div>
        <footer className={styles.footer}>
          <button type="button" className={`${styles.cancelButton} ${promptStyles.cancelButton}`} onClick={dismiss}>Cancel</button>
          <button type="button" className={styles.confirmButton} onClick={viewOrder}>
            <i className="fa-regular fa-paper-plane" aria-hidden="true" /> View Payment Proof
          </button>
        </footer>
      </section>
    </div>
  ), document.body);
}
