/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "react-toastify";
import {
  getLocalAppealOrders,
  createLocalAppeal,
  type AppealOrderLookup,
} from "@/app/api/merchant";

// ─── Types ────────────────────────────────────────────────────────────────────

interface AppealTypeOption {
  key: string;
  label: string;
  description: string;
  icon: string;
}

const APPEAL_TYPES: AppealTypeOption[] = [
  {
    key: "wrong_payment",
    label: "Wrong Payment",
    description: "I have paid but sent wrong amount or extra amount.",
    icon: "fa-solid fa-credit-card",
  },
  {
    key: "payment_not_received",
    label: "Payment Not Received",
    description: "I have paid but payment not received by the merchant.",
    icon: "fa-regular fa-clock",
  },
  {
    key: "usdt_not_released",
    label: "USD Not Released",
    description: "USD was not released after payment.",
    icon: "fa-solid fa-t",
  },
  {
    key: "expired_order",
    label: "Expired Order",
    description: "Order was expired but I have already made the payment.",
    icon: "fa-regular fa-calendar-xmark",
  },
  {
    key: "account_issue",
    label: "Account / User Issue",
    description: "Facing issue with merchant account or user behavior.",
    icon: "fa-solid fa-user",
  },
  {
    key: "fraud_scam",
    label: "Fraud / Scam",
    description: "I suspect fraud or scam activity in this order.",
    icon: "fa-solid fa-triangle-exclamation",
  },
  {
    key: "other",
    label: "Other Issue",
    description: "Other issues not listed above.",
    icon: "fa-regular fa-comments",
  },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function CreateAppealPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const requestedOrder = searchParams.get("order_id") ?? searchParams.get("trade_id");
  const [orders, setOrders] = useState<AppealOrderLookup[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [orderError, setOrderError] = useState("");
  const [appealType, setAppealType] = useState<string>(APPEAL_TYPES[0].key);
  const [proofFiles, setProofFiles] = useState<File[]>([]);
  const addProofInput = useRef<HTMLInputElement>(null);
  const replacementInput = useRef<HTMLInputElement>(null);
  const replacingIndex = useRef<number | null>(null);
  const [proofPreviews, setProofPreviews] = useState<Map<File, string>>(new Map());
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const DESC_MAX = 1000;

  useEffect(() => {
    const controller = new AbortController();
    setLoadingOrders(true);
    setOrderError("");
    getLocalAppealOrders(controller.signal).then(({ data }) => {
      if (controller.signal.aborted) return;
      setOrders(data);
      const initialOrder = requestedOrder
        ? data.find(item => item.order_id === requestedOrder || String(item.id) === requestedOrder)
        : undefined;
      setSelectedOrderId(initialOrder?.order_id ?? "");
      if (requestedOrder && !initialOrder) setOrderError("The selected order is unavailable for an appeal.");
    }).catch(() => {
      if (!controller.signal.aborted) {
        setOrders([]);
        setSelectedOrderId("");
        setOrderError("Could not load running orders.");
      }
    }).finally(() => {
      if (!controller.signal.aborted) setLoadingOrders(false);
    });
    return () => controller.abort();
  }, [requestedOrder]);

  useEffect(() => {
    const previews = new Map<File, string>();
    for (const file of proofFiles) {
      if (file.type.startsWith("image/")) previews.set(file, URL.createObjectURL(file));
    }
    setProofPreviews(previews);
    return () => { for (const url of previews.values()) URL.revokeObjectURL(url); };
  }, [proofFiles]);

  const handleProofChange = (event: React.ChangeEvent<HTMLInputElement>, index: number | null = null) => {
    const added = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!added.length) return;
    if (added.some(file => !["image/jpeg", "image/png", "image/gif", "image/webp"].includes(file.type))) {
      toast.error("Choose JPG, PNG, GIF or WebP files.");
      return;
    }
    const files = index === null
      ? [...proofFiles, ...added]
      : proofFiles.map((file, position) => position === index ? added[0] : file);
    if (files.length > 5 || files.reduce((total, file) => total + file.size, 0) > 5 * 1024 * 1024) {
      toast.error("Choose up to 5 attachments, totaling 5 MB or less.");
      return;
    }
    setProofFiles(files);
  };

  const order = orders.find(item => item.order_id === selectedOrderId);
  const canSubmit = !loadingOrders && !!order?.appealable && !!appealType && proofFiles.length > 0 && !!description.trim() && !submitting;

  const handleSubmit = async () => {
    if (!canSubmit || !order) return;
    setSubmitting(true);
    try {
      await createLocalAppeal({
        order_id: order.order_id,
        type: appealType,
        description: description.trim(),
        proofs: proofFiles,
      });
      toast.success("Appeal submitted successfully. You can track its status here.");
      router.push("/dashboard/local-buy-sell/appeal-center");
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to submit appeal.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="appeal-page appeal-create-page bg-light-dark">
      <div className="container-fluid appeal-container">
        <div className="appeal-section">

          <header className="local-appeal-header bg-dark">
            <div className="local-appeal-header-main">
              <span className="local-appeal-header-icon" aria-hidden="true">
                <i className="fa-solid fa-scale-balanced" />
              </span>
              <div>
                <h1>Create New Appeal</h1>
                <p>Report an issue with a local Buy &amp; Sell order.</p>
              </div>
            </div>
            <Link className="local-appeal-back" href="/dashboard/local-buy-sell/appeal-center">
              <i className="fa-solid fa-arrow-left" aria-hidden="true" />
              Back to Dashboard
            </Link>
          </header>

          {/* =========================================
              MAIN GRID: form (left) + sidebar (right)
          ========================================== */}
          <div style={{ display: "flex", gap: 18, alignItems: "flex-start", flexWrap: "wrap" }}>

            {/* ── Left column: form ── */}
            <div style={{ flex: "1 1 560px", minWidth: 0, display: "flex", flexDirection: "column", gap: 18 }}>

              {/* Step 1: Select Order */}
              <section className="appeal-content-card bg-navy-blue p-3">
                <h4 className="appeal-content-title" style={{ marginBottom: 2 }}>1. Select Order</h4>

                <label htmlFor="appeal-order" className="local-appeal-label">Order ID / Order Number</label>
                <div className="local-appeal-select-wrap">
                  <select
                    id="appeal-order"
                    className="local-appeal-order-select bg-dark"
                    value={selectedOrderId}
                    disabled={loadingOrders || orders.length === 0 || submitting}
                    onChange={event => {
                      setSelectedOrderId(event.target.value);
                      setOrderError("");
                    }}
                  >
                    <option value="">{loadingOrders ? "Loading running orders…" : orders.length ? "Select an order" : "No running orders available"}</option>
                    {orders.map(item => <option key={item.id} value={item.order_id}>{item.order_id}</option>)}
                  </select>
                  <i className="fa-solid fa-chevron-down" aria-hidden="true" />
                </div>
                {orderError && <p className="text-warning small mt-2 mb-0" role="status">{orderError}</p>}

                {order && (
                  <div className="local-appeal-order-details bg-dark">
                    <div className="local-appeal-order-heading">
                      <i className="fa-solid fa-file-lines" aria-hidden="true" />
                      <strong>{order.order_id}</strong>
                      <span className="local-appeal-order-side" data-side={order.side}>{order.side}</span>
                    </div>
                    <dl>
                      {[
                        { label: "Amount", icon: "fa-coins", value: `${order.amount} ${order.asset}` },
                        { label: "Price", icon: "fa-tag", value: `${order.price} ${order.fiat}` },
                        { label: "Merchant", icon: "fa-user", value: order.merchant_name },
                        { label: "Date", icon: "fa-calendar-days", value: order.date },
                        { label: "Status", icon: "fa-circle-info", value: <span className="local-appeal-order-status">{order.status_text}</span> },
                      ].map(({ label, icon, value }) => (
                        <div key={label}>
                          <dt><i className={`fa-solid ${icon}`} aria-hidden="true" />{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                    <Link
                      href={`/dashboard/local-buy-sell/my-orders/${order.viewer_side === "seller" ? "sell-view" : "buy-view"}?trade_id=${order.id}`}
                      className="local-appeal-order-link"
                    >
                      <i className="fa-regular fa-eye" aria-hidden="true" />
                      View Order Details
                      <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </section>

              {/* Step 2: Select Appeal Type */}
              <section className="appeal-content-card bg-navy-blue p-3">
                <h4 className="appeal-content-title" style={{ marginBottom: 2 }}>2. Select Appeal Type</h4>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                    gap: 12,
                    marginTop: 14,
                  }}
                >
                  {APPEAL_TYPES.map((opt) => {
                    const selected = appealType === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        className="bg-dark"
                        onClick={() => setAppealType(opt.key)}
                        style={{
                          textAlign: "left",
                          borderRadius: 12,
                          padding: 14,
                          border: selected ? "1.5px solid #fbbf24" : "1px solid rgba(255,255,255,0.08)",
                          cursor: "pointer",
                          display: "flex",
                          flexDirection: "column",
                          gap: 8,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                          <span
                            className="bg-navy-blue"
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 9,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "#fbbf24",
                              fontSize: 14,
                            }}
                          >
                            <i className={opt.icon} />
                          </span>
                          <span
                            style={{
                              width: 16,
                              height: 16,
                              borderRadius: 999,
                              border: selected ? "5px solid #fbbf24" : "1.5px solid rgba(255,255,255,0.25)",
                              background: "transparent",
                              flexShrink: 0,
                            }}
                          />
                        </div>
                        <div style={{ fontSize: 13.5, fontWeight: 600, color: "#fff" }}>{opt.label}</div>
                        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", lineHeight: 1.4 }}>
                          {opt.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Step 3: Describe Your Issue */}
              <section className="appeal-content-card bg-navy-blue p-3">
                <h4 className="appeal-content-title" style={{ marginBottom: 2 }}>3. Describe Your Issue</h4>

                <div style={{ marginTop: 14 }}>
                  <label htmlFor="appeal-proof" style={{ fontSize: 13, color: "rgba(255,255,255,0.6)", display: "block", marginBottom: 6 }}>
                    <i className="fa-solid fa-file-arrow-up text-warning me-2" aria-hidden="true" />
                    Upload Payment Proof/ Other Document <span className="text-warning">*</span>
                  </label>
                  <input
                    className="local-appeal-proof bg-dark"
                    id="appeal-proof"
                    ref={addProofInput}
                    type="file"
                    multiple
                    aria-required="true"
                    disabled={submitting}
                    aria-describedby="appeal-proof-formats"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    onChange={event => handleProofChange(event)}
                  />
                  <input
                    ref={replacementInput}
                    type="file"
                    hidden
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    onChange={event => {
                      const index = replacingIndex.current;
                      replacingIndex.current = null;
                      if (index !== null) handleProofChange(event, index);
                    }}
                  />
                  <small id="appeal-proof-formats" className="local-appeal-proof-hint">JPG, PNG, GIF or WebP · Up to 5 files, 5 MB total</small>
                  {proofFiles.length > 0 && (
                    <ul className="local-appeal-proof-list">
                      {proofFiles.map((file, index) => {
                        const preview = proofPreviews.get(file);
                        return (
                          <li key={`${index}-${file.name}`}>
                            <button className="local-appeal-proof-reupload" type="button" disabled={submitting}
                              aria-label={`Re-upload ${file.name}`}
                              onClick={() => {
                                replacingIndex.current = index;
                                replacementInput.current?.click();
                              }}>
                              {preview ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={preview} alt="" />
                              ) : (
                                <i className="fa-solid fa-file-image text-warning" aria-hidden="true" />
                              )}
                              <span title={file.name}>{file.name}</span>
                            </button>
                            <button className="local-appeal-proof-remove" type="button" disabled={submitting} aria-label={`Remove ${file.name}`}
                              onClick={() => setProofFiles(files => files.filter((_, position) => position !== index))}>
                              <i className="fa-solid fa-xmark" aria-hidden="true" />
                            </button>
                          </li>
                        );
                      })}
                      {proofFiles.length < 5 && (
                        <li>
                          <button type="button" className="local-appeal-proof-add" disabled={submitting}
                            onClick={() => addProofInput.current?.click()} aria-describedby="appeal-proof-formats">
                            <i className="fa-solid fa-plus" aria-hidden="true" />
                            Add Proof
                          </button>
                        </li>
                      )}
                    </ul>
                  )}
                </div>

                <div style={{ marginTop: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <label htmlFor="appeal-description" style={{ fontSize: 13, color: "rgba(255,255,255,0.6)" }}>Detailed Description</label>
                    <span style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}>{description.length}/{DESC_MAX}</span>
                  </div>
                  <textarea
                    id="appeal-description"
                    className="bg-dark local-appeal-description"
                    value={description}
                    maxLength={DESC_MAX}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={5}
                    placeholder="Explain your issue in detail. Please mention what happened, expected and actual situation."
                    style={{
                      width: "100%",
                      marginTop: 6,
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px solid rgba(255,255,255,0.08)",
                      color: "#fff",
                      fontSize: 13,
                      resize: "vertical",
                    }}
                  />
                </div>
              </section>

              {/* Footer actions */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                <button
                  type="button"
                  className="bg-navy-blue"
                  onClick={() => router.back()}
                  style={{
                    padding: "10px 20px",
                    borderRadius: 10,
                    border: "1px solid rgba(255,255,255,0.08)",
                    color: "rgba(255,255,255,0.8)",
                    fontSize: 13,
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="local-appeal-submit"
                  onClick={handleSubmit}
                  disabled={!canSubmit}
                  style={{
                    padding: "10px 20px",
                    borderRadius: 10,
                    border: "1px solid #fbbf24",
                    color: "#201506",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: canSubmit ? "pointer" : "not-allowed",
                  }}
                >
                  {submitting ? "Submitting…" : "Submit Appeal"} <i className="fa-solid fa-arrow-right ms-1" />
                </button>
              </div>
            </div>

            {/* ── Right column: guidelines + tips (kept — image 2 only) ── */}
            <div style={{ flex: "0 1 260px", minWidth: 240, display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="appeal-content-card bg-navy-blue p-3">
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                  <i className="fa-solid fa-shield-halved" style={{ color: "#fbbf24" }} />
                  <h5 style={{ margin: 0, fontSize: 14, color: "#fff" }}>Appeal Guidelines</h5>
                </div>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
                  {[
                    "Submit only valid appeals with correct information.",
                    "Provide accurate details and payment proof.",
                    "You can track the appeal status from the Appeal Center.",
                    "You will be notified about the decision.",
                  ].map((tip, i) => (
                    <li key={i} style={{ display: "flex", gap: 8, fontSize: 12.5, color: "rgba(255,255,255,0.55)", lineHeight: 1.4 }}>
                      <i className="fa-solid fa-check" style={{ color: "#fbbf24", marginTop: 3, fontSize: 11 }} />
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="appeal-content-card bg-navy-blue p-3" style={{ textAlign: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, justifyContent: "center" }}>
                  <i className="fa-solid fa-lightbulb" style={{ color: "#f59e0b" }} />
                  <h5 style={{ margin: 0, fontSize: 14, color: "#fff" }}>Tips</h5>
                </div>
                <p style={{ fontSize: 12.5, color: "rgba(255,255,255,0.5)", lineHeight: 1.5 }}>
                  Make sure you select the correct order and issue type for faster resolution.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
