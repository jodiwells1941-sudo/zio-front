'use client';

import closeStyles from "@/components/dashboard/LocalDialogClose.module.css";
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactSelect, { components as selectComponents } from 'react-select';
import { isAxiosError } from 'axios';
import { toast } from 'react-toastify';
import { createAd, getAd, updateAd, getLocalCurrencyRates, P2pAdPayload } from '@/app/api/p2padsapi';
import {
  createUserPaymentMethod,
  currencyOptions as getPaymentCurrencies,
  getUserPaymentMethods,
} from '@/app/api/common';
import PaymentModal from '@/components/dashboard/p2pProfile/Paymentmodal';
import { CurrencyOption, ModalMode, PaymentFormData, UserPaymentMethod } from '@/types/P2PProfileTypes';
import './QuickBuyModal.css';
import { getLocalBuyAdBonusPreview as getDepositBonusApi, getLocalBuyAdBonusTiers as getDepositBonusTiersApi } from '@/app/api/localBonusFees';
import PaymentMethodIcon from '../PaymentMethodIcon';
import { YOU_PAY_LABEL } from '../localOrderSummary';
import { useAuth } from '@/hooks/useAuth';
import { fetchUserInfoAPI } from '@/app/api/auth';
import { useLocalTradeLimits } from '../useLocalTradeLimits';

/* ───────────── Types ───────────── */
type Option = { value: string; label: string };

type DepositBonusData = {
  deposit_amount: number;
  bonus_amount: number;
  total_credit: number;
  tier_id: number | null;
};

type DepositBonusTier = {
  id: number;
  min_amount: string | number;
  max_amount: string | number | null;
  bonus_type: 'fixed' | 'percentage';
  bonus_value: string | number;
};

interface Props {
  onClose: () => void;
  onSuccess?: () => void;
  editId?: number;
}

/* ───────────── Constants ───────────── */
const CURRENCIES = [
  { code: 'USD', name: 'US Dollar', icon: '$', cc: 'us' },
  { code: 'EUR', name: 'Euro', icon: '€', cc: 'eu' },
  { code: 'GBP', name: 'British Pound', icon: '£', cc: 'gb' },
  { code: 'BDT', name: 'Bangladeshi Taka', icon: '৳', cc: 'bd' },
  { code: 'INR', name: 'Indian Rupee', icon: '₹', cc: 'in' },
  { code: 'PKR', name: 'Pakistani Rupee', icon: '₨', cc: 'pk' },
  { code: 'AUD', name: 'Australian Dollar', icon: '$', cc: 'au' },
  { code: 'CAD', name: 'Canadian Dollar', icon: '$', cc: 'ca' },
  { code: 'JPY', name: 'Japanese Yen', icon: '¥', cc: 'jp' },
  { code: 'CNY', name: 'Chinese Yuan', icon: '¥', cc: 'cn' },
  { code: 'CHF', name: 'Swiss Franc', icon: 'CHF', cc: 'ch' },
];

const ASSET_CODE = 'USDT';
const DISPLAY_ASSET_CODE = 'USD';
const QUICK_BDT = [500, 1000, 5000, 10000, 50000];
const TIME_LIMITS = Array.from({ length: 144 }, (_, i) => (i + 1) * 5);

const money = (n: number, d = 2) =>
  Number.isFinite(n)
    ? n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
    : '0.00';
const rateMoney = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const num = (v: string) => v.replace(/[^\d.]/g, '');

