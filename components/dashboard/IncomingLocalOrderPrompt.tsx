"use client";

import { getLocalTrades, getMerchantOrders, getTrade, updateTradeStatus } from "@/app/api/trade";
import { getTradeEcho } from "@/utils/tradeEcho";
import { getUserInfo } from "@/utils/auth";
import { useExpiryTimer } from "@/hooks/useExpiryTimer";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "react-toastify";
import styles from "./IncomingLocalOrderPrompt.module.css";
import { YOU_PAY_LABEL, YOU_RECEIVE_LABEL, localOrderSummaryRows, type LocalOrderSummaryRow } from "@/app/dashboard/local-buy-sell/localOrderSummary";
import { merchantSellAmounts } from "@/utils/merchantSellAmounts";

interface Party {
  id?: number;
  name?: string;
}

interface IncomingLocalOrder {
  id: number;
  order_id?: string;
  ad_create_type?: string | null;
  created_by?: number;
  type: "buy" | "sell";
  status: number;
  pending_time_limit?: string | null;
  status_list?: number[];
  is_ad_owner?: boolean;
  user_price?: number;
  user_price_label?: string;
  payable_amount?: number;
  receivable_amount?: number;
  bonus_amount?: number | string | null;
  bonus_percent?: number | string | null;
  charge_amount?: number | string | null;
  charge_percent?: number | string | null;
  ad_fee_amount?: number | string | null;
  merchant_rate_gap_usd?: number | string | null;
  merchant_tier?: {
    bonus_side?: "buy" | "sell";
    bonus_percent?: number;
    charge_percent?: number;
    bonus_usd?: number;
    charge_usd?: number;
  } | null;
  client?: Party | null;
  customer?: Party | null;
  p2p_ad?: {
    ad_create_type?: string | null;
    type?: "buy" | "sell";
    asset?: string;
    with_fiat?: string;
    payment_time_limit?: number;
    payment_method?: {
      sell_method?: { name?: string } | null;
    } | null;
  } | null;
}

