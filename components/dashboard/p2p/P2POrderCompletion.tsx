"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import CompletionCelebration from "./CompletionCelebration";
import FeedbackBox from "@/app/dashboard/local-buy-sell/my-orders/buy-view/FeedbackBox";
import { getCompletionThemeSide } from "./p2pOrderDisplay";
import type { LocalOrderSummaryRow } from "@/app/dashboard/local-buy-sell/localOrderSummary";
import { merchantSellAmounts, userSellAmounts } from "@/utils/merchantSellAmounts";

type Props = { trade: any; feedbackRedirectTo?: string };

const money = (value: number) => (Number.isFinite(value) ? value : 0).toLocaleString(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export default function P2POrderCompletion({ trade, feedbackRedirectTo = "/dashboard/orders/?tab=tab4" }: Props) {
  const { user } = useAuth();
  const [showCelebration, setShowCelebration] = useState(false);
  const [openFeedback, setOpenFeedback] = useState(false);
  const themeSide = getCompletionThemeSide(
    trade?.p2p_ad?.type,
    typeof trade?.is_ad_owner === "boolean" ? trade.is_ad_owner : undefined,
    trade?.is_client ? "sell" : "buy",
  );
  const isAdOwner = trade?.is_ad_owner === true;
  const isMerchantBuyOwner = isAdOwner && trade?.p2p_ad?.ad_create_type === "merchant" && trade?.p2p_ad?.type === "buy";
  const isMerchantSellOwner = isAdOwner && trade?.p2p_ad?.ad_create_type === "merchant" && trade?.p2p_ad?.type === "sell";
  const fiat = trade?.current_status?.with_fiat ?? trade?.p2p_ad?.with_fiat ?? "BDT";
  const fiatAmount = Number(trade?.payable_amount ?? 0);
  const assetAmount = Number(trade?.receivable_amount ?? 0);
  const price = Number(trade?.user_price ?? 0);
  const fallbackCharge = Number(trade?.charge_amount ?? 0);
  const hasSavedUserCharges = trade?.user_platform_charge_amount != null || trade?.user_sell_charge_amount != null;
  const actualPlatformCharge = isAdOwner
    ? Number(trade?.merchant_tier?.charge_usd ?? 0)
    : hasSavedUserCharges
      ? Number(trade?.user_platform_charge_amount ?? 0)
      : fallbackCharge;
  const actualSellCharge = isAdOwner
    ? Number(trade?.merchant_tier?.charge_usd ?? 0)
    : hasSavedUserCharges
      ? Number(trade?.user_platform_charge_amount ?? 0) + Number(trade?.user_sell_charge_amount ?? 0)
      : fallbackCharge;
  const bonus = isAdOwner ? Number(trade?.merchant_tier?.bonus_usd ?? 0) : Number(trade?.bonus_amount ?? 0);
  const buyBaseAmount = isMerchantBuyOwner ? Math.max(0, assetAmount - Number(trade?.merchant_rate_gap_usd ?? 0)) : assetAmount;
  const merchantSell = isMerchantSellOwner
    ? merchantSellAmounts(assetAmount, Number(trade?.merchant_rate_gap_usd ?? 0), Number(trade?.merchant_tier?.charge_usd ?? 0), bonus)
    : null;
  const userSell = !isAdOwner && trade?.user_sell_charge_amount != null && trade?.user_platform_charge_amount != null
    ? userSellAmounts(assetAmount, Number(trade.user_sell_charge_amount), Number(trade.user_platform_charge_amount))
    : null;
  const receivedAmount = themeSide === "sell"
    ? `${money(fiatAmount)} ${fiat}`
    : `${money(Math.max(0, buyBaseAmount + bonus - actualPlatformCharge))} USD`;
  const paidAmount = themeSide === "sell"
    ? `${money(merchantSell?.netTotal ?? userSell?.total ?? assetAmount + actualSellCharge)} USD`
    : `${money(fiatAmount)} ${fiat}`;
  const methodName = trade?.current_status?.method
    ?? trade?.p2p_ad?.payment_method?.sell_method?.name
    ?? trade?.p2p_ad?.payment_method?.method_name
    ?? "—";

  const summaryRows = useMemo<LocalOrderSummaryRow[]>(() => {
    const rows: LocalOrderSummaryRow[] = [
      { label: "Order ID", value: String(trade?.order_id || `#${trade?.id ?? "—"}`), icon: "fa-hashtag" },
      { label: "Payment Method", value: methodName, icon: "fa-credit-card" },
      { label: "Currency", value: fiat, icon: "fa-coins" },
      { label: `Market Price (1 USD)`, value: `${money(price)} ${fiat}`, icon: "fa-arrow-trend-up" },
    ];
    if (themeSide === "sell") {
      const platformPercent = isAdOwner
        ? Number(trade?.merchant_tier?.charge_percent ?? 0)
        : Number(trade?.user_platform_charge_percent ?? trade?.charge_percent ?? 0);
      const sellPercent = Number(trade?.user_sell_charge_percent ?? 0);
      rows.push(
        { label: "You Receive", value: `+ ${money(fiatAmount)} ${fiat}`, icon: "fa-layer-group", tone: "received" },
        { label: "Sell Amount", value: `- ${money(merchantSell?.sellAmount ?? assetAmount)} USD`, icon: "fa-layer-group", tone: "negative" },
        ...(hasSavedUserCharges && !isAdOwner ? [
          ...(Number(trade?.user_sell_charge_amount ?? 0) > 0 ? [{ label: `Selling Fee${sellPercent > 0 ? ` (${money(sellPercent)}%)` : ""}`, value: `- ${money(Number(trade.user_sell_charge_amount))} USD`, icon: "fa-percent", tone: "negative" as const }] : []),
          ...(Number(trade?.user_platform_charge_amount ?? 0) > 0 ? [{ label: `Platform Charge${platformPercent > 0 ? ` (${money(platformPercent)}%)` : ""}`, value: `- ${money(Number(trade.user_platform_charge_amount))} USD`, icon: "fa-percent", tone: "negative" as const }] : []),
        ] : actualSellCharge > 0 ? [{ label: `Platform Charge${platformPercent > 0 ? ` (${money(platformPercent)}%)` : ""}`, value: `- ${money(actualSellCharge)} USD`, icon: "fa-percent", tone: "negative" as const }] : []),
        ...(merchantSell && bonus > 0 ? [{ label: `Sell Commission (${money(Number(trade?.merchant_tier?.bonus_percent ?? 0))}%)`, value: `+ ${money(bonus)} USD`, icon: "fa-gift", tone: "positive" as const }] : []),
        { label: merchantSell ? "Total Sell (USD)" : "Sell Total (USD)", value: `- ${money(merchantSell?.netTotal ?? userSell?.total ?? assetAmount + actualSellCharge)} USD`, icon: "fa-hand-holding-dollar", tone: "received", total: true },
      );
    } else {
      const chargePercent = isAdOwner
        ? Number(trade?.merchant_tier?.charge_percent ?? 0)
        : Number(trade?.user_platform_charge_percent ?? trade?.charge_percent ?? 0);
      rows.push(
        { label: "You Pay", value: `${money(fiatAmount)} ${fiat}`, icon: "fa-layer-group" },
        { label: isMerchantBuyOwner ? "Amount USD" : "Received USD", value: `+ ${money(buyBaseAmount)} USD`, icon: "fa-wallet", tone: "positive" },
        { label: `Buy Commission${(isAdOwner ? trade?.merchant_tier?.bonus_percent : trade?.bonus_percent) == null ? "" : ` (${money(Number(isAdOwner ? trade?.merchant_tier?.bonus_percent : trade?.bonus_percent))}%)`}`, value: `+ ${money(bonus)} USD`, icon: "fa-gift", tone: "positive" },
        ...(actualPlatformCharge > 0 ? [{ label: `Platform Charge${chargePercent > 0 ? ` (${money(chargePercent)}%)` : ""}`, value: `- ${money(actualPlatformCharge)} USD`, icon: "fa-percent", tone: "negative" as const }] : []),
        { label: "Total Receive USD", value: `+ ${money(Math.max(0, buyBaseAmount + bonus - actualPlatformCharge))} USD`, icon: "fa-coins", tone: "positive", total: true },
      );
    }
    return rows;
  }, [trade?.order_id, trade?.id, methodName, fiat, price, themeSide, fiatAmount, assetAmount, actualSellCharge, actualPlatformCharge, bonus, buyBaseAmount, isAdOwner, isMerchantBuyOwner, merchantSell, userSell, hasSavedUserCharges, trade?.merchant_tier?.charge_percent, trade?.merchant_tier?.bonus_percent, trade?.bonus_percent, trade?.user_sell_charge_amount, trade?.user_sell_charge_percent, trade?.user_platform_charge_amount, trade?.user_platform_charge_percent, trade?.charge_percent]);

  const reviews = Array.isArray(trade?.trade_review) ? trade.trade_review : trade?.trade_review ? [trade.trade_review] : [];
  const viewerId = user?.id == null ? null : String(user.id);
  const myReview = viewerId == null ? undefined : reviews.find((review: any) => {
    const reviewerId = review?.reviewer_id ?? review?.user_id ?? review?.reviewer?.id;
    return reviewerId != null && String(reviewerId) === viewerId;
  });

  useEffect(() => {
    if (![6, 9].includes(Number(trade?.status)) || user?.id == null) return;
    setShowCelebration(!myReview);
  }, [trade?.status, user?.id, myReview]);

  if (![6, 9].includes(Number(trade?.status))) return null;

  return <>
    <CompletionCelebration
      isOpen={showCelebration}
      onClose={() => { setShowCelebration(false); setOpenFeedback(true); }}
      receivedAmount={receivedAmount}
      paidAmount={paidAmount}
      summaryRows={summaryRows}
      themeSide={themeSide}
      p2pTheme
    />
    <section className="p2pCompletedFeedback" aria-labelledby="p2p-completed-feedback-title">
      <div className="p2pCompletedFeedbackHeading">
        <div>
          <h3 id="p2p-completed-feedback-title">Feedback</h3>
          <p>{myReview ? "Your feedback for this completed trade" : "Share your experience with your trading partner"}</p>
        </div>
        {myReview && <span className={`p2pCompletedFeedbackBadge ${String(myReview.type).toLowerCase() === "negative" ? "isNegative" : "isPositive"}`}>
          <i className={`fa-regular ${String(myReview.type).toLowerCase() === "negative" ? "fa-thumbs-down" : "fa-thumbs-up"}`} aria-hidden="true" />
          {String(myReview.type ?? "Submitted").replace(/^./, (letter: string) => letter.toUpperCase())}
        </span>}
      </div>
      {myReview ? (
        <div className="p2pCompletedFeedbackReview">
          {Array.isArray(myReview.tags) && myReview.tags.length > 0 && <div className="p2pCompletedFeedbackTags">
            {myReview.tags.map((tag: string, index: number) => <span key={`${tag}-${index}`}>{tag}</span>)}
          </div>}
          <p>{String(myReview.comment ?? "").trim() || "No written comment was added."}</p>
        </div>
      ) : (
        <FeedbackBox
          tradeId={Number(trade.id)}
          buyerId={Number(trade.customer_id)}
          clientId={Number(trade.client_id)}
          initialOpen={openFeedback}
          redirectTo={feedbackRedirectTo}
          tone={themeSide}
        />
      )}
    </section>
  </>;
}
