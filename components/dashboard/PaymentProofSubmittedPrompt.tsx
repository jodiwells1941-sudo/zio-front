"use client";

import { getNotifications, type UserNotification } from "@/app/api/notifications";
import { getTrade } from "@/app/api/trade";
import { YOU_PAY_LABEL, YOU_RECEIVE_LABEL, localOrderSummaryRows, type LocalOrderSummaryRow } from "@/app/dashboard/local-buy-sell/localOrderSummary";
import { getUserInfo } from "@/utils/auth";
import { getTradeEcho } from "@/utils/tradeEcho";
import { merchantSellAmounts, userSellAmounts } from "@/utils/merchantSellAmounts";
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
  bonusPercent: number | null;
  feeAmount: number;
  feePercent: number;
  platformChargeAmount: number;
  platformChargePercent: number;
  sellingFeeAmount: number;
  sellingFeePercent: number;
  merchantRateGapUsd: number;
  merchantBonusAmount: number;
  merchantBonusPercent: number;
  merchantSellOwner: boolean;
  paymentMethod: string;
  scope: "local" | "merchant";
  detailsUrl: string;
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
  bonus_percent?: number | string | null;
  charge_amount?: number | string | null;
  charge_percent?: number | string | null;
  ad_fee_amount?: number | string | null;
  user_platform_charge_amount?: number | string | null;
  user_platform_charge_percent?: number | string | null;
  user_sell_charge_amount?: number | string | null;
  user_sell_charge_percent?: number | string | null;
  merchant_rate_gap_usd?: number | string | null;
  p2p_ad?: {
    ad_create_type?: "local" | "merchant";
    type?: "buy" | "sell";
    with_fiat?: string;
    asset?: string;
    payment_method?: { method_name?: string; sell_method?: { name?: string } } | null;
  } | null;
  merchant_tier?: { charge_usd?: number; charge_percent?: number; bonus_usd?: number; bonus_percent?: number } | null;
};

const isProofNotice = (item: UserNotification) =>
  item.type === "p2p.payment_sent" &&
  ["Local Buy & Sell", "P2P Trade"].includes(item.data?.scope ?? "") &&
  Number.isSafeInteger(Number(item.data?.trade_id)) &&
  Number(item.data?.trade_id) > 0;

