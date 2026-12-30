'use client';

import { useEffect, useState } from "react";
import Link from "next/link";
import { StepErrors } from "@/app/dashboard/ads/AdsPage";
import { GetCurrencyLimitApi } from "@/app/api/p2p";

interface StepOneProps {
  compact?: boolean;
  formData: {
    type: 'buy' | 'sell';
    asset: string;
    withFlat: string;
    priceType: 'fixed' | 'floating';
    fixedPrice: number;
  };
  onFormChange: (data: Partial<StepOneProps['formData']>) => void;
  errors?: StepErrors;
}

const CURRENCIES = [
  { code: 'USD', name: 'US Dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'BDT', name: 'Bangladeshi Taka' },
  { code: 'INR', name: 'Indian Rupee' },
  { code: 'PKR', name: 'Pakistani Rupee' },
  { code: 'AUD', name: 'Australian Dollar' },
  { code: 'CAD', name: 'Canadian Dollar' },
  { code: 'JPY', name: 'Japanese Yen' },
  { code: 'CNY', name: 'Chinese Yuan' },
  { code: 'CHF', name: 'Swiss Franc' },
];

type CurrencyLimit = {
  currency_code: string;
  min_amount: string | number | null;
  max_amount: string | number | null;
  base_rate: number;
  minimum_price: number;
  maximum_price: number | null;
  is_active: boolean;
};

export default function StepOne({ formData, onFormChange, errors = {}, compact = false }: StepOneProps) {
  const [limit, setLimit] = useState<CurrencyLimit | null>(null);
  const [limitLoading, setLimitLoading] = useState(false);
  const [priceRangeError, setPriceRangeError] = useState<string | null>(null);
  const [limitError, setLimitError] = useState(false);
  const [priceFocused, setPriceFocused] = useState(false);

  const handleTypeChange = (nextType: 'buy' | 'sell') => {
    if (nextType === formData.type) return;
    setLimit(null);
    setPriceRangeError(null);
    setLimitError(false);
    onFormChange({
      type: nextType,
      fixedPrice: 0,
    });
  };

  // ── Fetch min/max whenever the selected currency changes ──
  useEffect(() => {
    if (!formData.withFlat) {
      setLimit(null);
      setPriceRangeError(null);
      setLimitError(false);
      return;
    }

    let cancelled = false;
    setLimit(null);
    setLimitError(false);
    setLimitLoading(true);

    (async () => {
      try {
        const res = await GetCurrencyLimitApi({
          currency: formData.withFlat,
          order_type: formData.type,
        });
        if (cancelled) return;

        if (!res?.error) {
          setLimit(res.data);
        } else {
          setLimit(null);
          setLimitError(true);
        }
      } catch {
        if (!cancelled) {
          setLimit(null);
          setLimitError(true);
        }
      } finally {
        if (!cancelled) setLimitLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [formData.withFlat, formData.type]);

  // ── Validate price against fetched min/max as it changes ──
  useEffect(() => {
    if (!limit || formData.fixedPrice <= 0) {
      setPriceRangeError(null);
      return;
    }

    const min = Number(limit.minimum_price);
    const max = limit.maximum_price === null ? null : Number(limit.maximum_price);
    const price = formData.fixedPrice;

    if (price < min) {
      setPriceRangeError(`Price must be at least ${min.toLocaleString()} ${formData.withFlat}.`);
    } else if (max !== null && price > max) {
      setPriceRangeError(`Price must not exceed ${max.toLocaleString()} ${formData.withFlat}.`);
    } else {
      setPriceRangeError(null);
    }
  }, [limit, formData.fixedPrice, formData.withFlat]);

  const formatLimit = (value: string | number | null) => {
    if (value === null || value === undefined) return '-';
    const n = Number(value);
    return Number.isNaN(n) ? '-' : n.toLocaleString(undefined, { maximumFractionDigits: 2 });
  };

  return (
    <>
      <div className="step-one-container border rounded-3 p-3 border-dark-light">

        {/* Buy / Sell toggle */}
        <div className={compact ? 'merchant-ad-side' : undefined} style={compact ? undefined : { display: 'contents' }}>
          {compact ? <span>I want to</span> : (
            <label className="w-100">I want to <span className="text-danger fs-4">*</span></label>
          )}
          <div className="tabs-container d-inline-block" role="group" aria-label="Ad side">
            {(['buy', 'sell'] as const).map(t => (
              <button
                key={t}
                className={`tab-button ${formData.type === t ? 'active' : ''}`}
                aria-pressed={formData.type === t}
                onClick={() => handleTypeChange(t)}
                type="button"
              >
                {compact && <i className={`fa-solid ${t === 'buy' ? 'fa-cart-shopping' : 'fa-arrow-up-from-bracket'}`} aria-hidden="true" />}
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Asset & Fiat */}
        <div className="form-row-custom">
          {!compact && <div className="form-group-custom">
            <label>Asset <span className="text-danger fs-4">*</span></label>
            <div className="token-selector">
              <div className="token-icon"><i className="fa-solid fa-chevron-down" /></div>
              <select
                className={`select-custom form-control-custom ${errors.asset ? 'is-invalid' : ''}`}
                value={formData.asset}
                onChange={e => onFormChange({ asset: e.target.value })}
              >
                <option value="">Select Asset</option>
                <option value="USDT">USDT</option>
              </select>
            </div>
            {errors.asset && <div className="invalid-feedback d-block">{errors.asset}</div>}
          </div>}

          {/* With Fiat */}
          <div className="form-group-custom">
            <label>
              {compact ? "Currency" : "Select Your Currency"} <span className="text-danger fs-4">*</span>
              {!compact && <span className="label-icon"><i className="fa-solid fa-circle-info" /></span>}
            </label>
            <div className="token-selector">
              {!compact && <div className="token-icon"><i className="fa-solid fa-chevron-down" /></div>}
              <select
                aria-label="Currency"
                className={`select-custom form-control-custom ${errors.withFlat ? 'is-invalid' : ''}`}
                value={formData.withFlat}
                onChange={e => onFormChange({ withFlat: e.target.value, fixedPrice: 0 })}
              >
                <option value="">Select Currency</option>
                {CURRENCIES.map(c => (
                  <option key={c.code} value={c.code}>{c.code} - {c.name}</option>
                ))}
              </select>
            </div>
            {errors.withFlat && <div className="invalid-feedback d-block">{errors.withFlat}</div>}
          </div>
        </div>

        {/* Fixed Price */}
        {formData.priceType === 'fixed' && (
          <div className="form-group-custom">
            <div className={compact ? 'merchant-ad-price-heading' : undefined}>
              <label>{formData.type === 'buy' ? 'Buy Price' : 'Sell Price'} <span className="text-danger fs-4">*</span></label>
              {compact && limit && (
                <small>Price range {formatLimit(limit.minimum_price)}–{formatLimit(limit.maximum_price)} {formData.withFlat}</small>
              )}
            </div>
            <div className={`number-input-group ${(errors.fixedPrice || priceRangeError) ? 'border border-danger rounded' : ''}`}>
              <button
                className="number-input-btn"
                onClick={() => onFormChange({ fixedPrice: Math.max(limit?.minimum_price ?? 0.01, Math.round((formData.fixedPrice - 0.01) * 100) / 100) })}
                type="button"
              >
                <i className="fa-solid fa-minus" />
              </button>
              <input
                type="number"
                aria-label={formData.type === 'buy' ? 'Buy Price' : 'Sell Price'}
                className="number-input-display"
                value={compact && priceFocused && formData.fixedPrice === 0 ? '' : formData.fixedPrice}
                onFocus={() => setPriceFocused(true)}
                onBlur={() => setPriceFocused(false)}
                onChange={e => onFormChange({ fixedPrice: parseFloat(e.target.value) || 0 })}
              />
              <button
                className="number-input-btn"
                onClick={() => onFormChange({ fixedPrice: formData.fixedPrice <= 0 && limit
                  ? limit.minimum_price
                  : Math.min(limit?.maximum_price ?? Number.MAX_SAFE_INTEGER, Math.round((formData.fixedPrice + 0.01) * 100) / 100) })}
                type="button"
              >
                <i className="fa-solid fa-plus" />
              </button>
            </div>
            {(errors.fixedPrice || priceRangeError) && (
              <div className="invalid-feedback d-block">{errors.fixedPrice || priceRangeError}</div>
            )}
            {limitError && <div className="invalid-feedback d-block">The live price range is unavailable for this currency and side.</div>}
          </div>
        )}

        {/* Price display */}
        {!compact && <div className="price-display-row">
          <div className="price-display-item">
            <div className="price-label">Your Price</div>
            <div className="price-value"> {formData?.withFlat || 'USD'} {formData.fixedPrice.toFixed(2)}</div>
          </div>
          <div className="price-display-item">
            <div className="price-label">Minimum Currency Price</div>
            <div className="price-value">
              {limitLoading ? '...' : `${formatLimit(limit?.minimum_price ?? null)} ${formData.withFlat}`}
            </div>
            {limit && <small>API {formatLimit(limit.base_rate)} + {formatLimit(limit.min_amount)}</small>}
          </div>
          <div className="price-display-item">
            <div className="price-label">Maximum Currency Price</div>
            <div className="price-value">
              {limitLoading ? '...' : `${formatLimit(limit?.maximum_price ?? null)} ${formData.withFlat}`}
            </div>
            {limit && limit.maximum_price !== null && <small>API {formatLimit(limit.base_rate)} + {formatLimit(limit.max_amount)}</small>}
          </div>
        </div>}

      </div>

      {!compact && <Link href="#" className="help-guide-link">
        <span className="help-icon"><i className="fa-regular fa-circle-question" /></span>
        Help &amp; Guide
      </Link>}
    </>
  );
}
