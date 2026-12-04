'use client';

import { formatUsdLabel } from "@/utils/formatUsdLabel";
import { createUserPaymentMethod, getUserPaymentMethods, updateUserPaymentMethod } from '@/app/api/common';
import { StepErrors } from '@/app/dashboard/ads/AdsPage';
import { ModalMode, PaymentFormData, UserPaymentMethod } from '@/types/P2PProfileTypes';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-toastify';
import PaymentModal from '../p2pProfile/Paymentmodal';
import PaymentMethodLabel from './PaymentMethodLabel';

const CURRENCIES = [
  { code: 'USD', name: 'US Dollar', icon: '$' },
  { code: 'EUR', name: 'Euro', icon: '€' },
  { code: 'GBP', name: 'British Pound', icon: '£' },
  { code: 'BDT', name: 'Bangladeshi Taka', icon: '৳' },
  { code: 'INR', name: 'Indian Rupee', icon: '₹' },
  { code: 'PKR', name: 'Pakistani Rupee', icon: '₨' },
  { code: 'AUD', name: 'Australian Dollar', icon: '$' },
  { code: 'CAD', name: 'Canadian Dollar', icon: '$' },
  { code: 'JPY', name: 'Japanese Yen', icon: '¥' },
  { code: 'CNY', name: 'Chinese Yuan', icon: '¥' },
  { code: 'CHF', name: 'Swiss Franc', icon: 'CHF' },
];

interface StepTwoProps {
  compact?: boolean;
  minimumAssetAmount?: number;
  minimumOrderAssetAmount?: number;
  maximumAssetAmount?: number;
  formData: {
    totalAmount: string;
    orderLimitMin: number;
    orderLimitMax: number;
    paymentTimeLimit: string;
    paymentMethodId?: number;
    paymentMethodIds?: number[];
    type: 'buy' | 'sell';
    fixedPrice?: number;
    withFlat?: string;
    asset?: string;
  };
  onFormChange: (data: Partial<StepTwoProps['formData']>) => void;
  errors?: StepErrors;
}