/* ───────────── Component ───────────── */
export default function QuickBuyModal({ onClose, onSuccess, editId }: Props) {
  const isEdit = Boolean(editId);
  const [loadingAd, setLoadingAd] = useState(isEdit);
  const [step, setStep] = useState<1 | 2>(1);
  const { limits: tradeLimits, loading: limitsLoading } = useLocalTradeLimits();
  const minimumUsd = tradeLimits?.buy.min ?? 0;
  const maximumUsd = tradeLimits?.buy.max ?? 0;
  const { user } = useAuth();
  const walletId = user?.wallet?.id;
  const [walletAmount, setWalletAmount] = useState<number | null>(null);

  useEffect(() => {
    if (user?.wallet?.amount == null) return;
    const amount = Number(user.wallet.amount);
    if (Number.isFinite(amount)) setWalletAmount(amount);
  }, [user?.wallet?.amount]);

  useEffect(() => {
    let active = true;
    const applyBalance = (value: unknown) => {
      if (!active || value == null) return;
      const amount = Number(value);
      if (Number.isFinite(amount)) setWalletAmount(amount);
    };
    const refreshBalance = async () => {
      try {
        const response = await fetchUserInfoAPI();
        applyBalance(response?.data?.wallet?.amount);
      } catch {
        // Keep the last known balance until the next wallet update or focus.
      }
    };

    void refreshBalance();
    const poll = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') void refreshBalance();
    }, 15000);
    const onWalletBalanceChanged = (event: Event) => {
      applyBalance((event as CustomEvent<{ amount?: number }>).detail?.amount);
    };
    window.addEventListener('focus', refreshBalance);
    window.addEventListener('walletBalanceChanged', onWalletBalanceChanged);

    return () => {
      active = false;
      window.clearInterval(poll);
      window.removeEventListener('focus', refreshBalance);
      window.removeEventListener('walletBalanceChanged', onWalletBalanceChanged);
    };
  }, [walletId]);

  /* ── step 1 state ── */
  const [fiat, setFiat] = useState('BDT');
  const [amountBdt, setAmountBdt] = useState('');

  const [rate, setRate] = useState(0);
  const [rateLoading, setRateLoading] = useState(false);
  const [rateRefresh, setRateRefresh] = useState(0);

  const [bonus, setBonus] = useState<DepositBonusData>({
    deposit_amount: 0,
    bonus_amount: 0,
    total_credit: 0,
    tier_id: null,
  });
  const [bonusLoading, setBonusLoading] = useState(false);
  const [bonusError, setBonusError] = useState(false);
  const [bonusTiers, setBonusTiers] = useState<DepositBonusTier[]>([]);

  const [methods, setMethods] = useState<UserPaymentMethod[]>([]);
  const [paymentCurrencies, setPaymentCurrencies] = useState<CurrencyOption[]>([]);
  const [loadingMethods, setLoadingMethods] = useState(false);
  const [methodId, setMethodId] = useState<number>(0);
  const [modalMode, setModalMode] = useState<ModalMode | null>(null);

  /* ── step 2 state ── */
  const [remarks, setRemarks] = useState('');
  const [timeLimit, setTimeLimit] = useState('15');
  const [submitting, setSubmitting] = useState(false);

  const cur = CURRENCIES.find(c => c.code === fiat) ?? CURRENCIES[3];
  const fiatIcon = cur.icon;

  const amountBdtNum = parseFloat(amountBdt) || 0;
  const baseUsdt = rate > 0 ? Number((amountBdtNum / rate).toFixed(8)) : 0;
  const minimumFiatAmount = Math.ceil(minimumUsd * rate * 100) / 100;
  const maximumFiatAmount = Math.floor(maximumUsd * rate * 100) / 100;
  const bonusUsdt = Number(bonus.bonus_amount ?? 0);
  const totalUsdt = baseUsdt + bonusUsdt;
  const selectedPaymentCurrency = paymentCurrencies.find(
    currency => currency.label.trim().toUpperCase() === fiat
  );
  const currencyMethods = selectedPaymentCurrency
    ? methods.filter(method => method.currency_id === selectedPaymentCurrency.value && method.is_active)
    : [];

  useEffect(() => {
    let cancelled = false;

    const loadBonusTiers = async () => {
      try {
        const res = await getDepositBonusTiersApi();
        if (res?.error) throw new Error('Unable to load deposit bonus tiers.');
        if (!cancelled) setBonusTiers(res?.data ?? []);
      } catch (error) {
        console.error('Error fetching deposit bonus tiers:', error);
      }
    };

    loadBonusTiers();
    return () => { cancelled = true; };
  }, []);

  const selectBonusTier = (tier: DepositBonusTier) => {
    const minimumUsdt = Number(tier.min_amount);
    if (!Number.isFinite(minimumUsdt) || minimumUsdt <= 0 || rate <= 0) return;

    const amountInFiat = Math.ceil((minimumUsdt * rate - Number.EPSILON) * 100) / 100;
    setAmountBdt(amountInFiat.toFixed(2));
  };

  const tierAmountRange = (tier: DepositBonusTier) => {
    const minimum = Number(tier.min_amount) * rate;
    const maximum = tier.max_amount === null ? null : Number(tier.max_amount) * rate;
    const minimumLabel = `${fiatIcon}${money(minimum, 0)}`;

    return maximum === null
      ? `${minimumLabel}`
      : `${minimumLabel} - ${fiatIcon}${money(maximum, 0)}`;
  };

  const tierBonusLabel = (tier: DepositBonusTier) =>
    tier.bonus_type === 'percentage'
      ? `${money(Number(tier.bonus_value), 0)}% Bonus`
      : `$${money(Number(tier.bonus_value))} Bonus`;

  /* ── Load market price ── */
  useEffect(() => {
    let cancelled = false;
    setRateLoading(true);
    (async () => {
      try {
        const res = await getLocalCurrencyRates({ currency_code: fiat, order_type: 'buy' });
        const amount = Number(res?.data?.effective_rate ?? 0);
        if (!Number.isFinite(amount) || amount <= 0 || !res?.data?.is_active) throw new Error('This Buy rate is unavailable.');
        if (!cancelled) setRate(amount);
      } catch {
        if (!cancelled) { setRate(0); toast.error('Could not load the current Buy exchange rate.'); }
      }
      finally { if (!cancelled) setRateLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [fiat, rateRefresh]);

  /* ── Load ad when editing ── */
  useEffect(() => {
    if (!editId) return;
    let cancelled = false;
    (async () => {
      setLoadingAd(true);
      try {
        const res = await getAd(editId);
        const ad = res?.data;
        if (cancelled) return;
        if (!ad) throw new Error('not found');

        const p = Number(ad.fixed_price ?? 0);
        const totalUsdtVal = Number(ad.total_amount ?? 0);
        setFiat(ad.with_fiat ?? 'BDT');
        setAmountBdt(String(+(totalUsdtVal * p).toFixed(2)));
        setMethodId(Number(ad.payment_method_id ?? 0));
        setTimeLimit(String(ad.payment_time_limit ?? '15'));
        setRemarks(ad.remarks ?? '');
      } catch {
        if (!cancelled) {
          toast.error('Ad not found.');
          onClose();
        }
      } finally {
        if (!cancelled) setLoadingAd(false);
      }
    })();
    return () => { cancelled = true; };
  }, [editId, onClose]);

  /* ── Load deposit bonus (debounced, USD) ── */
  const bonusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (bonusTimer.current) clearTimeout(bonusTimer.current);

    if (amountBdtNum <= 0) {
      setBonus({ deposit_amount: 0, bonus_amount: 0, total_credit: 0, tier_id: null });
      setBonusLoading(false);
      setBonusError(false);
      return;
    }
    const baseUsdtForBonus = rate > 0 ? amountBdtNum / rate : 0;

    setBonusLoading(true);
    setBonusError(false);
    let cancelled = false;
    bonusTimer.current = setTimeout(async () => {
      try {
        const res = await getDepositBonusApi(baseUsdtForBonus);
        if (res?.error) throw new Error('Unable to check deposit bonus.');
        const d = res?.data ?? {};
        if (!cancelled) {
          setBonus({
            deposit_amount: Number(d.deposit_amount ?? baseUsdtForBonus),
            bonus_amount:   Number(d.bonus_amount ?? 0),
            total_credit:   Number(d.total_credit ?? 0),
            tier_id:        d.tier_id ?? null,
          });
        }
      } catch {
        if (!cancelled) {
          setBonus({ deposit_amount: baseUsdtForBonus, bonus_amount: 0, total_credit: 0, tier_id: null });
          setBonusError(true);
        }
      } finally {
        if (!cancelled) setBonusLoading(false);
      }
    }, 400);

    return () => {
      cancelled = true;
      if (bonusTimer.current) clearTimeout(bonusTimer.current);
    };
  }, [amountBdtNum, rate]);

  /* ── Payment methods ── */
  const loadMethods = useCallback(async () => {
    setLoadingMethods(true);
    try {
      const [methodsRes, currenciesRes] = await Promise.all([
        getUserPaymentMethods(),
        getPaymentCurrencies(),
      ]);
      setMethods(methodsRes?.data ?? []);
      setPaymentCurrencies(currenciesRes?.data ?? []);
    } catch (e) {
      toast.error(isAxiosError<{ message?: string }>(e) ? e.response?.data?.message ?? 'Failed to load payment methods.' : 'Failed to load payment methods.');
    } finally {
      setLoadingMethods(false);
    }
  }, []);
  useEffect(() => { loadMethods(); }, [loadMethods]);

  const handleAddMethod = async (data: PaymentFormData) => {
    try {
      const res = await createUserPaymentMethod(data);
      toast.success('Payment method added.');
      setMethods(prev => [res.data, ...prev]);
      if (res.data?.currency_id === selectedPaymentCurrency?.value) {
        setMethodId(Number(res.data.id) || 0);
      }
      setModalMode(null);
    } catch (e) {
      toast.error(isAxiosError<{ message?: string }>(e) ? e.response?.data?.message ?? 'Save failed.' : 'Save failed.');
    }
  };

  /* ── Next / Submit ── */
  const validateAmount = () => {
    if (limitsLoading || !tradeLimits) {
      toast.error('Could not load the current Buy amount limits. Please try again.');
      return false;
    }
    if (rateLoading || !Number.isFinite(rate) || rate <= 0) {
      toast.error('Please wait for a valid Buy exchange rate.');
      return false;
    }
    if (!Number.isFinite(baseUsdt) || baseUsdt < minimumUsd || baseUsdt > maximumUsd) {
      toast.error(
        `Amount must be between ${money(minimumFiatAmount)} and ${money(maximumFiatAmount)} ${fiat} (${money(minimumUsd)}–${money(maximumUsd)} USD).`,
      );
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateAmount()) return;
    if (!currencyMethods.some(method => method.id === methodId)) {
      toast.error('Please select a payment method for the selected currency.');
      return;
    }
    setStep(2);
  };

  const handleSubmit = async () => {
    if (!validateAmount()) return;
    setSubmitting(true);
    try {
      const usdtAmount = baseUsdt;

      const payload: P2pAdPayload = {
        type: 'buy',
        asset: ASSET_CODE,
        with_fiat: fiat,
        price_type: 'fixed',
        fixed_price: rate,
        total_amount: String(usdtAmount),
        order_limit_min: Number(usdtAmount),
        order_limit_max: Number(usdtAmount),
        payment_method_id: methodId,
        payment_time_limit: timeLimit,
        terms: [],
        remarks,
        auto_reply: '',
        display_region: 'all',
        status: true,
        ad_create_type: 'local',
      };

      if (isEdit && editId) {
        await updateAd(editId, payload);
        toast.success('Ad updated successfully!');
      } else {
        await createAd(payload);
        toast.success('Buy request created successfully!');
      }
      onSuccess?.();
      onClose();
    } catch (e) {
      if (isAxiosError(e) && e.response?.status === 409) {
        setStep(1);
        setRateLoading(true);
        setRateRefresh(value => value + 1);
      }
      const apiError = isAxiosError<{ message?: string; errors?: Record<string, string[]> }>(e) ? e.response?.data : undefined;
      const laravel = apiError?.errors ?? {};
      if (Object.keys(laravel).length) {
        toast.error(Object.values(laravel)[0][0]);
      } else {
        toast.error(apiError?.message ?? (e instanceof Error ? e.message : 'Something went wrong.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const currencyOptions: Option[] = useMemo(
    () => CURRENCIES.map(c => ({ value: c.code, label: `${c.code} - ${c.name}` })),
    []
  );

  /* ───────────── Render ───────────── */
  if (loadingAd) {
    return (
      <div className="qbm-overlay" role="dialog" aria-modal="true" aria-label="Loading buy request">
        <div className="qbm-modal position-relative">
          <button type="button" className={closeStyles.button} onClick={onClose} aria-label="Close">
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
          <div className="qbm-body" style={{ padding: 40, textAlign: 'center' }}>
            <div style={{ color: '#34d399', fontSize: 14, fontWeight: 600 }}>
              Loading ad…
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="qbm-overlay" role="dialog" aria-modal="true" aria-label={isEdit ? 'Edit Buy Request' : 'Create Buy Request'}>
      <div className="qbm-modal">

        {/* Header */}
        <header className="qbm-head">
          <span className="qbm-head-icon">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="20" r="1.5" />
              <circle cx="18" cy="20" r="1.5" />
              <path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6" />
            </svg>
            <span className="qbm-head-plus">+</span>
          </span>
          <div className="qbm-head-text">
            <h2 className='fs-5'><b>{isEdit ? 'Edit Buy Request' : 'Create Buy Request'}</b></h2>
            <p>{isEdit ? 'Update your buy request details.' : `Buy ${DISPLAY_ASSET_CODE} from trusted sellers and add to your wallet.`}</p>
          </div>
          <button type="button" className="qbm-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <line x1="18" y1="6"  x2="6"  y2="18" />
              <line x1="6"  y1="6"  x2="18" y2="18" />
            </svg>
          </button>
        </header>

        {/* Stepper */}
        <div className="qbm-steps">
          <div className={`qbm-step ${step === 1 ? 'is-active' : 'is-done'}`}>
            <span>1</span> Request Details
          </div>
          <div className="qbm-step-line" />
          <div className={`qbm-step ${step === 2 ? 'is-active' : ''}`}>
            <span>2</span> Confirm
          </div>
          <div className="qbm-step-line" />
          <div className="qbm-step"><span>3</span> Submitted</div>
        </div>

        {/* Body */}
        <div className="qbm-body">
          {step === 1 && (
            <>
              <div className="qbm-entry-label">
                <span></span>
                <strong>Balance : {walletAmount === null ? '—' : money(walletAmount)} USD</strong>
              </div>
              <div className="qbm-entry-row">
                {/* Amount */}
                <div className="qbm-field">
                  <div className="qbm-amount">
                    <span className="qbm-amount-icon">{fiatIcon}</span>
                    <input
                      id="qbm-buy-amount"
                      type="text"
                      inputMode="decimal"
                      aria-label={`Enter amount in ${fiat}`}
                      value={amountBdt}
                      onChange={e => setAmountBdt(num(e.target.value))}
                      placeholder="Enter amount"
                    />
                  </div>
                </div>

                {/* Select Currency */}
                <div className="qbm-field">
                  <ReactSelect<Option>
                    instanceId="qbmCurrency"
                    aria-label="Select currency"
                    classNamePrefix="qbm-sel"
                    options={currencyOptions}
                    menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                    menuPosition="fixed"
                    menuPlacement="auto"
                    value={currencyOptions.find(o => o.value === fiat) ?? null}
                    onChange={v => {
                      setFiat((v as Option)?.value ?? 'BDT');
                      setRate(0);
                      setRateLoading(true);
                      setMethodId(0);
                    }}
                    isSearchable
                    components={{
                      IndicatorSeparator: null,
                      DropdownIndicator: props => (
                        <selectComponents.DropdownIndicator {...props}>
                          <span className="qbm-currency-all"><i className="fa-solid fa-chevron-down" aria-hidden="true" />All</span>
                        </selectComponents.DropdownIndicator>
                      ),
                    }}
                    formatOptionLabel={(o, { context }) => context === 'value' ? o.value : o.label}
                  />
                </div>
              </div>
              <div className="qbm-entry-meta">
                <small className="qbm-amount-limits">
                  {limitsLoading || !tradeLimits ? 'Loading limits…' : `Min ${money(minimumFiatAmount)} ${fiat} · Max ${money(maximumFiatAmount)} ${fiat}`}
                </small>
                <small className="qbm-entry-rate">
                  1 {DISPLAY_ASSET_CODE} = {rateLoading ? '…' : `${rateMoney(rate)} ${fiat}`}
                </small>
              </div>
              <div className="qbm-summary-row">
                  <span>You Buy</span>
                  <b className="qbm-green">+ {money(baseUsdt)} {DISPLAY_ASSET_CODE}</b>
                </div>
              {bonusTiers.length > 0 && (
                <div className="qbm-bonus-options mb-2">
                  <div className="qbm-bonus-head">
                    <span className="qbm-bonus-title">
                      <i className="fa-solid fa-gift" /> Deposit Bonus
                    </span>
                    <span className="qbm-bonus-badge">Limited Time Offer</span>
                  </div>
                  <div className="qbm-bonus-tier-list">
                    {bonusTiers.map(tier => {
                      const min = Number(tier.min_amount);
                      const max = tier.max_amount === null ? null : Number(tier.max_amount);
                      const isActive = baseUsdt >= min && (max === null || baseUsdt <= max);

                      return (
                        <button
                          key={tier.id}
                          type="button"
                          className={`qbm-bonus-tier ${isActive ? 'is-active' : ''}`}
                          onClick={() => selectBonusTier(tier)}
                          aria-label={`Enter ${tierAmountRange(tier)} to qualify for this bonus.`}
                          aria-pressed={isActive}
                          title={`${tierAmountRange(tier)} · ${tierBonusLabel(tier)}`}
                        >
                          <span className="qbm-bonus-tier-icon ms-1">
                            <i className="fa-solid fa-gift" aria-hidden="true" />
                          </span>
                          <span className="qbm-bonus-tier-copy">
                            <span className="qbm-bonus-tier-range">{tierAmountRange(tier)}</span>
                            <span className="qbm-bonus-tier-value"><strong>{tierBonusLabel(tier)}</strong></span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Breakdown */}
              {/* <div className="qbm-breakdown">
                <div className="qbm-bd-row">
                  <span className="qbm-bd-ico"><i className="fa-solid fa-coins" /></span>
                  <span className="qbm-bd-label">Amount ({fiat})</span>
                  <span className="qbm-bd-value">{money(amountBdtNum)} {fiat}</span>
                </div>

                <div className="qbm-bd-row">
                  <span className="qbm-bd-ico"><i className="fa-solid fa-chart-line" /></span>
                  <span className="qbm-bd-label">
                    Market Price <small>(1 {DISPLAY_ASSET_CODE} = {rateMoney(rate)} {fiat})</small>
                  </span>
                  <span className="qbm-bd-value qbm-bd-value--price">
                    {rateLoading ? '…' : `${rateMoney(rate)} ${fiat}`}
                  </span>
                </div>

                <div className="qbm-bd-row">
                  <span className="qbm-bd-ico"><i className="fa-solid fa-coins" /></span>
                  <span className="qbm-bd-label">
                    Buy Amount <small>(Base)</small>
                  </span>
                  <span className="qbm-bd-value qbm-bd-value--green">
                    + {money(baseUsdt)} {DISPLAY_ASSET_CODE}
                    <small className="qbm-bd-sub">
                      {money(amountBdtNum, 0)} ÷ {rateMoney(rate)}
                    </small>
                  </span>
                </div>

                <div className="qbm-bd-row">
                  <span className="qbm-bd-ico"><i className="fa-solid fa-gift" /></span>
                  <span className="qbm-bd-label">
                    Bonus <small>(Credited when the order is completed)</small>
                  </span>
                  <span className="qbm-bd-value qbm-bd-value--green">
                    + {money(bonusUsdt)} {DISPLAY_ASSET_CODE}
                  </span>
                </div>

                <div className="qbm-bd-row">
                  <span className="qbm-bd-ico"><i className="fa-solid fa-sack-dollar" /></span>
                  <span className="qbm-bd-label">
                    Total You Will Receive <small>(Base + Bonus)</small>
                  </span>
                  <span className="qbm-bd-value qbm-bd-value--green">
                    + {bonusLoading ? '…' : `${money(totalUsdt)} ${DISPLAY_ASSET_CODE}`}
                  </span>
                </div>
              </div> */}

              <details className="qbm-summary">
                <summary className="qbm-summary-title"><span><i className="fa-solid fa-clipboard-list" aria-hidden="true" />Order Summary</span></summary>

                <div className="qbm-summary-row">
                  <span><i className="fa-solid fa-credit-card" aria-hidden="true" />Payment Method</span>
                  <b>{currencyMethods.find(method => method.id === methodId)?.method_name || "—"}</b>
                </div>

                <div className="qbm-summary-row">
                  <span><i className="fa-solid fa-coins" aria-hidden="true" />Currency</span><b>{fiat}</b>
                </div>
                <div className="qbm-summary-row">
                  <span><i className="fa-solid fa-arrow-trend-up" aria-hidden="true" />Market Price (1 {DISPLAY_ASSET_CODE})</span>
                  <b>{rateMoney(rate)} {fiat}</b>
                </div>
                <div className="qbm-summary-row">
                  <span><i className="fa-solid fa-layer-group" aria-hidden="true" />Buy Amount</span><b className='text-md'>{money(amountBdtNum)} {fiat}</b>
                </div>
                <div className="qbm-summary-row">
                  <span><i className="fa-solid fa-wallet" aria-hidden="true" />{DISPLAY_ASSET_CODE} Amount</span>
                  <b className="qbm-green">+ {money(baseUsdt)} {DISPLAY_ASSET_CODE}</b>
                </div>
                <div className="qbm-summary-row">
                  <span><i className="fa-solid fa-gift" aria-hidden="true" />Bonus</span>
                  <b className="qbm-green">+ {money(bonusUsdt)} {DISPLAY_ASSET_CODE}</b>
                </div>
                <div className="qbm-summary-row qbm-summary-row--total">
                  <span><i className="fa-solid fa-coins" aria-hidden="true" />Total You Will Receive</span>
                  <b>+ {money(totalUsdt)} {DISPLAY_ASSET_CODE}</b>
                </div>
              </details>

              {/* Total */}
              {/* <div className="qbm-total">
                <div className="qbm-total-left">
                  <span className="qbm-total-icon"><i className="fa-solid fa-sack-dollar" /></span>
                  <span>Total You Will Receive</span>
                </div>
                <b className="qbm-total-value">
                  {bonusLoading ? '…' : `${money(totalUsdt)} ${DISPLAY_ASSET_CODE}`}
                </b>
              </div> */}

              {/* pay amount show  */}
              {/* <div className="qbm-total qbm-total--hero">
                <div className="qbm-total-left">
                  <span className="qbm-total-icon"><i className="fa-solid fa-sack-dollar" /></span>
                  <span className="fw-bold text-white">{YOU_PAY_LABEL}</span>
                </div>
                <b className="qbm-total-value">
                  {bonusLoading ? '…' : `${money(amountBdtNum)} ${fiat}`}
                </b>
              </div> */}

              <div className="qsm-field">
                <label className="qsm-label mb-1">
                  <i className="fa-solid fa-credit-card" /> Select Payment Method
                </label>
                <div className="qbm-payment-methods">
                  {loadingMethods && <div className="qbm-payment-message">Loading payment methods…</div>}

                  {!loadingMethods && selectedPaymentCurrency && currencyMethods.length === 0 && (
                    <div className="qbm-payment-message">No saved payment methods for {fiat}. Add one to continue.</div>
                  )}

                  {currencyMethods.map(method => {
                    const active = method.id === methodId;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        className={`qbm-payment-method ${active ? 'is-active' : ''}`}
                        aria-pressed={active}
                        onClick={() => setMethodId(method.id)}
                      >
                        <PaymentMethodIcon
                          className="qbm-payment-method-icon ms-1"
                          methodName={method.method_name}
                          iconImage={
                            method.icon_url ??
                            method.icon_image ??
                            method.sell_method?.icon_url ??
                            method.sell_method?.icon_image
                          }
                          size={24}
                          fallbackMode="brand"
                        />
                        <span className="qbm-payment-method-name">{method.method_name || '—'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              {/* <div className="qbm-total qbm-total--hero qbm-total--confirm">
                <div className="qbm-total-left">
                  <span className="qbm-total-icon"><i className="fa-solid fa-sack-dollar" /></span>
                  <span className="fw-bold">{YOU_PAY_LABEL}</span>
                </div>
                <b className="qbm-total-value">
                  {bonusLoading ? '…' : `${money(amountBdtNum)} ${fiat}`}
                </b>
              </div> */}

              {/* Summary */}
              <div className="qbm-summary">
                <h4 className="qbm-summary-title qbm-summary-title--static"><span><i className="fa-solid fa-clipboard-list" aria-hidden="true" />Order Summary</span></h4>

                <div className="qbm-summary-row">
                  <span><i className="fa-solid fa-credit-card" aria-hidden="true" />Payment Method</span>
                  <b>{currencyMethods.find(method => method.id === methodId)?.method_name || "—"}</b>
                </div>

                <div className="qbm-summary-row">
                  <span><i className="fa-solid fa-coins" aria-hidden="true" />Currency</span><b>{fiat}</b>
                </div>
                <div className="qbm-summary-row">
                  <span><i className="fa-solid fa-arrow-trend-up" aria-hidden="true" />Market Price (1 {DISPLAY_ASSET_CODE})</span>
                  <b>{rateMoney(rate)} {fiat}</b>
                </div>
                <div className="qbm-summary-row">
                  <span><i className="fa-solid fa-layer-group" aria-hidden="true" />Buy Amount</span><b className='text-md'>{money(amountBdtNum)} {fiat}</b>
                </div>
                <div className="qbm-summary-row">
                  <span><i className="fa-solid fa-wallet" aria-hidden="true" />{DISPLAY_ASSET_CODE} Amount</span>
                  <b className="qbm-green">+ {money(baseUsdt)} {DISPLAY_ASSET_CODE}</b>
                </div>
                <div className="qbm-summary-row">
                  <span><i className="fa-solid fa-gift" aria-hidden="true" />Bonus</span>
                  <b className="qbm-green">+ {money(bonusUsdt)} {DISPLAY_ASSET_CODE}</b>
                </div>
                <div className="qbm-summary-row qbm-summary-row--total">
                  <span><i className="fa-solid fa-coins" aria-hidden="true" />Total You Will Receive</span>
                  <b>+ {money(totalUsdt)} {DISPLAY_ASSET_CODE}</b>
                </div>
              </div>

              {/* Order time */}
              <div className="qbm-field">
                <label className="qbm-label">
                  <i className="fa-solid fa-hourglass-half" /> Order Time
                </label>
                <div className="qbm-selwrap">
                  <select
                    className="qbm-select"
                    value={timeLimit}
                    onChange={e => setTimeLimit(e.target.value)}
                  >
                    <option value="">Select time limit</option>
                    {TIME_LIMITS.map(t => (
                      <option key={t} value={String(t)}>{t} min</option>
                    ))}
                  </select>
                  <i className="fa-solid fa-chevron-down qbm-caret" />
                </div>
              </div>

              {/* Additional note */}
              <details className="qbm-note">
                <summary className="qbm-note-toggle">
                  <span className='fs-12'><i className="fa-solid fa-note-sticky" aria-hidden="true" /> Add Note (Optional)</span>
                  <span className="qbm-note-icon" aria-hidden="true">
                    <i className="fa-solid fa-plus" />
                    <i className="fa-solid fa-minus" />
                  </span>
                </summary>
                <div className="qbm-note-body">
                  <textarea
                    className="qbm-textarea"
                    aria-label="Additional note"
                    value={remarks}
                    onChange={e => e.target.value.length <= 200 && setRemarks(e.target.value)}
                    placeholder="Add any other note..."
                    rows={3}
                  />
                  <div className="qbm-count">{remarks.length}/200</div>
                </div>
              </details>
            </>
          )}
        </div>

        {/* Footer */}
        <footer className="qbm-footer mt-0 pt-0">
          {step === 1 && (
            <button type="button" className="qbm-next" onClick={handleNext}>
              Next <i className="fa-solid fa-arrow-right" />
            </button>
          )}

          {step === 2 && (
            <div className="qbm-footer-row">
              <button
                type="button"
                className="qbm-back"
                onClick={() => setStep(1)}
                disabled={submitting}
              >
                <i className="fa-solid fa-arrow-left" /> Back
              </button>
              <button
                type="button"
                className="qbm-next"
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (isEdit ? 'Saving…' : 'Creating…') : (isEdit ? 'Confirm & Update' : 'Confirm & Create')}
                {!submitting && <i className="fa-solid fa-circle-check" />}
              </button>
            </div>
          )}
        </footer>
      </div>

      {modalMode !== null && (
        <PaymentModal
          mode={modalMode}
          initialData={undefined}
          onClose={() => setModalMode(null)}
          onSubmit={handleAddMethod}
        />
      )}
    </div>
  );
}
