"use client";

import React, { useEffect, useState } from "react";
import FeedbackBox from "./FeedbackBox";
import CompletionCelebration from "@/components/dashboard/p2p/CompletionCelebration";
import { useAuth } from "@/hooks/useAuth";
import { getCompletedOrderAmounts, getCompletionThemeSide, getViewerOrderAmountDisplay } from "@/components/dashboard/p2p/p2pOrderDisplay";
import { localOrderSummaryRows, type LocalOrderSummaryRow } from "../../localOrderSummary";

function CopyBtn({ text, id }: { text: string; id: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <button className="p2pCopyBtn" type="button" aria-label="copy" onClick={handleCopy}>
      {copied
        ? <i className="fa-solid fa-check text-success" />
        : <i className="fa-regular fa-copy" />
      }
    </button>
  );
}

export default function OrderCompleted({ trade, from }: { trade?: any; from?: string }) {
  const [showCelebration, setShowCelebration] = useState(false);
  const [openFeedback, setOpenFeedback] = useState(false);
  const [feedback,   setFeedback]   = useState<"positive" | "negative" | null>(null);
  const [tags,       setTags]       = useState<string[]>([]);
  const [comment,    setComment]    = useState("");
  const [submitted,  setSubmitted]  = useState(false);

  // ── Derived values ─────────────────────────────────────────────────────────
  const methodName = trade?.current_status?.method ?? trade?.p2p_ad?.payment_method?.sell_method?.name ?? "—";
  const createdAt  = trade?.created_at
    ? new Date(trade.created_at).toLocaleString()
    : "—";
  const { user } = useAuth();
  useEffect(() => {
    if (user?.id == null || !trade) return;
    const reviews: any[] = Array.isArray(trade.trade_review)
      ? trade.trade_review
      : trade.trade_review
        ? [trade.trade_review]
        : [];
    const alreadyReviewed = reviews.some(review =>
      String(review.reviewer_id ?? review.user_id ?? "") === String(user.id)
    );
    setShowCelebration(!alreadyReviewed);
  }, [trade, trade?.trade_review, user?.id]);

  const vd = trade
    ? getViewerOrderAmountDisplay({
        payable_amount: trade.payable_amount,
        receivable_amount: trade.receivable_amount,
        user_price: trade.user_price,
        type: trade.type ?? "buy",
        is_client: Boolean(trade.is_client ?? Number(user?.id) === Number(trade.client_id)),
        p2p_ad: trade.p2p_ad,
      })
    : null;
  const isSeller = Boolean(trade?.is_client ?? Number(user?.id) === Number(trade?.client_id));
  const completedAmounts = trade
    ? getCompletedOrderAmounts({
        payable_amount: trade.payable_amount,
        receivable_amount: trade.receivable_amount,
        user_price: trade.user_price,
        type: trade.type ?? "buy",
        is_client: isSeller,
        p2p_ad: trade.p2p_ad,
        bonus_amount: trade.bonus_amount,
        charge_amount: trade.charge_amount,
      })
    : null;
  const asset = vd?.asset ?? "USDT";
  const orderSideLabel = trade?.type === "sell" ? "Sell" : "Buy";
  const fee = Number(trade?.charge_amount ?? 0);
  const bonus = Number(trade?.bonus_amount ?? 0);
  const summaryRows: LocalOrderSummaryRow[] = trade && vd ? [
    { label: "Order ID", value: trade.order_id || `#${trade.id}`, icon: "fa-hashtag" },
    { label: "Payment Method", value: methodName, icon: "fa-credit-card" },
    ...localOrderSummaryRows({ side: isSeller ? "sell" : "buy", fiat: vd.fiat, asset, fiatAmount: vd.fiatAmount, assetAmount: vd.cryptoAmount, price: Number(trade.user_price), priceLabel: trade.user_price_label, bonusAmount: bonus, bonusPercent: trade.bonus_percent ?? null, feeAmount: fee, feePercent: Number(trade.charge_percent ?? 0) }),
  ] : [];


  const feedbackTags = [
    "Fast transaction",
    "Polite and friendly",
    "Patient",
    "Good price",
    "Safe and trustworthy",
  ];

  const toggleTag = (tag: string) =>
    setTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);

  const handleSubmitFeedback = () => {
    if (!feedback) return;
    // TODO: call feedback API
    setSubmitted(true);
  };

  return (
    <>
      <CompletionCelebration
        isOpen={showCelebration}
        receivedAmount={completedAmounts?.receivedAmount}
        paidAmount={completedAmounts?.paidAmount}
        summaryRows={summaryRows}
        themeSide={getCompletionThemeSide(trade?.p2p_ad?.type, trade?.is_ad_owner, isSeller ? "sell" : "buy")}
        onClose={() => {
          setShowCelebration(false);
          setOpenFeedback(true);
        }}
      />
      {/* <div className="p2pStepWrap">
        <div className="p2pStepRow">
          <div className="p2pStepContent">
            <div className="p2pCard p-0">

              <div className="p2pCardRow px-3 bg-dark rounded-top-3">
                <div className="p2pCardValue green">
                  {orderSideLabel} <span className="text-light">{asset}</span>
                </div>
              </div>

              {vd?.detailRows.map((row, i) => (
                <div key={`${row.label}-${i}`} className="p2pCardRow px-3">
                  <div className="p2pCardLabel">{row.label}</div>
                  <div className={`p2pCardValue ${i === 0 ? "green" : ""}`}>
                    {row.value}
                    <CopyBtn text={row.copyText} id={`completed_row_${i}`} />
                  </div>
                </div>
              ))}

              <div className="p2pCardRow px-3 border-top border-dark-light">
                <div className="p2pCardLabel">Time Created</div>
                <div className="p2pCardValue">{createdAt}</div>
              </div>

              <div className="p2pCardRow px-3">
                <div className="p2pCardLabel">Payment Method</div>
                <div className="p2pCardValue">{methodName}</div>
              </div>

            </div>
          </div>
        </div>
      </div> */}

      {/* ── Feedback / reviews — only after order is fully completed (status 9) for buyer & seller ── */}
            {trade?.status === 9 && (() => {
              const currentUserId = user?.id; // from your auth context/hook
      
              const reviews: any[] = Array.isArray(trade.trade_review)
                ? trade.trade_review
                : trade.trade_review
                  ? [trade.trade_review]
                  : [];
      
              // Parse tags helper
              const parseTags = (raw: any): string[] => {
                if (!raw) return [];
                if (typeof raw === "string") {
                  try { return JSON.parse(raw); } catch { return []; }
                }
                return Array.isArray(raw) ? raw : [];
              };
      
              // Has the current user already submitted?
              const myReview = reviews.find(
                (r) => r.reviewer_id === currentUserId || r.user_id === currentUserId
              );
      
              // All reviews to display (both client & customer)
              const hasAnyReview = reviews.length > 0;
      
              return (
                <div className="mt-3">
      
                  {/* ── Show all submitted reviews (visible to both) ── */}
                  {hasAnyReview && (
                    <div className="bg-dark p-3 rounded-3 mb-3">
                      <h6 className="text-lg fw-6 mb-1">Reviews</h6>
                      <p className="text-white-50 text-sm mb-3">Feedback from trade parties</p>
      
                      <div className="d-flex flex-column gap-3">
                        {reviews.map((review) => {
                          const tags = parseTags(review.tags);
                          const isPositive = review.type === "positive";
                          const reviewerId = review.reviewer_id ?? review.user_id;
                          const isMe = reviewerId === currentUserId;
                          const isClient = reviewerId === trade.client_id;
      
                          return (
                            <div
                              key={review.id}
                              className="rounded-3 p-3"
                              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
                            >
                              {/* Review header */}
                              <div className="d-flex align-items-center justify-content-between mb-2">
                                <div className="d-flex align-items-center gap-2">
                                  <span className="text-sm fw-6 text-white">
                                    {isClient ? "Client" : "Customer"}
                                    {isMe && (
                                      <span className="text-white-50 fw-normal ms-1">(You)</span>
                                    )}
                                  </span>
                                </div>
                                <span
                                  className={`badge rounded-pill px-3 py-1 text-sm ${
                                    isPositive ? "bg-success" : "bg-danger"
                                  }`}
                                >
                                  {isPositive
                                    ? <><i className="fa-solid fa-thumbs-up me-1" />Positive</>
                                    : <><i className="fa-solid fa-thumbs-down me-1" />Negative</>
                                  }
                                </span>
                              </div>
      
                              {/* Tags */}
                              {tags.length > 0 && (
                                <div className="d-flex flex-wrap gap-2 mb-2">
                                  {tags.map((tag: string, i: number) => (
                                    <span
                                      key={`${tag}-${i}`}
                                      className="btn--secondary py-1 px-3 rounded-2 text-sm"
                                      style={{ cursor: "default", opacity: 0.85 }}
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              )}
      
                              {/* Comment */}
                              {review.comment && (
                                <div
                                  className="text-sm text-white-50 mt-1"
                                  style={{ lineHeight: "1.6", whiteSpace: "pre-wrap" }}
                                >
                                  {review.comment}
                                </div>
                              )}
      
                              {/* Timestamp */}
                              <p className="mb-0 mt-2" style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
                                {new Date(review.created_at).toLocaleDateString("en-US", {
                                  year: "numeric", month: "short", day: "numeric",
                                  hour: "2-digit", minute: "2-digit",
                                })}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
      
                  {/* ── Feedback form — only if current user hasn't reviewed yet ── */}
                  {!myReview ? (
                    <FeedbackBox
                      tradeId={trade.id}
                      buyerId={trade.customer_id}
                      clientId={trade.client_id}
                      from={from}
                      initialOpen={openFeedback}
                    />
                  ) : (
                    <div className="bg-dark p-3 rounded-3 text-center">
                      <i className="fa-solid fa-circle-check text-success mb-2" style={{ fontSize: 22 }} />
                      <p className="text-white-50 text-sm mb-0">You have already submitted your review.</p>
                    </div>
                  )}
      
                </div>
              );
            })()}
    </>
  );
}
