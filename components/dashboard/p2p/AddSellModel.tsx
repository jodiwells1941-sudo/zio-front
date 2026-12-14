"use client";

import { walletSettingsDataApi } from "@/app/api/auth";
import { getUserPaymentMethods, updateUserPaymentMethod } from "@/app/api/common";
import { getBonusFeesSettings } from "@/app/api/merchant";
import { formatMerchantAdLimits, getEffectiveOrderMaximum, P2pAdsData } from "@/app/api/p2padsapi";
import { generateTrade } from "@/app/api/trade";
import PaymentModal from "@/components/dashboard/p2pProfile/Paymentmodal";
import PaymentMethodLabel, { getAdPaymentMethods, paymentMethodMatches } from "@/components/dashboard/ads/PaymentMethodLabel";
import paymentStyles from "@/components/dashboard/ads/CheckoutPaymentMethods.module.css";
import type { PaymentFormData, UserPaymentMethod } from "@/types/P2PProfileTypes";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { fiatToAssetAmount, userSellAmounts } from "@/utils/merchantSellAmounts";

// ─── Types ────────────────────────────────────────────────────────────────────

type Props = {
  onClose: () => void;
  ad: P2pAdsData;
  selectedPaymentMethod?: string;
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function AddSellModel({ onClose, ad, selectedPaymentMethod }: Props) {
  const router = useRouter();
  const marketPrice = Number(ad.market_price ?? ad.fixed_price);

  const adMethods = getAdPaymentMethods(ad);
  const orderMaximum = getEffectiveOrderMaximum(ad);
  const [amountSource, setAmountSource] = useState<'fiat' | 'asset'>('asset');
  const [sellAmount,   setSellAmount]   = useState('');
  const [receiveAmt,   setReceiveAmt]   = useState('');
  const [errors,       setErrors]       = useState<{ paymentMethodId?: string }>({});
  const [paymentMethodId, setPaymentMethodId] = useState<number>(0);
  const [submitting,   setSubmitting]   = useState(false);
  const [methods,        setMethods]        = useState<UserPaymentMethod[]>([]);
  const [loadingMethods, setLoadingMethods] = useState(false);
  const [editingMethod, setEditingMethod] = useState<UserPaymentMethod | null>(null);
  const [charge, setCharge] = useState(0);
  const [platformCharge, setPlatformCharge] = useState(0);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);

  const loadMethods = useCallback(async () => {
    setLoadingMethods(true);
    try {
      const res = await getUserPaymentMethods();
      setMethods(res?.data ?? []);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? e?.message ?? 'Failed to load payment methods.');
    } finally {
      setLoadingMethods(false);
    }
  }, []);
  
  useEffect(() => { loadMethods(); }, [loadMethods]);

  useEffect(() => {
    let active = true;
    const applyBalance = (value: unknown) => {
      if (!active || value == null) return;
      const amount = Number(value);
      if (Number.isFinite(amount)) setWalletBalance(amount);
    };
    const fetchWalletSettings = async () => {
      try {
        const res = await walletSettingsDataApi();
        applyBalance(res?.data?.wallet?.amount);
      } catch (error) {
        console.error("Failed to load wallet settings:", error);
      }
    };

    void fetchWalletSettings();
    const poll = window.setInterval(() => {
      if (document.visibilityState !== "hidden") void fetchWalletSettings();
    }, 15000);
    const onWalletBalanceChanged = (event: Event) => {
      applyBalance((event as CustomEvent<{ amount?: number }>).detail?.amount);
    };
    window.addEventListener("focus", fetchWalletSettings);
    window.addEventListener("walletBalanceChanged", onWalletBalanceChanged);
    return () => {
      active = false;
      window.clearInterval(poll);
      window.removeEventListener("focus", fetchWalletSettings);
      window.removeEventListener("walletBalanceChanged", onWalletBalanceChanged);
    };
  }, []);

  // Close on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !editingMethod) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, editingMethod]);

  useEffect(() => {
    const loadBonusFees = async () => {
      try {
        const res = await getBonusFeesSettings();
        const settings = res?.data;

        if (ad.type === 'buy') {
          setCharge(Number(settings?.user_sell_charge ?? 0));
          setPlatformCharge(Number(settings?.user_platform_sell_charge ?? settings?.user_platform_charge ?? 0));
        } else {
          setCharge(0);
          setPlatformCharge(0);
        }
      } catch (error) {
        console.error('Failed to load bonus & fees settings:', error);
        setCharge(0);
        setPlatformCharge(0);
      }
    };

    if (ad?.type) {
      loadBonusFees();
    }
  }, [ad]);

  const handleAll = () => {
    setAmountSource('asset');
    setSellAmount(String(orderMaximum));
    setReceiveAmt((orderMaximum * marketPrice).toFixed(2));
  };
  const selectedMethod = methods.find(method => method.id === paymentMethodId);
  const handleEditMethod = async (data: PaymentFormData) => {
    if (!editingMethod) return;
    try {
      await updateUserPaymentMethod(editingMethod.id, data);
      await loadMethods();
      setEditingMethod(null);
      toast.success("Payment method updated successfully.");
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? error?.message ?? "Could not update payment method.");
    }
  };
  const availableMethods = ad.payment_methods?.length ? methods.filter(method =>
    method.is_active && method.currency_name?.toUpperCase() === ad.with_fiat.toUpperCase()
    && adMethods.some(offered => offered.sell_method_id === method.sell_method_id)
    && paymentMethodMatches(method, selectedPaymentMethod)
  ) : methods.filter(method => paymentMethodMatches(method, selectedPaymentMethod));

  useEffect(() => {
    if (!selectedPaymentMethod || loadingMethods || paymentMethodId) return;
    const match = availableMethods[0];
    if (match) setPaymentMethodId(match.id);
  }, [selectedPaymentMethod, loadingMethods, availableMethods, paymentMethodId]);

  // ─── Fee & net receivable calculation ───────────────────────────────────────

  const sellValue = Math.round((amountSource === 'fiat'
    ? (Number(receiveAmt) > 0 && marketPrice > 0 ? fiatToAssetAmount(Number(receiveAmt), marketPrice) : 0)
    : Number(sellAmount)) * 1e8) / 1e8 || 0;
  const grossReceive = sellValue * marketPrice;
  const feeDeducted = useMemo(() => sellValue * charge / 100, [sellValue, charge]);
  const platformFee = useMemo(() => sellValue * platformCharge / 100, [sellValue, platformCharge]);
  const walletDebit = userSellAmounts(sellValue, feeDeducted, platformFee).total;

  const sellerName   = ad.merchant.full_name          ?? 'Unknown';
  const sellerAvatar = ad.merchant.avatar         ?? '';
  // ─── Submit ────────────────────────────────────────────────────────────────

  const handleSell = async () => {
    const cryptoQty = sellValue;

    if (!availableMethods.some(method => method.id === paymentMethodId)) {
      setErrors({ paymentMethodId: 'Please select a payment method.' });
      toast.error('Please select a payment method.');
      return;
    } else {
      setErrors({});
    }

    if (isNaN(cryptoQty) || cryptoQty <= 0) {
      toast.error("Please enter a valid amount.");
      return;
    }

    if (cryptoQty < ad.order_limit_min || cryptoQty > orderMaximum) {
      toast.error(
        `Amount must be between ${ad.order_limit_min} and ${orderMaximum} ${ad.asset}`,
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await generateTrade({
        type: 'sell',
        user_sell_method_id: ad.id,   // p2p_ad_id — backend validates against p2_p_ads table
        amount: cryptoQty,
        payment_method_id: paymentMethodId,
      });

      const tradeId = res?.data?.trade_id;
      if (!tradeId) throw new Error("No trade ID returned.");

      toast.success("Sell trade created successfully!");
      onClose();
      router.push(`/dashboard/wallet/sell?trade_id=${tradeId}`);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? e?.message ?? "Failed to create trade.");
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="rt-modal-overlay overflow-auto mb-5 mb-md-0" role="dialog" aria-modal="true">
      <button className="rt-modal-backdrop" type="button" onClick={onClose} aria-label="Close" />

      <div className="rt-modal p2pSellCheckout bg-dark overflow-auto mt-200 mt-md-0">
        <div className="rt-modal-head">
          <div className="p2pSellTitle"><span className="p2pSellTitleIcon"><i className="fa-solid fa-right-left" aria-hidden="true" /></span><div><h6 className="rt-modal-title">Sell {ad.asset}</h6><small>Create a sell order to trade USD for {ad.with_fiat}</small></div></div>
          <button type="button" className="rt-modal-x" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="rt-modal-body">
          <div className="bodyWrap">

            {/* ── LEFT PANEL ── */}
            <div className="left order-2 order-md-1">
              <div className="leftHeader">
                <div className="avatar">
                  {sellerAvatar
                    ? <img src={sellerAvatar} width={32} height={32} className="rounded-circle" alt="avatar" />
                    : sellerName.charAt(0).toUpperCase()
                  }
                </div>
                <div className="userBlock">
                  <div className="userTop">
                    <span className="userName">{sellerName}</span>
                    <span className="badgeDot" title="verified" />
                  </div>
                  <div className="userMeta">
                    <span className="text-xs text-secondary">Verified Merchant</span>
                  </div>
                </div>
              </div>

              <div className="stats">
                <div className="d-flex align-items-center justify-content-between">
                  <span className="text-white-50 text-lg"><i className="fa-regular fa-clock" aria-hidden="true" /> Payment Time Limit</span>
                  <span className="val">{ad.payment_time_limit} min</span>
                </div>
                <div className="d-flex align-items-center justify-content-between">
                  <span className="text-white-50 text-lg"><i className="fa-solid fa-layer-group" aria-hidden="true" /> Available</span>
                  <span className="val">{Number(ad.total_amount).toFixed(2)} {ad.asset}</span>
                </div>
                <div className="d-flex align-items-center justify-content-between">
                  <span className="text-white-50 text-lg"><i className="fa-solid fa-tag" aria-hidden="true" /> Price Type</span>
                  <span className="val">{ad.price_type === 'fixed' ? 'Fixed' : 'Floating'}</span>
                </div>
                {charge > 0 && (
                  <div className="d-flex align-items-center justify-content-between">
                    <span className="text-white-50 text-lg"><i className="fa-solid fa-percent" aria-hidden="true" /> Selling Fee</span>
                    <span className="val text-danger">{charge}%</span>
                  </div>
                )}
                {platformCharge > 0 && <div className="d-flex align-items-center justify-content-between"><span className="text-white-50 text-lg"><i className="fa-solid fa-layer-group" aria-hidden="true" /> Platform Charge</span><span className="val text-danger">{platformCharge}%</span></div>}
              </div>

              {ad.remarks && (
                <div className="termsBox">
                  <div className="termsTitle"><i className="fa-solid fa-circle-info" aria-hidden="true" /> Advertiser&apos;s Terms</div>
                  <div className="termsText">{ad.remarks}</div>
                </div>
              )}

              {/* Mobile footer */}
              <div className="footerBtns d-md-none mt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-pill border px-4 border-danger text-white py-2 d-flex align-items-center justify-content-center"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="bg-danger rounded-pill py-2 text-sm d-flex align-items-center justify-content-center w-100"
                  onClick={handleSell}
                  disabled={submitting}
                >
                  {submitting ? 'Processing...' : `Sell ${ad.asset}`}
                </button>
              </div>
            </div>

            {/* ── RIGHT PANEL ── */}
            <div className="right order-1 order-md-2">
              <div className="priceLine">
                <span className="priceLabel"><i className="fa-solid fa-coins" aria-hidden="true" /> Price:</span>
                <span className="priceValue text-danger">{marketPrice.toFixed(2)} {ad.with_fiat}</span>
                <button className="refreshBtn text-center px-1" type="button" aria-label="refresh">↻</button>
              </div>

              {/* You Sell */}
              <div className="card">
                <div className="d-flex justify-content-between align-items-center">
                  <div className="apr">Sell Amount</div>
                  <small className="text-sm text-white-50">
                    Available: <span className="text-warning">{walletBalance === null ? "—" : walletBalance.toFixed(2)} {ad.asset}</span>
                  </small>
                </div>
                <div className="inputWrap">
                  <input
                    type="number"
                    className="input text-light placeholder-texr-color"
                    placeholder="0.00"
                    value={receiveAmt}
                    onChange={e => {
                      setAmountSource('fiat');
                      setReceiveAmt(e.target.value);
                      setSellAmount(marketPrice > 0 && Number(e.target.value) > 0 ? fiatToAssetAmount(Number(e.target.value), marketPrice).toFixed(8) : "");
                    }}
                    aria-label="Sell Amount"
                  />
                  <div className="inputRight">
                    <button className="allBtn" type="button" onClick={handleAll}>All</button>
                    <span className="currency">৳</span>
                    <span className="ccyText">{ad.with_fiat}</span>
                  </div>
                </div>
                <div className="p2pOrderLimits d-flex align-items-center justify-content-between gap-2 pt-1">
                  {charge > 0 && (
                    <div className="text-sm fw-5 text-warning pt-1">
                      Selling Fees Charge {charge}%
                    </div>
                  )}
                  <div>
                    <span className="text-white-50 me-1" style={{ fontSize: 9, lineHeight: 1.2 }}>Limits: </span>
                    <span className="text-info" style={{ fontSize: 9, lineHeight: 1.2 }}> {formatMerchantAdLimits(ad)}</span>
                  </div>
                </div>

              </div>

              {/* You Receive */}
              <div className="card">
                <div className="apr">Sell Total USD</div>
                <div className="inputWrap">
                  <input
                    type="number"
                    className="input text-light placeholder-texr-color"
                    value={receiveAmt ? walletDebit.toFixed(2) : ""}
                    readOnly
                    placeholder="0.00"
                    aria-label="Sell Total USD"
                  />
                  <div className="inputRight">
                    <span className="currency"><i className="fa-solid fa-coins iconWhite" /></span>
                    <span className="ccyText">{ad.asset}</span>
                  </div>
                </div>

                {/* Net receivable breakdown */}
                {(charge > 0 || platformCharge > 0) && grossReceive > 0 && (
                  <div className="netBreakdown mt-3 pt-3">
                    <div className="d-flex align-items-center justify-content-between text-sm">
                      <span className="text-white-50">Gross Amount</span>
                      <span className="text-light">{ad.with_fiat} {grossReceive.toFixed(2)}</span>
                    </div>
                    <div className="d-flex align-items-center justify-content-between text-sm my-2">
                      <span className="text-white-50">Sell Charge ({charge}%)</span>
                      <span className="text-danger">+ {feeDeducted.toFixed(2)} {ad.asset}</span>
                    </div>
                    <div className="d-flex align-items-center justify-content-between text-sm my-2"><span className="text-white-50">Platform Charge ({platformCharge}%)</span><span className="text-danger">+ {platformFee.toFixed(2)} {ad.asset}</span></div>
                    <div className="d-flex align-items-center justify-content-between mt-2 pt-2 netTotalRow">
                      <span className="fw-6 text-light">Sell Total USD</span>
                      <span className="fw-6 netTotalValue">{walletDebit.toFixed(2)} {ad.asset}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className={`${paymentStyles.section} ${paymentStyles.sell}`}>
                <div className={paymentStyles.heading}>
                  <span>Payment Method</span>
                </div>
                <div className={paymentStyles.options} role="group" aria-label="Choose one payment method">
                  {availableMethods.map(method => (
                    <button type="button" key={method.id} className={paymentStyles.option}
                      aria-pressed={paymentMethodId === method.id}
                      onClick={() => {
                        setPaymentMethodId(method.id);
                        setErrors({});
                      }}>
                      <PaymentMethodLabel method={method} />
                      {paymentMethodId === method.id && <i className="fa-solid fa-check" aria-hidden="true" />}
                    </button>
                  ))}
                  {!availableMethods.length && <small className={paymentStyles.empty}>{loadingMethods ? 'Loading…' : 'Add a receiving method accepted by this ad.'}</small>}
                </div>
                {selectedMethod && (
                  <div className="p2pSelectedMethodDetails">
                    <div className="p2pSelectedMethodHeader"><strong>{selectedMethod.method_name || selectedMethod.sell_method?.name}</strong><button type="button" onClick={() => setEditingMethod(selectedMethod)} aria-label={`Edit ${selectedMethod.method_name || selectedMethod.sell_method?.name}`}><i className="fa-solid fa-pen" aria-hidden="true" /> Edit</button></div>
                    {selectedMethod.fields?.map(field => (selectedMethod.field_values?.[field.key] || (selectedMethod as unknown as Record<string, string>)[field.key]) ? (
                      <div key={field.key}><span>{field.label}</span><b>{selectedMethod.field_values?.[field.key] || (selectedMethod as unknown as Record<string, string>)[field.key]}</b></div>
                    ) : null)}
                  </div>
                )}
                {!loadingMethods && !availableMethods.length && adMethods.length > 0 && (
                  <div className={paymentStyles.accepted}>
                    {adMethods.map(method => <PaymentMethodLabel key={method.id} method={method} />)}
                  </div>
                )}
                {errors.paymentMethodId && (
                  <div className="invalid-feedback d-block">{errors.paymentMethodId}</div>
                )}
              </div>

              {/* Desktop footer */}
              <div className="d-none d-md-block">
                <div className="footerBtns">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-pill border px-4 border-danger text-white py-2 d-flex align-items-center justify-content-center"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="bg-danger rounded-pill py-2 text-sm d-flex align-items-center justify-content-center w-100"
                    onClick={handleSell}
                    disabled={submitting}
                  >
                    {submitting ? 'Processing...' : `Sell ${ad.asset}`}
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
      {editingMethod && createPortal(
        <div className="p2pEditMethodPortal"><PaymentModal mode="edit" initialData={editingMethod} onClose={() => setEditingMethod(null)} onSubmit={handleEditMethod} /></div>,
        document.body
      )}
    </div>
  );
}