export default function PaymentProofSubmittedPrompt() {
  const router = useRouter();
  const pathname = usePathname();
  const isMerchantPanel = pathname === "/dashboard/merchant" || pathname?.startsWith("/dashboard/merchant/");
  const isLocalPanel = pathname?.startsWith("/dashboard/local-buy-sell/");
  const isUserP2PPanel = pathname?.startsWith("/dashboard/wallet/") || pathname === "/dashboard/wallet";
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
    if (!isMerchantPanel && !isLocalPanel && !isUserP2PPanel) {
      setOrders([]);
      return;
    }
    if (userId === null) return;
    let active = true;

    const loadProof = async (notice: UserNotification) => {
      const noticeId = Number(notice.id);
      const tradeId = Number(notice.data?.trade_id);
      if (!isProofNotice(notice) || !Number.isSafeInteger(noticeId) || noticeId < 1 ||
          seenIds.current.has(noticeId) || loadingIds.current.has(noticeId)) return;

      loadingIds.current.add(noticeId);
      try {
        const response = await getTrade(tradeId);
        const trade = response?.data as TradeResponse | undefined;
        if (!active || !trade || Number(trade.id) !== tradeId || trade.status !== 5 ||
            !["buy", "sell"].includes(trade.type)) return;
        const scope = trade.p2p_ad?.ad_create_type;
        if (scope !== "local" && scope !== "merchant") return;
        if ((scope === "local" ? notice.data?.scope !== "Local Buy & Sell" : notice.data?.scope !== "P2P Trade") ||
            (scope === "local" && !isLocalPanel) ||
            (scope === "merchant" && !(trade.is_ad_owner ? isMerchantPanel : isUserP2PPanel))) return;

        // Older notifications may also exist on the submitter's account.
        const isRecipient = trade.type === "buy"
          ? trade.is_ad_owner === true
          : Number(trade.created_by) === userId;
        if (!isRecipient) return;

        const viewerSide = scope === "merchant" ? "sell" : (trade.is_client ?? Number(trade.client_id) === userId) ? "sell" : "buy";
        const detailsUrl = scope === "local"
          ? `/dashboard/local-buy-sell/my-orders/${viewerSide}-view/?trade_id=${tradeId}`
          : trade.is_ad_owner
            ? `/dashboard/merchant/ads/sell/?trade_id=${tradeId}`
            : `/dashboard/wallet/sell?trade_id=${tradeId}`;

        seenIds.current.add(noticeId);
        setOrders(current => current.some(item => item.notificationId === noticeId) ? current : [
          ...current,
          {
            notificationId: noticeId,
            id: tradeId,
            orderId: trade.order_id || `#${tradeId}`,
            viewerSide,
            fiatAmount: Number(trade.payable_amount ?? 0),
            fiat: trade.p2p_ad?.with_fiat || "BDT",
            asset: (trade.p2p_ad?.asset || "USD").toUpperCase().replace("USDT", "USD"),
            price: Number(trade.user_price ?? 0),
            user_price_label: trade.user_price_label,
            assetAmount: Number(trade.receivable_amount ?? 0),
            bonusAmount: Number(trade.bonus_amount ?? 0),
            bonusPercent: trade.bonus_percent == null ? null : Number(trade.bonus_percent),
            feeAmount: Number(scope === "merchant" && trade.is_ad_owner ? trade.merchant_tier?.charge_usd ?? 0 : trade.type === "sell" ? trade.charge_amount ?? 0 : trade.ad_fee_amount ?? trade.charge_amount ?? 0),
            feePercent: Number(trade.charge_percent ?? 0),
            platformChargeAmount: Number(trade.is_ad_owner ? trade.merchant_tier?.charge_usd ?? 0 : trade.user_platform_charge_amount ?? 0),
            platformChargePercent: Number(trade.is_ad_owner ? trade.merchant_tier?.charge_percent ?? 0 : trade.user_platform_charge_percent ?? 0),
            sellingFeeAmount: Number(trade.is_ad_owner ? 0 : trade.user_sell_charge_amount ?? 0),
            sellingFeePercent: Number(trade.is_ad_owner ? 0 : trade.user_sell_charge_percent ?? 0),
            merchantRateGapUsd: Number(trade.is_ad_owner ? trade.merchant_rate_gap_usd ?? 0 : 0),
            merchantBonusAmount: Number(trade.is_ad_owner ? trade.merchant_tier?.bonus_usd ?? 0 : 0),
            merchantBonusPercent: Number(trade.is_ad_owner ? trade.merchant_tier?.bonus_percent ?? 0 : 0),
            merchantSellOwner: scope === "merchant" && trade.is_ad_owner === true && trade.p2p_ad?.type === "sell",
            paymentMethod: trade.p2p_ad?.payment_method?.method_name || trade.p2p_ad?.payment_method?.sell_method?.name || "—",
            scope,
            detailsUrl,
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
          if (!notice.read_at && isProofNotice(notice)) await loadProof(notice);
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
  }, [userId, isMerchantPanel, isLocalPanel, isUserP2PPanel]);

  const order = orders[0];
  if (!order || !portalReady) return null;

  const dismiss = () => {
    dismissedIds.current.add(order.notificationId);
    try {
      sessionStorage.setItem(`local-proof-prompts-${userId}`, JSON.stringify([...dismissedIds.current]));
    } catch { /* Closing still works if session storage is unavailable. */ }
    setOrders(current => current.slice(1));
  };

  const viewOrder = () => {
    dismiss();
    router.push(order.detailsUrl);
  };

  const isSell = order.viewerSide === "sell";
  const fiatAmount = order.fiatAmount.toLocaleString("en-US", { maximumFractionDigits: 4 });
  const money = (value: number) => value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const merchantSell = order.merchantSellOwner
    ? merchantSellAmounts(order.assetAmount, order.merchantRateGapUsd, order.platformChargeAmount, order.merchantBonusAmount)
    : null;
  const userSell = !order.merchantSellOwner
    ? userSellAmounts(order.assetAmount, order.sellingFeeAmount, order.platformChargeAmount)
    : null;
  const merchantRows: LocalOrderSummaryRow[] = [
    { label: "Currency", value: order.fiat, icon: "fa-coins" },
    { label: `${order.merchantSellOwner ? "Merchant Rate" : "Market Price"} (1 ${order.asset})`, value: `${money(order.price)} ${order.fiat}`, icon: "fa-arrow-trend-up" },
    { label: YOU_RECEIVE_LABEL, value: `+ ${money(order.fiatAmount)} ${order.fiat}`, icon: "fa-layer-group", tone: "received" },
    { label: "Sell Amount", value: `- ${money(merchantSell?.sellAmount ?? order.assetAmount)} ${order.asset}`, icon: "fa-layer-group", tone: "negative" },
    ...(order.sellingFeeAmount > 0 ? [{ label: `Selling Fee (${money(order.sellingFeePercent)}%)`, value: `- ${money(order.sellingFeeAmount)} ${order.asset}`, icon: "fa-percent", tone: "negative" as const }] : []),
    { label: `Platform Charge (${money(order.platformChargePercent)}%)`, value: `- ${money(merchantSell?.charge ?? order.platformChargeAmount)} ${order.asset}`, icon: "fa-percent", tone: "negative" },
    ...(order.merchantSellOwner && order.merchantBonusAmount > 0 ? [{ label: `Sell Commission (${money(order.merchantBonusPercent)}%)`, value: `+ ${money(order.merchantBonusAmount)} ${order.asset}`, icon: "fa-gift", tone: "positive" as const }] : []),
    { label: order.merchantSellOwner ? `Total Sell (${order.asset})` : `Sell Total (${order.asset})`, value: `- ${money(merchantSell?.netTotal ?? userSell?.total ?? order.assetAmount + order.sellingFeeAmount + order.platformChargeAmount)} ${order.asset}`, icon: "fa-hand-holding-dollar", tone: "negative", total: true },
  ];
  const summaryRows: LocalOrderSummaryRow[] = [
    { label: "Order ID", value: order.orderId, icon: "fa-hashtag" },
    { label: "Payment Method", value: order.paymentMethod, icon: "fa-credit-card" },
    ...(order.scope === "merchant" ? merchantRows : localOrderSummaryRows({
      side: order.viewerSide,
      fiat: order.fiat,
      asset: order.asset,
      fiatAmount: order.fiatAmount,
      assetAmount: order.assetAmount,
      price: order.price,
      priceLabel: order.user_price_label,
      bonusAmount: order.bonusAmount,
      bonusPercent: order.bonusPercent,
      feeAmount: order.feeAmount,
      feePercent: order.feePercent,
    })),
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
              <h2 id="local-proof-prompt-title">{order.scope === "merchant" ? "Payment Proof Receive" : "Received Payment Proof"}</h2>
              <p>{order.scope === "merchant" ? "Review the payment confirmation and order before releasing it." : "Review the order and payment proof before releasing the order."}</p>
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
                {isSell ? (order.merchantSellOwner ? "Sell Amount" : "Sell USD") : "You Will Receive"} = <b>{total.value}</b>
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
                const tone = row.label === YOU_RECEIVE_LABEL || row.tone === "positive" ? styles.received : row.tone === "negative" ? styles.negative : "";
                return (
                  <div key={row.label} className={`${styles.summaryRow} ${row.total ? styles.summaryTotal : ""} ${tone} ${order.scope === "merchant" && !row.total && row.value.trimStart().startsWith("+") ? promptStyles.positiveAmountRow : ""}`}>
                    <span><i className={`fa-solid ${row.icon}`} aria-hidden="true" />{row.label}</span>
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
            <i className="fa-regular fa-paper-plane" aria-hidden="true" /> {order.scope === "merchant" ? "View Order" : "View Payment Proof"}
          </button>
        </footer>
      </section>
    </div>
  ), document.body);
}
