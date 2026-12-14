"use client";

import PaymentMethodLabel, { getAdPaymentMethods, paymentMethodMatches } from "@/components/dashboard/ads/PaymentMethodLabel";
import paymentStyles from "@/components/dashboard/ads/CheckoutPaymentMethods.module.css";
import { getBonusFeesSettings } from "@/app/api/merchant";
import { formatMerchantAdLimits, getEffectiveOrderMaximum, P2pAdsData } from "@/app/api/p2padsapi";
import { generateTrade } from "@/app/api/trade";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { fiatToAssetAmount, merchantBuyBaseFromNet, merchantBuyNetFromBase, merchantBuyNetMultiplier } from "@/utils/merchantSellAmounts";

// ─── Types ────────────────────────────────────────────────────────────────────

type Props = {
  onClose: () => void;
  ad: P2pAdsData;             // full ad passed from P2PLayout
  selectedPaymentMethod?: string;
};

type FieldErrors = {
  payAmount?: string;
  receiveAmt?: string;
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function P2PBuyModal({ onClose, ad, selectedPaymentMethod }: Props) {
  const router = useRouter();
  const marketPrice = Number(ad.market_price ?? ad.fixed_price);

  const methods = getAdPaymentMethods(ad).filter(method => paymentMethodMatches(method, selectedPaymentMethod));
  const orderMaximum = getEffectiveOrderMaximum(ad);
  const [paymentMethodId, setPaymentMethodId] = useState(methods.length === 1 ? methods[0].id : 0);
  const [amountSource, setAmountSource] = useState<'fiat' | 'asset' | 'all'>('fiat');
  const [payAmount,   setPayAmount]   = useState('');
  const [receiveAmt,  setReceiveAmt]  = useState('');
  const [submitting,  setSubmitting]  = useState(false);
  const [bonus, setBonus] = useState(0);
  const [platformCharge, setPlatformCharge] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Close on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const loadBonusFees = async () => {
      try {
        const res = await getBonusFeesSettings();
        const settings = res?.data;

        if (ad?.type === 'sell') {
          setBonus(Number(settings?.user_buy_bonus ?? 0));
          setPlatformCharge(Number(settings?.user_platform_buy_charge ?? settings?.user_platform_charge ?? 0));
        } else {
          setBonus(0);
          setPlatformCharge(0);
        }
      } catch (error) {
        console.error('Failed to load bonus & fees settings:', error);
        setBonus(0);
        setPlatformCharge(0);
      }
    };

    if (ad?.type) {
      loadBonusFees();
    }
  }, [ad]);

  // Derive "you receive" whenever user types in "you pay"

  const parseAmount = (raw: string): number => {
    const n = parseFloat(String(raw).replace(/,/g, "").trim());
    return Number.isFinite(n) ? n : Number.NaN;
  };

  const savedRate = Number(ad.merchant_price ?? ad.fixed_price);
  const netMultiplier = merchantBuyNetMultiplier(marketPrice, savedRate, bonus, platformCharge);
  const netFromBase = (base: number) => merchantBuyNetFromBase(base, netMultiplier);
  const baseFromNet = (net: number) => merchantBuyBaseFromNet(net, netMultiplier);

  // Max crypto (asset) the ad allows; sync fiat from price.
  const handleAll = () => {
    const maxCrypto = orderMaximum;
    setAmountSource('all');
    setReceiveAmt(netFromBase(maxCrypto).toFixed(2));
    setPayAmount((maxCrypto * marketPrice).toFixed(2));
    setFieldErrors({});
  };

  // ─── Bonus & final receivable calculation ───────────────────────────────────

  const baseReceive = Math.round((amountSource === 'all'
    ? orderMaximum
    : amountSource === 'fiat'
    ? (parseAmount(payAmount) > 0 && marketPrice > 0 ? fiatToAssetAmount(parseAmount(payAmount), marketPrice) : 0)
    : baseFromNet(parseAmount(receiveAmt))) * 1e8) / 1e8 || 0;
  const grossAtSavedRate = savedRate > 0 ? (baseReceive * marketPrice) / savedRate : 0;
  const bonusAmount = useMemo(() => (grossAtSavedRate * bonus) / 100, [grossAtSavedRate, bonus]);
  const platformChargeAmount = useMemo(() => (grossAtSavedRate * platformCharge) / 100, [grossAtSavedRate, platformCharge]);
  const totalReceive = useMemo(() => baseReceive + bonusAmount - platformChargeAmount, [baseReceive, bonusAmount, platformChargeAmount]);

  // ─── Submit ────────────────────────────────────────────────────────────────

  const handleBuy = async () => {
    // ── Required field validation ──────────────────────────────────────────
    const errors: FieldErrors = {};
    if (!payAmount.trim() || !(parseAmount(payAmount) > 0)) {
      errors.payAmount = 'You Pay amount is required.';
    }
    if (!receiveAmt.trim() || !(parseAmount(receiveAmt) > 0)) {
      errors.receiveAmt = "You'll Receive amount is required.";
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      toast.error('Please enter how much you pay and how much crypto you receive.');
      return;
    }
    setFieldErrors({});

    const assetQty = baseReceive;

    if (!(assetQty > 0)) {
      toast.error("Please enter how much you pay or how much crypto you receive.");
      return;
    }
    if (assetQty < ad.order_limit_min || assetQty > orderMaximum) {
      toast.error(
        `Amount must be between ${ad.order_limit_min} and ${orderMaximum} ${ad.asset}`,
      );
      return;
    }
    if (!methods.some(method => method.id === paymentMethodId)) {
      toast.error("Choose one of the payment methods offered in this ad.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await generateTrade({
        type: 'buy',
        user_sell_method_id: ad.id,
        amount: assetQty,
        payment_method_id: paymentMethodId,
      });

      const tradeId = res?.data?.trade_id;
      if (!tradeId) throw new Error("No trade ID returned.");

      toast.success("Trade created successfully!");
      onClose();
      router.push(`/dashboard/wallet/p2p/?trade_id=${tradeId}`);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? e?.message ?? "Failed to create trade.");
    } finally {
      setSubmitting(false);
    }
  };

  const sellerName   = ad.merchant?.full_name          ?? 'Unknown';
  const sellerAvatar = ad.merchant?.avatar         ?? '';

  return (
    <div className="rt-modal-overlay overflow-auto my-5 mb-md-0" role="dialog" aria-modal="true">
      <button className="rt-modal-backdrop" type="button" onClick={onClose} aria-label="Close" />

      <div className="rt-modal p2pBuyCheckout bg-dark overflow-auto mt-200 mt-md-0">
        <div className="rt-modal-head">
          <div className="p2pBuyTitle"><span className="p2pBuyTitleIcon"><i className="fa-solid fa-cart-shopping" aria-hidden="true" /></span><div><h6 className="rt-modal-title">Buy {ad.asset}</h6><small>Purchase USD from a verified merchant</small></div></div>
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

              <div className="stats p2pBuyStats">
                <div className="d-flex align-items-center justify-content-between">
                  <span className="text-white-50 text-lg"><i className="fa-regular fa-clock" aria-hidden="true" /> Payment Time Limit</span>
                  <span className="val">{ad.payment_time_limit} min</span>
                </div>
                <div className="d-flex align-items-center justify-content-between">
                  <span className="text-white-50 text-lg"><i className="fa-solid fa-coins" aria-hidden="true" /> Available</span>
                  <span className="val">{Number(ad.total_amount).toFixed(2)} <b className="text-warning">{ad.asset}</b></span>
                </div>
                <div className="d-flex align-items-center justify-content-between">
                  <span className="text-white-50 text-lg"><i className="fa-solid fa-tag" aria-hidden="true" /> Price</span>
                  <span className="val">{marketPrice.toFixed(2)} <b className="text-warning">{ad.with_fiat}</b></span>
                </div>
                <div className="d-flex align-items-center justify-content-between">
                  <span className="text-white-50 text-lg"><i className="fa-solid fa-layer-group" aria-hidden="true" /> Price Type</span>
                  <span className="val">{ad.price_type === 'fixed' ? 'Fixed' : 'Floating'}</span>
                </div>
                {bonus > 0 && (
                  <div className="d-flex align-items-center justify-content-between">
                    <span className="text-white-50 text-lg"><i className="fa-solid fa-gift" aria-hidden="true" /> Buy Commission</span>
                    <span className="val text-success">+{bonus}%</span>
                  </div>
                )}
                {platformCharge > 0 && <div className="d-flex align-items-center justify-content-between"><span className="text-white-50 text-lg"><i className="fa-solid fa-percent" aria-hidden="true" /> Platform Charge</span><span className="val text-danger">{platformCharge}%</span></div>}
              </div>

              {ad.remarks && (
                <div className="termsBox">
                  <div className="termsTitle"><i className="fa-solid fa-clipboard-list" aria-hidden="true" /> Advertiser&apos;s Terms</div>
                  <div className="termsText">{ad.remarks}</div>
                </div>
              )}

              {/* Mobile footer buttons */}
              <div className="footerBtns d-md-none mt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn--secondary py-2 d-flex align-items-center justify-content-center"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn--primary py-2 text-sm d-flex align-items-center justify-content-center w-100"
                  onClick={handleBuy}
                  disabled={submitting}
                >
                  {submitting ? 'Processing...' : `Buy ${ad.asset}`}
                </button>
              </div>
            </div>

            {/* ── RIGHT PANEL ── */}
            <div className="right order-1 order-md-2">
              <div className="priceLine">
                <span className="priceLabel"><i className="fa-solid fa-arrow-trend-up" aria-hidden="true" /> Price:</span>
                <span className="priceValue">{marketPrice.toFixed(2)} {ad.with_fiat}</span>
                <button className="refreshBtn text-center px-1" type="button" aria-label="refresh">↻</button>
              </div>

              {/* You Pay */}
              <div className="card">
                <div className="apr">You Pay</div>
                <div className={`inputWrap ${fieldErrors.payAmount ? 'border border-danger' : ''}`}>
                  <input
                    className="input text-light placeholder-texr-color"
                    placeholder="0.00"
                    type="number"
                    value={payAmount}
                    onChange={e => {
                      setAmountSource('fiat');
                      setPayAmount(e.target.value);
                      setReceiveAmt(marketPrice > 0 && Number(e.target.value) > 0 ? netFromBase(fiatToAssetAmount(Number(e.target.value), marketPrice)).toFixed(2) : "");
                      if (fieldErrors.payAmount || fieldErrors.receiveAmt) setFieldErrors({});
                    }}
                    aria-label="you pay"
                  />
                  <div className="inputRight">
                    <button className="allBtn" type="button" onClick={handleAll}>All</button>
                    <span className="ccyText">{ad.with_fiat}</span>
                  </div>
                </div>
                <div className="p2pOrderLimits d-flex align-items-center justify-content-between gap-2 pt-1">
                  <span className="text-white-50" style={{ fontSize: 9, lineHeight: 1.2 }}>Limits</span>
                  <span className="text-info" style={{ fontSize: 9, lineHeight: 1.2 }}>{formatMerchantAdLimits(ad)}</span>
                </div>
                {fieldErrors.payAmount && (
                  <div className="invalid-feedback d-block text-danger text-sm mt-1">{fieldErrors.payAmount}</div>
                )}
              </div>

              {/* Net USD received after bonus and platform charge */}
              <div className="card">
                <div className="cardLabel">
                  <span className="apr">You&apos;ll Receive</span>
                </div>
                <div className={`inputWrap ${fieldErrors.receiveAmt ? 'border border-danger' : ''}`}>
                  <input
                    className="input text-light placeholder-texr-color"
                    value={amountSource !== 'asset' ? (baseReceive > 0 ? totalReceive.toFixed(2) : '') : receiveAmt}
                    aria-label="you'll receive"
                    onChange={e => {
                      setAmountSource('asset');
                      setReceiveAmt(e.target.value);
                      setPayAmount((baseFromNet(Number(e.target.value)) * marketPrice).toFixed(2));
                      if (fieldErrors.payAmount || fieldErrors.receiveAmt) setFieldErrors({});
                    }}
                    placeholder="0.00"
                  />
                  <div className="inputRight">
                    <span className="usdtIcon"><i className="fa-solid fa-coins iconWhite" /></span>
                    <span className="ccyText">{ad.asset}</span>
                  </div>
                </div>
                {fieldErrors.receiveAmt && (
                  <div className="invalid-feedback d-block text-danger text-sm mt-1">{fieldErrors.receiveAmt}</div>
                )}

                {bonus > 0 && (
                  <div className="text-sm fw-6 text-success pt-2">
                    Buy Commission +{bonus}%
                  </div>
                )}

                {/* Final receivable breakdown */}
                {(bonus > 0 || platformCharge > 0) && baseReceive > 0 && (
                  <div className="netBreakdown mt-3 pt-3">
                    <div className="d-flex align-items-center justify-content-between text-sm">
                      <span className="text-white-50">Base Amount</span>
                      <span className="text-light">{baseReceive.toFixed(2)} {ad.asset}</span>
                    </div>
                    <div className="d-flex align-items-center justify-content-between text-sm mt-1">
                      <span className="text-white-50">Commission (+{bonus}%)</span>
                      <span className="text-success">+ {bonusAmount.toFixed(2)} {ad.asset}</span>
                    </div>
                    <div className="d-flex align-items-center justify-content-between text-sm mt-1">
                      <span className="text-white-50">Platform Charge ({platformCharge}%)</span>
                      <span className="text-danger">- {platformChargeAmount.toFixed(2)} {ad.asset}</span>
                    </div>
                    <div className="d-flex align-items-center justify-content-between mt-2 pt-2 netTotalRow">
                      <span className="fw-6 text-light">You&apos;ll Receive</span>
                      <span className="fw-6 netTotalValue">{totalReceive.toFixed(2)} {ad.asset}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className={paymentStyles.section}>
                <div className={paymentStyles.heading}>Payment Method</div>
                <div className={paymentStyles.options} role="group" aria-label="Choose one payment method">
                  {methods.map(method => (
                    <button type="button" key={method.id} className={paymentStyles.option}
                      aria-pressed={paymentMethodId === method.id}
                      onClick={() => setPaymentMethodId(method.id)}>
                      <PaymentMethodLabel method={method} />
                      {paymentMethodId === method.id && <i className="fa-solid fa-check" aria-hidden="true" />}
                    </button>
                  ))}
                  {!methods.length && <small className={paymentStyles.empty}>No available payment methods.</small>}
                </div>
              </div>

              {/* Desktop footer buttons */}
              <div className="d-none d-md-block mt-5">
                <div className="footerBtns">
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn--secondary py-2 d-flex align-items-center justify-content-center"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn--primary py-2 text-sm d-flex align-items-center justify-content-center w-100"
                    onClick={handleBuy}
                    disabled={submitting}
                  >
                    {submitting ? 'Processing...' : `Buy ${ad.asset}`}
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
