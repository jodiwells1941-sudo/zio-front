'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import StepOne from '@/components/dashboard/ads/StepOne';
import StepTwo from '@/components/dashboard/ads/StepTwo';
import styles from './MerchantAds.module.css';
import { toast } from 'react-toastify';
import { createAd, updateMerchantAd, P2pAdPayload } from '@/app/api/p2padsapi';
import { GetCurrencyLimitApi } from '@/app/api/p2p';
import { getMerchantAccountData } from '@/app/api/merchant';
import { walletSettingsDataApi } from '@/app/api/auth';
import { getUserPaymentMethods } from '@/app/api/common';
import apiClient from '@/utils/apiClient';
import MyAds from '../../p2p-profile/MyAds';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Conditions {
  registered: boolean;
  registerDays: number;
  holdingsBTC: boolean;
  holdingsAmount: number;
}

export interface FormData {
  type: 'buy' | 'sell';
  asset: string;
  withFlat: string;
  priceType: 'fixed' | 'floating';
  fixedPrice: number;
  totalAmount: string;
  orderLimitMin: number;
  orderLimitMax: number;
  paymentMethodIds: number[];
  paymentTimeLimit: string;
  terms: string[];
  remarks: string;
  autoReply: string;
  displayRegion: string;
  conditions: Conditions;
  status: boolean;
  ad_create_type: 'merchant' | 'local';
}

export type StepErrors = Record<string, string>;
const MINIMUM_MERCHANT_AD_AMOUNT = 10;
const MINIMUM_MERCHANT_ORDER_AMOUNT = 10;
const SUPPORTED_FIAT = new Set(['USD', 'EUR', 'GBP', 'BDT', 'INR', 'PKR', 'AUD', 'CAD', 'JPY', 'CNY', 'CHF']);

interface AdsPageProps {
  /** Pass an existing ad id + data to enter edit mode */
  editId?: number;
  defaultValues?: Partial<FormData>;
  startCreate?: boolean;
  onBackToAds?: () => void;
  embedded?: boolean;
}

// ─── Validation ───────────────────────────────────────────────────────────────

function validateStep1(d: FormData): StepErrors {
  const e: StepErrors = {};
  if (!d.asset)                                       e.asset       = 'Asset is required.';
  if (!d.withFlat)                                    e.withFlat    = 'Fiat currency is required.';
  if (!d.priceType)                                   e.priceType   = 'Price type is required.';
  if (d.priceType === 'fixed' && d.fixedPrice <= 0)  e.fixedPrice  = 'Fixed price must be greater than 0.';
  return e;
}

function validateStep2(d: FormData): StepErrors {
  const e: StepErrors = {};
  if (!d.totalAmount || parseFloat(d.totalAmount) <= 0)
    e.totalAmount = 'Total amount must be greater than 0.';
  if (!d.orderLimitMin || d.orderLimitMin <= 0)
    e.orderLimitMin = 'Minimum order limit is required.';
  else if (Number(d.orderLimitMin.toFixed(8)) < MINIMUM_MERCHANT_ORDER_AMOUNT)
    e.orderLimitMin = `Minimum order limit must be at least ${MINIMUM_MERCHANT_ORDER_AMOUNT} USD.`;
  if (!d.orderLimitMax || d.orderLimitMax <= 0)
    e.orderLimitMax = 'Maximum order limit is required.';
  if (d.orderLimitMin > 0 && d.orderLimitMax > 0 && d.orderLimitMin > d.orderLimitMax)
    e.orderLimitMax = 'Maximum must be at least the minimum.';
  if (!d.paymentMethodIds.length)
    e.paymentMethodIds = 'Please select a payment method.';
  if (Math.round(d.orderLimitMax * 1e8) > Math.round(Number(d.totalAmount) * 1e8))
    e.orderLimitMax = 'Maximum order amount cannot exceed the total ad amount.';
  if (!d.paymentTimeLimit)
    e.paymentTimeLimit = 'Payment time limit is required.';
  return e;
}

// ─── Map camelCase form → snake_case API payload ──────────────────────────────

function toPayload(d: FormData): P2pAdPayload {
  const adCreateType = d.ad_create_type ?? 'merchant';

  return {
    type:                 d.type,
    asset:                d.asset,
    with_fiat:            d.withFlat,
    price_type:           d.priceType,
    fixed_price:          d.fixedPrice,
    total_amount:         d.totalAmount,
    order_limit_min:      d.orderLimitMin,
    order_limit_max:      d.orderLimitMax,
    payment_method_id:    d.paymentMethodIds[0],
    payment_method_ids:   d.paymentMethodIds,
    payment_time_limit:   d.paymentTimeLimit,
    terms:                d.terms,
    remarks:              d.remarks,
    auto_reply:           d.autoReply,
    display_region:       d.displayRegion,
    status:               d.status,
    ad_create_type:       adCreateType,
  };
}