export default function StepTwo({ formData, onFormChange, errors = {}, compact = false, minimumAssetAmount, minimumOrderAssetAmount, maximumAssetAmount }: StepTwoProps) {
  const minimumErrorId = useId();
  const maximumErrorId = useId();
  const paymentOptionsId = useId();
  const paymentPickerButton = useRef<HTMLButtonElement>(null);
  const [paymentPickerOpen, setPaymentPickerOpen] = useState(false);
  const [modalMode,      setModalMode]      = useState<ModalMode | null>(null);
  const [editTarget,     setEditTarget]     = useState<UserPaymentMethod | undefined>();
  const [methods,        setMethods]        = useState<UserPaymentMethod[]>([]);
  const [loadingMethods, setLoadingMethods] = useState(false);
  const [saving,         setSaving]         = useState(false);

  // Only the TOTAL AMOUNT field switches to asset-wise input for sell ads.
  // Order Limit Min/Max always stay fiat (currency)-wise input, for both
  // buy and sell — same behavior as before, on purpose.
  const isSell = formData.type === 'sell';
  const totalAmountError = errors.totalAmount || (minimumAssetAmount !== undefined && formData.totalAmount
    && Number(Number(formData.totalAmount).toFixed(8)) < minimumAssetAmount
      ? `Minimum ad amount is ${minimumAssetAmount} USD.`
      : undefined);

  // ─── Local "typed" state ────────────────────────────────────────────────
  // totalAmountInput: fiat for buy, asset for sell (see isSell above).
  // orderLimitMin/MaxInput: always fiat (currency), for both buy and sell.
  // formData.totalAmount / orderLimitMin / orderLimitMax always keep storing
  // the asset amount, exactly like before — nothing downstream changes.
  const [totalAmountInput,   setTotalAmountInput]   = useState('');
  const [orderLimitMinInput, setOrderLimitMinInput] = useState('');
  const [orderLimitMaxInput, setOrderLimitMaxInput] = useState('');

  const closeModal = () => { setModalMode(null); setEditTarget(undefined); };

  const price = formData.fixedPrice ?? 0.004;

  // ─── Currency icon lookup (shown as a prefix right before the amount) ─────
  const fiatIcon = CURRENCIES.find(c => c.code === (formData?.withFlat || 'BDT'))?.icon ?? '';
  const assetIcon = '$';
  const assetLabel = compact ? formatUsdLabel(formData.asset || 'USD') : formData.asset || 'USDT';

  // Total Amount: swaps prefix/suffix for sell (asset-wise).
  const totalInputPrefix = isSell ? assetIcon : fiatIcon;
  const totalInputSuffixLabel = isSell ? assetLabel : (formData?.withFlat || 'BDT');
  const totalHelpSuffixLabel = isSell ? (formData?.withFlat || 'BDT') : assetLabel;

  // Order Limit Min/Max: always fiat-wise (currency), regardless of buy/sell.
  const limitInputPrefix = fiatIcon;
  const limitInputSuffixLabel = formData?.withFlat || 'BDT';
  const limitHelpSuffixLabel = assetLabel;

  // ─── One-time sync from formData (e.g. when editing an existing ad) ───────
  useEffect(() => {
    if (formData.totalAmount) {
      const assetVal = parseFloat(formData.totalAmount);
      setTotalAmountInput(isSell ? formData.totalAmount : (assetVal * price).toFixed(2));
    }
    if (formData.orderLimitMin) {
      setOrderLimitMinInput((formData.orderLimitMin * price).toFixed(2));
    }
    if (formData.orderLimitMax) {
      setOrderLimitMaxInput((formData.orderLimitMax * price).toFixed(2));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Input change handlers ─────────────────────────────────────────────

  // Total Amount: SELL -> typed value IS the asset amount, store directly.
  //               BUY  -> typed value is fiat, convert to asset before storing.
  const maximumInput = maximumAssetAmount === undefined
    ? undefined
    : Math.floor((isSell ? maximumAssetAmount : maximumAssetAmount * price) * 100 + 1e-8) / 100;

  const handleTotalAmountInputChange = (val: string) => {
    if (maximumInput !== undefined && Number(val) > maximumInput) val = maximumInput.toFixed(2);
    setTotalAmountInput(val);
    if (isSell) {
      onFormChange({ totalAmount: val });
    } else {
      const assetVal = val && price ? (parseFloat(val) / price).toString() : '';
      onFormChange({ totalAmount: assetVal });
    }
  };

  // Order Limit Min/Max: always fiat typed -> convert to asset before storing.
  const handleOrderLimitMinInputChange = (val: string) => {
    setOrderLimitMinInput(val);
    const assetVal = val && price ? parseFloat(val) / price : 0;
    onFormChange({ orderLimitMin: assetVal || 0 });
  };

  const handleOrderLimitMaxInputChange = (val: string) => {
    setOrderLimitMaxInput(val);
    const assetVal = val && price ? parseFloat(val) / price : 0;
    onFormChange({ orderLimitMax: assetVal || 0 });
  };

  // ─── Equivalent shown under each input ─────────────────────────────────

  // Total Amount: SELL -> input is asset, show fiat equivalent (asset * price).
  //               BUY  -> input is fiat, show asset equivalent (fiat / price).
  const totalHelpEquivalent = totalAmountInput && price
    ? (isSell ? (parseFloat(totalAmountInput) * price) : (parseFloat(totalAmountInput) / price)).toFixed(2)
    : '0';

  // Order Limit Min/Max: input is always fiat, show asset equivalent (fiat / price).
  const minHelpEquivalent = orderLimitMinInput && price
    ? (parseFloat(orderLimitMinInput) / price).toFixed(2)
    : '0';
  const maxHelpEquivalent = orderLimitMaxInput && price
    ? (parseFloat(orderLimitMaxInput) / price).toFixed(2)
    : '0';

  // ─── Load payment methods ──────────────────────────────────────────────────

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

  // ─── Handle modal submit (add / edit) ──────────────────────────────────────

  const handleModalSubmit = async (data: PaymentFormData) => {
    if (saving) return;
    setSaving(true);
    try {
      if (modalMode === 'add') {
        const res = await createUserPaymentMethod(data);
        toast.success('Payment method added successfully.');
        setMethods(prev => [res.data, ...prev]);
      } else if (modalMode === 'edit' && editTarget) {
        const res = await updateUserPaymentMethod(editTarget.id, data);
        const updatedMethod: UserPaymentMethod = res.data;
        setMethods(prev => prev.map(method => method.id === editTarget.id ? updatedMethod : method));
        const matchesCurrency = updatedMethod.currency_name?.toUpperCase() === formData.withFlat?.toUpperCase();
        if (!matchesCurrency) {
          onFormChange({ paymentMethodIds: selectedMethodIds.filter(id => id !== editTarget.id) });
        } else if (updatedMethod.sell_method_id !== editTarget.sell_method_id) {
          const duplicateIds = selectedMethods.filter(method => method.sell_method_id === updatedMethod.sell_method_id)
            .map(method => method.id);
          onFormChange({ paymentMethodIds: selectedMethodIds.filter(id => !duplicateIds.includes(id)) });
        }
        toast.success('Payment method updated successfully.');
      }
      closeModal();
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? e?.message ?? 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const paymentModal = modalMode !== null && (
    <PaymentModal
      mode={modalMode}
      initialData={editTarget}
      onClose={closeModal}
      onSubmit={handleModalSubmit}
    />
  );

  const selectedMethodIds = formData.paymentMethodIds ?? [];
  const availableMethods = methods.filter(method =>
    method.is_active && method.currency_name?.toUpperCase() === formData.withFlat?.toUpperCase()
  );
  const selectedMethods = selectedMethodIds
    .map(id => availableMethods.find(method => method.id === id))
    .filter(method => method !== undefined);
  const selectedMethodTypes = new Set(selectedMethods.map(method => method.sell_method_id));
  const unselectedMethods = availableMethods.filter(method => !selectedMethodIds.includes(method.id)
    && (selectedMethodIds.length < 5 || selectedMethodTypes.has(method.sell_method_id)));
  const paymentPickerDisabled = loadingMethods || !unselectedMethods.length;
  const paymentPickerText = loadingMethods ? 'Loading methods…' : !formData.withFlat ? 'Select a currency first'
    : !availableMethods.length ? 'No active methods for this currency'
    : !unselectedMethods.length && selectedMethodIds.length >= 5 ? '5 methods selected'
    : !unselectedMethods.length ? 'All available methods selected' : 'Select payment method';

  const selectPaymentMethod = (method: UserPaymentMethod) => {
    const matchingIds = selectedMethods.filter(selected => selected.sell_method_id === method.sell_method_id)
      .map(selected => selected.id);
    onFormChange({
      paymentMethodIds: matchingIds.length
        ? selectedMethodIds.filter(id => !matchingIds.includes(id) || id === matchingIds[0])
          .map(id => id === matchingIds[0] ? method.id : id)
        : [...selectedMethodIds, method.id],
    });
  };
  const minOrderError = minimumOrderAssetAmount !== undefined && price > 0 && orderLimitMinInput !== ''
    && Number(formData.orderLimitMin.toFixed(8)) < minimumOrderAssetAmount
    ? `Minimum order limit is ${minimumOrderAssetAmount} USD (${(minimumOrderAssetAmount * price).toFixed(2)} ${limitInputSuffixLabel}).`
    : errors.orderLimitMin;
  const maxOrderError = compact && price > 0 && (
    Math.round(formData.orderLimitMax * 1e8) > Math.round(Number(formData.totalAmount) * 1e8)
  ) ? 'Maximum order amount cannot exceed the total ad amount.' : errors.orderLimitMax;
  const maxAllowedFiat = price > 0 && Number(totalAmountInput) > 0
    ? Math.floor((Number(totalAmountInput) * (isSell ? price : 1)) * 100 + 1e-8) / 100
    : 0;

  return (
    <>
      <div className="step-two-container border rounded-3 p-3 border-dark-light">

        {/* Total Amount */}
        <div className="form-group-custom">
          <label>
            Total {formData.type === 'buy' ? 'Buy' : 'Sell'} Amount{' '}
            <span className="text-danger fs-4">*</span>
          </label>
          <div className="total-amount-row">
            <div
              className={`inputWrap w-100 w-md-50 rounded bg-dark ${totalAmountError ? 'border border-danger' : ''}`}
              style={{ position: 'relative' }}
            >
              <span
                className="ccyPrefix text-white"
                style={{
                  position: 'absolute',
                  left: 14,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  fontWeight: 700,
                  pointerEvents: 'none',
                }}
              >
                {totalInputPrefix}
              </span>
              <input
                type="number"
                className="input fw-5 text-light placeholder-texr-color"
                placeholder={`Enter Amount`}
                value={totalAmountInput}
                aria-label={isSell ? 'Total Sell Amount' : 'Total Buy Amount'}
                min={0}
                max={maximumInput}
                disabled={compact && !isSell && price <= 0}
                onChange={e => handleTotalAmountInputChange(e.target.value)}
                style={{ paddingLeft: 32 }}
                step="any"
              />
              <div className="inputRight"><span className="ccyText text-white">{totalInputSuffixLabel}</span></div>
            </div>
          </div>
          {maximumInput !== undefined && (
            <button type="button" className="merchant-ad-max" disabled={!isSell && price <= 0} onClick={() => handleTotalAmountInputChange(maximumInput.toFixed(2))}>
              Max {maximumInput.toLocaleString()} {totalInputSuffixLabel}
            </button>
          )}
          {totalAmountError
            ? <div className="invalid-feedback d-block" role="alert">{totalAmountError}</div>
            : <div className="help-text">≈ {totalHelpEquivalent} {totalHelpSuffixLabel}</div>
          }
        </div>

        {/* Order Limit */}
        <div className="form-group-custom">
          <label>Order Limit <span className="text-danger fs-4">*</span></label>
          <div className="order-limit-row">
            <span>Min</span>
            <div>
              <div className="d-flex align-items-center gap-2">
                <div style={{ position: 'relative' }}>
                  <span
                    className="ccyPrefix text-white"
                    style={{
                      position: 'absolute',
                      left: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontWeight: 700,
                      pointerEvents: 'none',
                    }}
                  >
                    {limitInputPrefix}
                  </span>
                  <input
                    type="number"
                    className={`form-control-custom ps-5 bg-dark ${minOrderError ? 'is-invalid border-danger' : ''}`}
                    value={orderLimitMinInput}
                    aria-label="Minimum order amount"
                    aria-invalid={Boolean(minOrderError)}
                    aria-describedby={minOrderError ? minimumErrorId : undefined}
                    disabled={compact && price <= 0}
                    onChange={e => handleOrderLimitMinInputChange(e.target.value)}
                    style={{ paddingLeft: 26 }}
                  />
                </div>
                {limitInputSuffixLabel}
              </div>
              {minOrderError
                ? <div id={minimumErrorId} className="invalid-feedback d-block" role="alert">{minOrderError}</div>
                : <div className="help-text">≈ {minHelpEquivalent} {limitHelpSuffixLabel}</div>
              }
            </div>

            <span className="order-limit-dash pb-4">-</span>

            <span>Max</span>
            <div className={compact ? "merchant-ad-order-max-field" : undefined}>
              <div className="d-flex align-items-center gap-2">
                <div style={{ position: 'relative' }}>
                  <span
                    className="ccyPrefix text-white"
                    style={{
                      position: 'absolute',
                      left: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      fontWeight: 700,
                      pointerEvents: 'none',
                    }}
                  >
                    {limitInputPrefix}
                  </span>
                  <input
                    type="number"
                    className={`form-control-custom ps-5 bg-dark ${maxOrderError ? 'is-invalid border-danger' : ''}`}
                    value={orderLimitMaxInput}
                    aria-label="Maximum order amount"
                    aria-invalid={Boolean(maxOrderError)}
                    aria-describedby={maxOrderError ? maximumErrorId : undefined}
                    disabled={compact && price <= 0}
                    onChange={e => handleOrderLimitMaxInputChange(e.target.value)}
                    style={{ paddingLeft: 26 }}
                  />
                </div>
                {limitInputSuffixLabel}
              </div>
              {maxOrderError
                ? <div id={maximumErrorId} className="invalid-feedback d-block" role="alert">{maxOrderError}</div>
                : ((!compact || (price > 0 && Number(orderLimitMaxInput) > 0)) && (
                  <div className="help-text">≈ {maxHelpEquivalent} {limitHelpSuffixLabel}</div>
                ))
              }
              {compact && maxAllowedFiat > 0 && (
                <div className="merchant-ad-order-max">Max allowed {maxAllowedFiat.toFixed(2)} {limitInputSuffixLabel}</div>
              )}
            </div>
          </div>
        </div>

        {/* Add Payment Method */}
        {!compact && <div className="form-group-custom">
          <label>Payment Method</label>
          <p className="payment-hint">Select up to 5 methods</p>
          <button className="add-button" type="button" onClick={() => setModalMode('add')}>
            <span className="add-button-icon"><i className="fa-solid fa-plus" /></span>
            Add
          </button>
        </div>}

        {/* Select Payment Method */}
        <div className="mb-4">
          <div className={compact ? 'merchant-ad-payment-label' : undefined}>
            <label>{compact ? 'Payment Method' : 'Select Payment Method'} <span className="text-danger fs-4">*</span></label>
            {compact && (
              <button type="button" className="merchant-ad-add-method" onClick={() => setModalMode('add')}>
                <i className="fa-solid fa-plus" aria-hidden="true" /> Add method
              </button>
            )}
          </div>
          {compact ? (
            <>
              <div className="merchant-ad-method-picker"
                onBlur={event => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setPaymentPickerOpen(false);
                }}
                onKeyDown={event => {
                  if (event.key !== 'Escape' || !paymentPickerOpen) return;
                  event.stopPropagation();
                  setPaymentPickerOpen(false);
                  paymentPickerButton.current?.focus();
                }}>
                <button
                  ref={paymentPickerButton}
                  type="button"
                  className={`merchant-ad-method-trigger ${errors.paymentMethodIds ? 'is-invalid' : ''}`}
                  aria-expanded={paymentPickerOpen && !paymentPickerDisabled}
                  aria-controls={paymentOptionsId}
                  disabled={paymentPickerDisabled}
                  onClick={() => setPaymentPickerOpen(open => !open)}
                >
                  <i className="fa-regular fa-credit-card" aria-hidden="true" />
                  <span>{paymentPickerText}</span>
                  <i className="fa-solid fa-chevron-down" aria-hidden="true" />
                </button>
                <div id={paymentOptionsId} className="merchant-ad-method-menu" role="group"
                  aria-label="Available payment methods" hidden={!paymentPickerOpen || paymentPickerDisabled}>
                  {paymentPickerOpen && unselectedMethods.map(method => {
                    const account = method.walletNumber || method.accountNumber
                      || method.field_values?.walletNumber || method.field_values?.accountNumber;
                    const replacesAccount = selectedMethodTypes.has(method.sell_method_id);
                    return (
                      <button key={method.id} type="button" title={replacesAccount ? 'Replace selected account' : 'Add to this ad'} onClick={() => {
                        setPaymentPickerOpen(false);
                        paymentPickerButton.current?.focus();
                        selectPaymentMethod(method);
                      }}>
                        <PaymentMethodLabel method={method} />
                        {account && <small>•••• {account.slice(-4)}</small>}
                        <i className={`fa-solid ${replacesAccount ? 'fa-right-left' : 'fa-plus'}`} aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>
              {selectedMethods.length > 0 && (
                <div className="merchant-ad-selected-methods" role="group" aria-label="Selected payment methods">
                  {selectedMethods.map(method => (
                    <div key={method.id} className="merchant-ad-selected-method">
                      <PaymentMethodLabel method={method} />
                      <button type="button" aria-label={`Edit ${method.method_name}`} title={`Edit ${method.method_name}`}
                        onClick={() => { setEditTarget(method); setModalMode('edit'); }}>
                        <i className="fa-solid fa-pen" aria-hidden="true" />
                      </button>
                      <button type="button" aria-label={`Remove ${method.method_name} from this ad`} title="Remove from ad"
                        onClick={() => onFormChange({ paymentMethodIds: selectedMethodIds.filter(id => id !== method.id) })}>
                        <i className="fa-solid fa-xmark" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {selectedMethodIds.some(id => !availableMethods.some(method => method.id === id)) && !loadingMethods && (
                <button type="button" className="merchant-ad-max" onClick={() => onFormChange({
                  paymentMethodIds: selectedMethodIds.filter(id => availableMethods.some(method => method.id === id)),
                })}>Remove unavailable methods</button>
              )}
              {(errors.paymentMethodIds || errors.paymentMethodId) && (
                <div className="invalid-feedback d-block">{errors.paymentMethodIds || errors.paymentMethodId}</div>
              )}
            </>
          ) : (
            <>
              <select
                aria-label="Payment method"
                className={`select-custom form-control-custom w-100 w-md-25 d-block ${errors.paymentMethodId ? 'is-invalid' : ''}`}
                value={formData.paymentMethodId ?? 0}
                onChange={e => onFormChange({ paymentMethodId: Number(e.target.value) })}
                disabled={loadingMethods}
              >
                <option value={0}>{loadingMethods ? 'Loading...' : 'Select Payment Method'}</option>
                {methods.map(m => (
                  <option key={m.id} value={m.id}>
                    {m?.method_name} - {m?.walletNumber} {m?.bankName}
                  </option>
                ))}
              </select>
              {errors.paymentMethodId && (
                <div className="invalid-feedback d-block">{errors.paymentMethodId}</div>
              )}
            </>
          )}
        </div>

        {/* Payment Time Limit */}
        <div className={`form-group-custom ${compact ? 'merchant-ad-order-time' : ''}`}>
          <label>Order Time Limit <span className="text-danger fs-4">*</span></label>
          <select
            aria-label="Order time"
            className={`select-custom form-control-custom w-100 ${compact ? '' : 'w-md-25'} ${errors.paymentTimeLimit ? 'is-invalid' : ''}`}
            value={formData.paymentTimeLimit}
            onChange={e => onFormChange({ paymentTimeLimit: e.target.value })}
          >
            <option value="">Select Time Limit</option>
            {Array.from({ length: 144 }, (_, i) => (i + 1) * 5).map(t => (
              <option key={t} value={t}>{t} min</option>
            ))}
          </select>
          {errors.paymentTimeLimit && (
            <div className="invalid-feedback d-block">{errors.paymentTimeLimit}</div>
          )}
        </div>

      </div>

      {paymentModal && (compact ? createPortal(
        <div onSubmit={event => event.stopPropagation()}>{paymentModal}</div>,
        document.body,
      ) : paymentModal)}
    </>
  );
}