interface IncomingLocalOrderEvent {
  order_id?: number | string;
  p2p_order_id?: number | string;
  data?: {
    order_id?: number | string;
    p2p_order_id?: number | string;
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const formatAmount = (value: number | undefined, currency: string) =>
  `${Number(value ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;

const playIncomingOrderSound = async () => {
  try {
    const audioWindow = window as Window & { webkitAudioContext?: typeof AudioContext };
    const AudioContextCtor = window.AudioContext || audioWindow.webkitAudioContext;
    if (!AudioContextCtor) return;

    const context = new AudioContextCtor();
    await context.resume();
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, now);
    oscillator.frequency.setValueAtTime(1174, now + 0.12);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.45);
    oscillator.addEventListener("ended", () => void context.close(), { once: true });
  } catch {
    // Browsers may block audio until the user interacts with the page.
  }
};

const showIncomingOrderNotification = (order: IncomingLocalOrder) => {
  if (!("Notification" in window)) return;

  const show = () => {
    if (Notification.permission !== "granted") return;
    const notification = new Notification(order.ad_create_type === "merchant" || order.p2p_ad?.ad_create_type === "merchant" ? "New merchant order" : "New local order", {
      body: `${order.type === "buy" ? "Buy" : "Sell"} request ${order.order_id || `#${order.id}`} is waiting for your approval.`,
      tag: `local-order-${order.id}`,
      icon: "/favicon.ico",
    });
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  };

  if (Notification.permission === "default") {
    void Notification.requestPermission().then(show).catch(() => undefined);
  } else {
    show();
  }
};

export default function IncomingLocalOrderPrompt() {
  const router = useRouter();
  const pathname = usePathname();
  const isMerchantPanel = pathname === "/dashboard/merchant" || pathname?.startsWith("/dashboard/merchant/");
  const [orders, setOrders] = useState<IncomingLocalOrder[]>([]);
  const [busy, setBusy] = useState(false);
  const [copiedOrderId, setCopiedOrderId] = useState(false);
  const [userId, setUserId] = useState<number | null>(null);
  const [portalReady, setPortalReady] = useState(false);
  const activeUserId = useRef<number | null>(null);
  const dismissedOrderIds = useRef<Set<number>>(new Set());
  const seenOrderIds = useRef<Set<number>>(new Set());
  const loadingOrderIds = useRef<Set<number>>(new Set());

  useEffect(() => {
    setPortalReady(true);
  }, []);

  useEffect(() => {
    if (!("Notification" in window) || Notification.permission !== "default") return;

    const enableNotifications = () => {
      void Notification.requestPermission().catch(() => undefined);
    };

    // Browsers require a user gesture before allowing notification permission.
    window.addEventListener("pointerdown", enableNotifications, { once: true });
    return () => window.removeEventListener("pointerdown", enableNotifications);
  }, []);

  useEffect(() => {
    const syncUser = () => {
      const id = Number(getUserInfo()?.id);
      const nextUserId = Number.isSafeInteger(id) && id > 0 ? id : null;

      if (activeUserId.current !== nextUserId) {
        activeUserId.current = nextUserId;
        dismissedOrderIds.current.clear();
        seenOrderIds.current.clear();
        loadingOrderIds.current.clear();
        setOrders([]);
        setBusy(false);
      }
      setUserId(nextUserId);
    };

    syncUser();
    window.addEventListener("authStateChanged", syncUser);
    window.addEventListener("storage", syncUser);
    // The login flow can complete in another route before this root client
    // component hydrates. Re-read localStorage briefly so userId is never
    // stuck at null when the auth event was missed.
    const authPoll = window.setInterval(syncUser, 1000);
    return () => {
      window.removeEventListener("authStateChanged", syncUser);
      window.removeEventListener("storage", syncUser);
      window.clearInterval(authPoll);
    };
  }, []);

  useEffect(() => {
    setOrders([]);
    if (userId === null) return;

    let active = true;

    const handleIncomingOrder = async (event: IncomingLocalOrderEvent, attempt = 0, announce = true) => {
      const id = Number(
        event?.order_id ??
        event?.p2p_order_id ??
        event?.data?.order_id ??
        event?.data?.p2p_order_id
      );
      if (!Number.isSafeInteger(id) || id < 1) return;
      if (dismissedOrderIds.current.has(id)) return;
      if (loadingOrderIds.current.has(id)) return;
      loadingOrderIds.current.add(id);

      // Reverb can retry/deliver the same event more than once. Keep the
      // popup queue idempotent and fetch the authorized, complete order view.
      try {
        const response = await getTrade(id);
        const order = response?.data as IncomingLocalOrder | undefined;
        if (!active || !order || Number(order.id) !== id || Number(order.status) !== 1) return;
        const expectedAdType = isMerchantPanel ? "merchant" : "local";
        // The root component hears generic P2P list updates for both panels.
        // Resolve the full authorized trade first, then keep each prompt in its panel.
        if ((order.ad_create_type ?? order.p2p_ad?.ad_create_type) !== expectedAdType
          || order.is_ad_owner !== true
          || Number(order.created_by) === userId) return;

        const isNewOrder = !seenOrderIds.current.has(id);
        seenOrderIds.current.add(id);
        setOrders(current => current.some(item => item.id === id) ? current : [...current, order]);
        if (announce && isNewOrder) {
          void playIncomingOrderSound();
          showIncomingOrderNotification(order);
        }
      } catch (error) {
        // The event is emitted after commit, but a short retry handles a
        // transient API/auth race without losing the incoming request.
        if (attempt < 3) {
          window.setTimeout(() => {
            if (active) void handleIncomingOrder(event, attempt + 1, announce);
          }, 750);
        }
        if (process.env.NODE_ENV === "development") {
          console.warn("Could not load incoming local order", id, error);
        }
      } finally {
        loadingOrderIds.current.delete(id);
      }
    };

    // Recover orders created while this layout was loading (or while the
    // websocket was disconnected). This also makes the popup work without a
    // websocket connection as long as the authenticated API is available.
    const loadPendingOrders = async () => {
      try {
        if (isMerchantPanel) {
          const response = await getMerchantOrders({ page: 1 });
          const page = response?.data;
          const rows = Array.isArray(page)
            ? page
            : isRecord(page) && Array.isArray(page.data)
              ? page.data
              : [];
          const pendingOwnerOrders = rows.filter(isRecord).filter(row =>
            Number(row.status) === 1 && row.isCustomer === true
          );
          for (const row of pendingOwnerOrders) {
            if (!active) break;
            await handleIncomingOrder({ order_id: Number(row.id) });
          }
          return;
        }

        const response = await getLocalTrades({ page: 1 });
        const page = response?.data;
        const rows = Array.isArray(page)
          ? page
          : isRecord(page) && Array.isArray(page.data)
            ? page.data
            : [];
        const pendingOwnerOrders = rows.filter(isRecord).filter(row =>
          row.record_kind !== "ad" &&
          Number(row.status) === 1 &&
          (row.isCustomer === true || row.is_customer === true)
        );

        for (const row of pendingOwnerOrders) {
          if (!active) break;
          await handleIncomingOrder({ order_id: Number(row.id) });
        }
      } catch (error) {
        if (process.env.NODE_ENV === "development") {
          console.warn("Could not load pending local orders", error);
        }
      }
    };

    void loadPendingOrders();
    // Keep a small safety net for deployments where Reverb is temporarily
    // unavailable or the event was emitted before this root layout mounted.
    const pendingPoll = window.setInterval(() => {
      if (active) void loadPendingOrders();
    }, 5000);

    const echo = getTradeEcho();
    if (!echo) {
      console.error(
        "Incoming local-order alerts are disabled: NEXT_PUBLIC_REVERB_APP_KEY is not configured."
      );
      return () => {
        active = false;
        window.clearInterval(pendingPoll);
      };
    }

    const ownerChannelName = `local-order-owner.${userId}`;
    const userChannelName = `user.${userId}`;
    const ownerChannel = echo.private(ownerChannelName);
    const userChannel = echo.private(userChannelName);

    ownerChannel.subscribed(() => {
      if (process.env.NODE_ENV === "development") {
        console.log(`Subscribed to incoming local-order alerts for user ${userId}.`);
      }
    });
    ownerChannel.error((error: unknown) => {
      console.error("Could not subscribe to incoming local-order alerts:", error);
    });
    ownerChannel.listen(".p2p-local-order.created", handleIncomingOrder);
    userChannel.listen(".p2p-orders-list.updated", handleIncomingOrder);
    return () => {
      active = false;
      window.clearInterval(pendingPoll);
      ownerChannel.stopListening(".p2p-local-order.created", handleIncomingOrder);
      userChannel.stopListening(".p2p-orders-list.updated", handleIncomingOrder);
      echo.leave(ownerChannelName);
    };
  }, [userId, isMerchantPanel]);

  const openOrderDetails = (order: IncomingLocalOrder) => {
    // Do not reveal another queued prompt while the details page is loading.
    dismissedOrderIds.current.add(order.id);
    setOrders([]);
    setBusy(false);

    const adType = order.ad_create_type ?? order.p2p_ad?.ad_create_type;
    if (adType === "merchant") {
      const view = order.type === "buy" ? "sell" : "p2p";
      router.push(`/dashboard/merchant/ads/${view}/?trade_id=${order.id}`);
      return;
    }
    const view = order.type === "buy" ? "sell-view" : "buy-view";
    router.push(`/dashboard/local-buy-sell/my-orders/${view}?trade_id=${order.id}`);
  };

  const copyOrderId = async (orderId: string) => {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopiedOrderId(true);
      window.setTimeout(() => setCopiedOrderId(false), 1200);
    } catch {
      // Clipboard access is optional; the order ID remains visible to copy manually.
    }
  };

  const handleStatus = async (status: 2 | 3) => {
    const currentOrder = orders[0];
    if (!currentOrder || busy || (status === 2 && approvalTimer.expired)) return;

    setBusy(true);
    try {
      await updateTradeStatus(currentOrder.id, status);
      toast.success(status === 2 ? "Order accepted." : "Order cancelled.");
      openOrderDetails(currentOrder);
    } catch (error) {
      console.error(`Failed to ${status === 2 ? "accept" : "cancel"} incoming order ${currentOrder.id}:`, error);
      toast.error(
        isRecord(error) &&
          isRecord(error.response) &&
          isRecord(error.response.data) &&
          typeof error.response.data.message === "string"
          ? error.response.data.message
          : `Could not ${status === 2 ? "accept" : "cancel"} this order. Please try again.`
      );
      setBusy(false);
    }
  };

  const handleDismiss = () => {
    const order = orders[0];
    if (!order || busy) return;

    dismissedOrderIds.current.add(order.id);
    setOrders([]);
    setBusy(false);
  };

  const order = orders[0];
  const approvalDeadline = order?.pending_time_limit ?? null;
  const approvalTimer = useExpiryTimer(approvalDeadline, order?.status === 1);
  if (!order || !portalReady) return null;
  const isMerchantOrder = (order.ad_create_type ?? order.p2p_ad?.ad_create_type) === "merchant";
  // Merchant ads have the opposite side from the user's order direction:
  // a user sell order can be generated from a merchant Buy ad, and vice versa.
  const isMerchantBuyAd = isMerchantOrder
    ? (order.p2p_ad?.type ?? (order.type === "sell" ? "buy" : "sell")) === "buy"
    : false;
  const isMerchantSellAd = isMerchantOrder && !isMerchantBuyAd;
  if (isMerchantOrder !== isMerchantPanel) return null;

  const timeLimit = order.p2p_ad?.payment_time_limit;
  const countdown = `${String(approvalTimer.mm).padStart(2, "0")}:${String(approvalTimer.ss).padStart(2, "0")}`;

  const fiat = order.p2p_ad?.with_fiat ?? "";
  const rawAsset = order.p2p_ad?.asset ?? "USD";
  const asset = rawAsset.toUpperCase() === "USDT" ? "USD" : rawAsset;
  const orderNumber = order.order_id || `#${order.id}`;
  const paymentMethod = order.p2p_ad?.payment_method?.sell_method?.name || "Payment method";
  const baseAssetAmount = Number(order.receivable_amount ?? 0);
  const bonusAmount = Number(order.bonus_amount ?? 0);
  const feeAmount = Number(order.type === "buy" ? order.ad_fee_amount ?? 0 : order.charge_amount ?? 0);
  const adjustmentAmount = order.type === "buy" ? feeAmount : bonusAmount;
  const merchantTierBonus = Number(order.merchant_tier?.bonus_usd ?? 0);
  const merchantTierCharge = Number(order.merchant_tier?.charge_usd ?? 0);
  const merchantRateGap = Number(order.merchant_rate_gap_usd ?? 0);
  const merchantBaseUsd = baseAssetAmount - merchantRateGap;
  const merchantNetUsd = merchantBaseUsd + merchantTierBonus - merchantTierCharge;
  const merchantSell = merchantSellAmounts(baseAssetAmount, merchantRateGap, merchantTierCharge, isMerchantSellAd ? merchantTierBonus : 0);
  const localSummaryRows = localOrderSummaryRows({
    side: order.type === "buy" ? "sell" : "buy",
    fiat,
    asset,
    fiatAmount: Number(order.payable_amount ?? 0),
    assetAmount: baseAssetAmount,
    price: Number(order.user_price ?? 0),
    priceLabel: order.user_price_label,
    bonusAmount,
    bonusPercent: order.bonus_percent == null ? null : Number(order.bonus_percent),
    feeAmount,
    feePercent: Number(order.charge_percent ?? 0),
    prepaidFee: order.type === "buy",
  });
  const summaryRows: LocalOrderSummaryRow[] = isMerchantBuyAd ? [
    { label: "Currency", value: fiat || "—", icon: "fa-coins" },
    { label: `Merchant Rate (1 ${asset})`, value: `${formatAmount(Number(order.user_price ?? 0), fiat)}`, icon: "fa-arrow-trend-up" },
    { label: YOU_PAY_LABEL, value: formatAmount(Number(order.payable_amount ?? 0), fiat), icon: "fa-layer-group" },
    { label: "Amount USD", value: `+ ${formatAmount(merchantBaseUsd, asset)}`, icon: "fa-wallet", tone: "positive" },
    { label: `Buy Commission${order.merchant_tier?.bonus_percent == null ? "" : ` (${Number(order.merchant_tier.bonus_percent).toFixed(2)}%)`}`, value: `+ ${formatAmount(merchantTierBonus, asset)}`, icon: "fa-gift", tone: "positive" },
    { label: `Platform Charge${order.merchant_tier?.charge_percent == null ? "" : ` (${Number(order.merchant_tier.charge_percent).toFixed(2)}%)`}`, value: `- ${formatAmount(merchantTierCharge, asset)}`, icon: "fa-percent", tone: "negative" },
    { label: "Total Receive USD", value: `+ ${formatAmount(merchantNetUsd, asset)}`, icon: "fa-coins", tone: "positive", total: true },
  ] : isMerchantSellAd ? [
    { label: "Currency", value: fiat || "—", icon: "fa-coins" },
    { label: `Merchant Rate (1 ${asset})`, value: formatAmount(Number(order.user_price ?? 0), fiat), icon: "fa-arrow-trend-up" },
    { label: YOU_RECEIVE_LABEL, value: `+ ${formatAmount(Number(order.payable_amount ?? 0), fiat)}`, icon: "fa-layer-group", tone: "received" },
    { label: "Sell Amount", value: `- ${formatAmount(merchantSell.sellAmount, asset)}`, icon: "fa-layer-group", tone: "negative" },
    ...(merchantTierBonus > 0 ? [{ label: `Sell Commission${order.merchant_tier?.bonus_percent == null ? "" : ` (${Number(order.merchant_tier.bonus_percent).toFixed(2)}%)`}`, value: `+ ${formatAmount(merchantTierBonus, asset)}`, icon: "fa-gift", tone: "positive" as const }] : []),
    { label: `Platform Charge${order.merchant_tier?.charge_percent == null ? "" : ` (${Number(order.merchant_tier.charge_percent).toFixed(2)}%)`}`, value: `- ${formatAmount(merchantSell.charge, asset)}`, icon: "fa-percent", tone: "negative" },
    { label: `Total Sell (${asset})`, value: `- ${formatAmount(merchantSell.netTotal, asset)}`, icon: "fa-hand-holding-dollar", tone: "received", total: true },
  ] : localSummaryRows;
  const creator = [order.client, order.customer].find(
    party => Number(party?.id) === Number(order.created_by)
  );
  const action = order.type === "buy" ? "Seller Request Accept" : "Buyer Request Accept";

  return createPortal((
    <div className={styles.overlay}>
      <section
        className={`${styles.modal} ${isMerchantOrder ? styles.merchantOrder : ""} ${order.type === "buy" ? styles.buyOrder : styles.sellOrder} ${isMerchantOrder ? (isMerchantBuyAd ? styles.merchantBuyOrder : styles.merchantSellOrder) : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="incoming-local-order-title"
      >
        <button
          type="button"
          className={styles.closeButton}
          onClick={handleDismiss}
          disabled={busy}
          aria-label="Close incoming order notification"
          title="Close"
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
        <header className={styles.header}>
          <div className={styles.icon} aria-hidden="true">
            <i className={`fa-solid ${order.type === "buy" ? "fa-download" : "fa-cart-shopping"}`} />
            <span className={styles.iconPulse} />
          </div>
          <div className={styles.headerCopy}>
            <h2 id="incoming-local-order-title">{action}</h2>
            {/* <p className={styles.subtitle}>
              {creator?.name || "A user"} placed an order on your local ad.
            </p> */}
          </div>
        </header>

        <div className={`${styles.totalBanner} ${styles.amountBanner} ${order.type === "buy" ? styles.receivedTotalBanner : styles.payTotalBanner}`}>
          <span className={styles.totalIcon}><i className={`fa-solid ${order.type === "buy" ? "fa-hand-holding-dollar" : "fa-sack-dollar"}`} aria-hidden="true" /></span>
          <span className={`${styles.amountLabel} py-2`}>
            {order.type === "buy" ? YOU_RECEIVE_LABEL : YOU_PAY_LABEL}
          </span>
          <div className={styles.amountValueGroup}>
            <strong className="pb-3">{formatAmount(order.payable_amount, fiat)}</strong>
            <small>
              {isMerchantSellAd ? "Sell Amount: " : order.type === "buy" ? "Sell USD: " : "You Will Receive: "}
              <b>{formatAmount(isMerchantBuyAd ? merchantNetUsd : isMerchantSellAd ? merchantSell.netTotal : baseAssetAmount + adjustmentAmount, "USD")}</b>
            </small>
          </div>
        </div>

        <details key={order.id} className={styles.orderSummary} aria-label="Order summary">
          <summary className={styles.summaryHeading}>
            <strong><i className="fa-solid fa-clipboard-list" aria-hidden="true" />Order Summary</strong>
            <i className="fa-solid fa-chevron-down" aria-hidden="true" />
          </summary>
          <div className={styles.summaryRows}>
            <div className={styles.summaryRow}>
              <span><i className="fa-solid fa-hashtag" aria-hidden="true" />Order ID</span>
              <strong className={styles.orderIdValue}>
                {orderNumber}
                <button
                  type="button"
                  className={styles.copyButton}
                  onClick={() => void copyOrderId(orderNumber)}
                  aria-label="Copy order ID"
                  title="Copy order ID"
                >
                  <i className={`fa-regular ${copiedOrderId ? "fa-circle-check" : "fa-copy"}`} aria-hidden="true" />
                </button>
              </strong>
            </div>
            <div className={styles.summaryRow}>
              <span><i className="fa-solid fa-credit-card" aria-hidden="true" />Payment Method</span>
              <strong>{paymentMethod || "—"}</strong>
            </div>
            {summaryRows.map(row => (
              <div className={`${styles.summaryRow} ${row.total ? styles.summaryTotal : ""} ${isMerchantSellAd && row.label.startsWith("Sell Commission (") ? styles.sellBonusRow : ""} ${row.label === YOU_PAY_LABEL ? styles.summaryPay : row.label === YOU_RECEIVE_LABEL ? styles.summaryReceive : ""} ${isMerchantOrder && !row.total && row.value.trimStart().startsWith("+") ? styles.p2pPositiveAmount : ""}`} key={row.label}>
                <span><i className={`fa-solid ${row.icon}`} aria-hidden="true" />{row.label === "Total You Will Receive" ? "Total Receive USD" : row.label}</span>
                <strong className={row.total ? styles.summaryTotalValue : row.label === YOU_RECEIVE_LABEL || row.tone === "received" ? styles.receivedValue : row.tone === "negative" ? styles.feeValue : row.tone === "positive" ? styles.bonusValue : undefined}>{row.value}</strong>
              </div>
            ))}
          </div>
        </details>
        
        {/* <div className={styles.totalBanner}>
          <span className={styles.totalIcon}><i className="fa-solid fa-hand-holding-dollar" aria-hidden="true" /></span>
          <span className="fw-bold">{totalAssetLabel}</span>
          <strong>{order.type === "buy" ? "- " : "+"} {formatAmount(baseAssetAmount+adjustmentAmount, asset)}</strong>
        </div> */}

        <div className={styles.paymentSection}>
          <div className={styles.paymentCard}>
            <span className={styles.paymentIcon}><i className="fa-solid fa-credit-card" aria-hidden="true" /></span>
            <div>
              <strong>{paymentMethod}</strong>
              <small>{fiat || "Local currency"} payment details</small>
            </div>
          </div>
          <div className={styles.timeLimit}>
            <i className="fa-solid fa-hourglass-half" aria-hidden="true" />
            <span>Order Time</span>
            <strong role={approvalDeadline ? "timer" : undefined} aria-live={approvalDeadline ? "off" : undefined}>
              {approvalDeadline ? countdown : timeLimit ? `${timeLimit} Min` : "—"}
            </strong>
          </div>
        </div>

        {orders.length > 1 && (
          <p className={styles.queueNote}>
            <i className="fa-solid fa-layer-group" /> {orders.length - 1} more request{orders.length - 1 === 1 ? "" : "s"} waiting
          </p>
        )}

        <div className={styles.actions}>
          <button type="button" className={`${styles.button} ${styles.cancel}`} disabled={busy} onClick={() => void handleStatus(3)}>
            <i className="fa-solid fa-xmark" />
            Cancel Request
          </button>
          <button type="button" className={`${styles.button} ${styles.accept}`} disabled={busy || approvalTimer.expired} aria-busy={busy} onClick={() => void handleStatus(2)}>
            <i className={busy ? "fa-solid fa-spinner fa-spin" : approvalTimer.expired ? "fa-solid fa-hourglass-end" : "fa-solid fa-check"} aria-hidden="true" />
            {busy ? "Processing…" : approvalTimer.expired ? "Time Expired" : "Accept Request"}
          </button>
        </div>
      </section>
    </div>
  ), document.body);
}