// ─── Defaults ─────────────────────────────────────────────────────────────────

const DEFAULT_FORM: FormData = {
  type: 'buy',
  asset: 'USD',
  withFlat: 'BDT',
  priceType: 'fixed',
  fixedPrice: 0,
  totalAmount: '',
  orderLimitMin: 0,
  orderLimitMax: 0,
  paymentMethodIds: [],
  paymentTimeLimit: '',
  terms: [],
  remarks: '',
  autoReply: '',
  displayRegion: 'all',
  conditions: { registered: false, registerDays: 0, holdingsBTC: false, holdingsAmount: 0 },
  status: true,
  ad_create_type: 'merchant',
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdsPage({ editId, defaultValues, startCreate = false, onBackToAds, embedded = false }: AdsPageProps) {
  const isEditMode = Boolean(editId);
  const router = useRouter();

  const [errors,      setErrors]      = useState<StepErrors>({});
  const [submitting,  setSubmitting]  = useState(false);
  const [formData,    setFormData]    = useState<FormData>({ ...DEFAULT_FORM, ...defaultValues });
  const [autoCurrency, setAutoCurrency] = useState('BDT');
  const currencyChangedByUser = useRef(false);
  const lastValidPrice = useRef(formData.fixedPrice);
  const [createdAd, setCreatedAd] = useState(isEditMode || startCreate);
  const [activeTier, setActiveTier] = useState<{ name: string; platform_charge_percent: number; sell_platform_charge: number; buy_platform_charge: number; buy_bonus_percent: number; sell_bonus_percent: number; order_limit_per_ad: number } | null>(null);

  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const existingTotal = isEditMode && defaultValues?.type === formData.type ? Number(defaultValues.totalAmount ?? 0) : 0;
  const tierMaximum = activeTier && activeTier.order_limit_per_ad > 0
    ? Math.max(activeTier.order_limit_per_ad, existingTotal) : undefined;
  const existingReserve = isEditMode && defaultValues?.type === 'sell' ? Number(defaultValues.totalAmount ?? 0) : 0;
  const walletMaximum = formData.type === 'sell' && walletBalance !== null
    ? walletBalance + existingReserve : undefined;
  const maximum = walletMaximum === undefined ? tierMaximum : Math.min(walletMaximum, tierMaximum ?? Infinity);

  useEffect(() => {
    if (isEditMode) return;
    let cancelled = false;
    getUserPaymentMethods().then(response => {
      if (cancelled) return;
      const methods = Array.isArray(response?.data) ? response.data : [];
      const preferred = methods.find((method: { is_active?: boolean; currency_name?: string }) =>
        method.is_active && SUPPORTED_FIAT.has(String(method.currency_name ?? '').toUpperCase()));
      const currency = preferred ? String(preferred.currency_name).toUpperCase() : 'BDT';
      setAutoCurrency(currency);
      if (!currencyChangedByUser.current) setFormData(previous => ({ ...previous, withFlat: currency }));
    }).catch(() => { /* BDT remains the editable default. */ });
    return () => { cancelled = true; };
  }, [isEditMode]);

  useEffect(() => {
    if (!createdAd || formData.type !== 'sell') return;
    let cancelled = false;
    setWalletBalance(null);
    walletSettingsDataApi()
      .then(response => {
        const balance = Number(response?.data?.wallet?.amount);
        if (!cancelled && Number.isFinite(balance)) setWalletBalance(Math.max(0, balance));
      })
      .catch(() => { /* The server checks the live wallet on submit. */ });
    return () => { cancelled = true; };
  }, [createdAd, formData.type]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getMerchantAccountData(), apiClient.get('/user/merchant-level-tiers')])
      .then(([account, tiersResponse]) => {
        if (cancelled) return;
        const tiers = tiersResponse.data?.data;
        const tier = Array.isArray(tiers) ? tiers.find((item: { id: string }) => item.id === account.merchant_level?.active_tier_id) : null;
        if (tier) setActiveTier({
          name: String(tier.name ?? 'Active tier'),
          platform_charge_percent: Number(tier.platform_charge_percent ?? 0),
          sell_platform_charge: Number(tier.sell_platform_charge ?? tier.platform_charge_percent ?? 0),
          buy_platform_charge: Number(tier.buy_platform_charge ?? tier.platform_charge_percent ?? 0),
          order_limit_per_ad: Number(tier.order_limit_per_ad ?? 0),
          buy_bonus_percent: Number(tier.buy_bonus_percent ?? tier.bonus_percent ?? 0),
          sell_bonus_percent: Number(tier.sell_bonus_percent ?? 0),
        });
      }).catch(() => { if (!cancelled) setActiveTier(null); });
    return () => { cancelled = true; };
  }, []);

  const handleFormChange = (data: Partial<FormData>) => {
    if (data.withFlat !== undefined) currencyChangedByUser.current = true;
    const previousPrice = lastValidPrice.current;
    if (data.type !== undefined || data.withFlat !== undefined) {
      lastValidPrice.current = 0;
    } else if (data.fixedPrice !== undefined && data.fixedPrice > 0) {
      lastValidPrice.current = data.fixedPrice;
    }
    setFormData(prev => {
      if ((data.type && data.type !== prev.type) || (data.withFlat !== undefined && data.withFlat !== prev.withFlat)) {
        return {
          ...prev, ...data, totalAmount: '', orderLimitMin: 0, orderLimitMax: 0,
          ...(data.withFlat !== undefined && data.withFlat !== prev.withFlat ? { paymentMethodIds: [] } : {}),
        };
      }
      if (data.fixedPrice !== undefined && data.fixedPrice > 0 && previousPrice > 0 &&
        data.fixedPrice !== previousPrice) {
        const factor = previousPrice / data.fixedPrice;
        return {
          ...prev,
          ...data,
          totalAmount: prev.type === 'buy' && prev.totalAmount ? String(Number(prev.totalAmount) * factor) : prev.totalAmount,
          orderLimitMin: prev.orderLimitMin ? prev.orderLimitMin * factor : 0,
          orderLimitMax: prev.orderLimitMax ? prev.orderLimitMax * factor : 0,
        };
      }
      return { ...prev, ...data };
    });
    // Clear errors for touched fields immediately
    setErrors(prev => {
      const next = { ...prev };
      Object.keys(data).forEach(k => delete next[k]);
      return next;
    });
  };

  const resetForm = () => {
    lastValidPrice.current = 0;
    currencyChangedByUser.current = false;
    setFormData({ ...DEFAULT_FORM, withFlat: autoCurrency });
    setErrors({});
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const stepErrors = { ...validateStep1(formData), ...validateStep2(formData) };
    if (!isEditMode && Number(Number(formData.totalAmount).toFixed(8)) < MINIMUM_MERCHANT_AD_AMOUNT) {
      stepErrors.totalAmount = `Minimum ad amount is ${MINIMUM_MERCHANT_AD_AMOUNT} USD.`;
    }
    if (maximum !== undefined && Number(formData.totalAmount) > maximum + 1e-8) {
      stepErrors.totalAmount = `Maximum total amount is ${maximum.toLocaleString()} USD.`;
    }
    if (Object.keys(stepErrors).length) { setErrors(stepErrors); return; }
    setErrors({});
    setSubmitting(true);

    if (formData.priceType === 'fixed') {
      try {
        const response = await GetCurrencyLimitApi({ currency: formData.withFlat, order_type: formData.type });
        const range = response?.data;
        if (!range || response?.error) {
          stepErrors.fixedPrice = 'The current price range is unavailable. Please try again.';
        } else if (formData.fixedPrice < Number(range.minimum_price) ||
          (range.maximum_price !== null && formData.fixedPrice > Number(range.maximum_price))) {
          stepErrors.fixedPrice = `Price must be within the current ${formData.withFlat} range (${Number(range.minimum_price).toFixed(2)}–${range.maximum_price === null ? 'unlimited' : Number(range.maximum_price).toFixed(2)}).`;
        }
      } catch {
        stepErrors.fixedPrice = 'Could not load the live price range. Please try again.';
      }
    }
    if (Object.keys(stepErrors).length) {
      setErrors(stepErrors);
      setSubmitting(false);
      return;
    }

    try {
      const payload = toPayload(formData);
      if (!isEditMode) payload.total_amount = Number(formData.totalAmount).toFixed(8);
      if (isEditMode && editId) {
        await updateMerchantAd(editId, payload);
        toast.success('Ad updated successfully!');
        router.push('/dashboard/merchant/ads/');
      } else {
        await createAd(payload);
        resetForm();
        setCreatedAd(false);
        toast.success('Ad posted successfully!');
        router.push(onBackToAds ? '/dashboard/ads/?tab=tab5' : '/dashboard/merchant/ads/');
      }
    } catch (e: unknown) {
      const error = e as {
        response?: {
          data?: {
            errors?: Record<string, string[]>;
            message?: string;
          };
        };
        message?: string;
      };

      // Surface Laravel validation errors on the relevant step
      const laravelErrors: Record<string, string[]> = error?.response?.data?.errors ?? {};
      if (Object.keys(laravelErrors).length) {
        const flat: StepErrors = {};
        Object.entries(laravelErrors).forEach(([k, msgs]) => {
          // Convert snake_case key back to camelCase for matching
          const camel = k === 'with_fiat' ? 'withFlat' : k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
          flat[camel.startsWith('paymentMethodIds.') ? 'paymentMethodIds' : camel] = msgs[0];
        });
        setErrors(flat);
        toast.error('Please fix the highlighted errors.');
      } else {
        toast.error(error?.response?.data?.message ?? error?.message ?? 'Something went wrong.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (defaultValues && Object.keys(defaultValues).length > 0) {
      setFormData(prev => ({
        ...prev,
        ...defaultValues,
      }));
    }
  }, [defaultValues]);

  const openAds = () => {
    if (onBackToAds) {
      onBackToAds();
      return;
    }
    if (isEditMode) {
      router.push('/dashboard/merchant/ads/');
      return;
    }
    setCreatedAd(false);
  };

  return (
    <div className={styles.page}>
      {!embedded && <header className={styles.header}>
        <div>
          <h1><i className="fa-solid fa-bullhorn" aria-hidden="true" /> Merchant Ads</h1>
          <p>Manage your buy and sell ads.</p>
        </div>
        <div className={styles.actions}>
          {createdAd && <button type="button" className={styles.secondary} onClick={openAds} disabled={submitting}>All Ads</button>}
          {!createdAd && <button type="button" className={styles.primary} disabled={submitting} onClick={() => { resetForm(); setCreatedAd(true); }}>
            <i className="fa-solid fa-plus" aria-hidden="true" /> Create Ad
          </button>}
        </div>
      </header>}

      {!createdAd ? <div className={styles.list}><MyAds showAllTab /></div> : (
        <form className={`${styles.form} ${formData.type === 'sell' ? styles.sell : ''}`} onSubmit={handleSubmit} noValidate>
          <div className={styles.formHeading}>
            <div className={styles.formTitle}>
              <span aria-hidden="true"><i className="fa-solid fa-bullhorn" /></span>
              <h2>{isEditMode ? 'Edit Ad' : 'Post Normal Ad'}</h2>
            </div>
            {activeTier && <dl className={styles.tier}>
              <div><dt>Tier</dt><dd>{activeTier.name}</dd></div>
              <div><dt>{formData.type === 'buy' ? 'Buy platform charge' : 'Sell platform charge'}</dt><dd>{(formData.type === 'buy' ? activeTier.buy_platform_charge : activeTier.sell_platform_charge).toFixed(2)}%</dd></div>
              <div><dt>{formData.type === 'buy' ? 'Buy Commission' : 'Sell Commission'}</dt><dd>{(formData.type === 'buy' ? activeTier.buy_bonus_percent : activeTier.sell_bonus_percent).toFixed(2)}%</dd></div>
            </dl>}
          </div>
          <fieldset disabled={submitting}>
            <section className={styles.formSection} aria-labelledby="merchant-ad-pricing">
              <h3 id="merchant-ad-pricing">Pricing</h3>
              <StepOne compact formData={formData} onFormChange={handleFormChange} errors={errors} />
            </section>
            <section className={styles.formSection} aria-labelledby="merchant-ad-amount-payment">
              <h3 id="merchant-ad-amount-payment">Amount &amp; payment</h3>
              <StepTwo compact minimumAssetAmount={isEditMode ? undefined : MINIMUM_MERCHANT_AD_AMOUNT} minimumOrderAssetAmount={MINIMUM_MERCHANT_ORDER_AMOUNT} maximumAssetAmount={maximum} key={`${formData.type}-${formData.withFlat}`} formData={formData} onFormChange={handleFormChange} errors={errors} />
            </section>
            <div className={styles.notes}>
              <label className={styles.remarks}>Remarks (optional)
                <textarea maxLength={1000} rows={2} value={formData.remarks} onChange={e => handleFormChange({ remarks: e.target.value })} />
                {errors.remarks && <span className="text-danger">{errors.remarks}</span>}
              </label>
              <label className={styles.remarks}>Auto Reply (optional)
                <textarea maxLength={1000} rows={2} placeholder="Sent in order chat when a new order is placed"
                  value={formData.autoReply} onChange={e => handleFormChange({ autoReply: e.target.value })} />
                {errors.autoReply && <span className="text-danger">{errors.autoReply}</span>}
              </label>
            </div>
            {isEditMode && <label className={styles.status}>
              <input type="checkbox" checked={formData.status} onChange={e => handleFormChange({ status: e.target.checked })} /> Active ad
            </label>}
          </fieldset>
          <footer className={styles.actions}>
            <button type="button" className={styles.secondary} onClick={openAds} disabled={submitting}>Cancel</button>
            <button type="submit" className={styles.primary} disabled={submitting}>
              {submitting ? 'Saving…' : isEditMode ? 'Update Ad' : 'Post Ad'}
            </button>
          </footer>
        </form>
      )}
    </div>
  );
}
