"use client";

import { FormEvent, useEffect, useId, useRef, useState } from "react";
import { toast } from "react-toastify";
import { getAd, getMerchantAdAmountUnit, updateMerchantAdAmount, type P2pAdsData } from "@/app/api/p2padsapi";
import styles from "./MerchantAdAmountModal.module.css";

type Props = {
  ad: P2pAdsData;
  onClose: () => void;
  onAdChanged: (ad: P2pAdsData) => void;
};

function editableAmount(ad: P2pAdsData): string {
  const { rate } = getMerchantAdAmountUnit(ad);
  if (!Number.isFinite(rate) || rate <= 0) return "";
  const amount = Number(ad.total_amount) * rate;
  return ad.type === "buy" ? amount.toFixed(2) : String(amount);
}

export default function MerchantAdAmountModal({ ad, onClose, onAdChanged }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const errorId = useId();
  const [currentAd, setCurrentAd] = useState(ad);
  const [amount, setAmount] = useState(() => editableAmount(ad));
  const { currency, rate } = getMerchantAdAmountUnit(currentAd);
  const isBuy = currentAd.type === "buy";
  const precision = isBuy ? 2 : 6;
  const validRate = Number.isFinite(rate) && rate > 0;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { dialog.current?.showModal(); }, []);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || !validRate || Number(amount) === Number(editableAmount(currentAd))) return;
    if (!amount.trim() || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    if (Number(amount) !== Number(Number(amount).toFixed(precision))) {
      setError(`Enter an amount with up to ${precision} decimal places.`);
      return;
    }
    setError("");
    setSaving(true);
    try {
      const response = await updateMerchantAdAmount(ad.id, {
        total_amount: (Number(amount) / rate).toFixed(isBuy ? 8 : 6),
        expected_total_amount: Number(currentAd.total_amount),
        expected_type: currentAd.type,
        ...(isBuy ? { expected_fixed_price: rate, expected_with_fiat: currency } : {}),
      });
      onAdChanged(response.data);
      onClose();
      toast.success("Ad amount updated.");
    } catch (err) {
      const response = (err as { response?: { status?: number; data?: { message?: string; errors?: Record<string, string[]> } } }).response;
      if (response?.status === 409) {
        const latest = await getAd(ad.id).catch(() => null);
        if (latest?.data) {
          const updated: P2pAdsData = latest.data;
          setCurrentAd(updated);
          setAmount(editableAmount(updated));
          onAdChanged(updated);
          setError("The available amount or ad terms changed. Review the updated values before saving.");
          return;
        }
      }
      setError(response?.data?.errors?.total_amount?.[0] ?? response?.data?.message ?? "Could not update the ad amount.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog ref={dialog} className={`${styles.dialog} ${isBuy ? "" : styles.sell}`}
      aria-labelledby={title} onCancel={event => { event.preventDefault(); if (!saving) onClose(); }}>
      <form onSubmit={save} noValidate>
        <header className={styles.header}>
          <h2 id={title}>Edit {isBuy ? "Buy" : "Sell"} Amount</h2>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close">
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </header>
        <p className={styles.current}>Available now <strong>{validRate ? `${Number(editableAmount(currentAd)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: isBuy ? 2 : 8 })} ${currency}` : "—"}</strong></p>
        {isBuy && <p className={styles.current}>Ad rate <strong>{validRate ? `1 USD = ${rate.toFixed(2)} ${currency}` : "Unavailable"}</strong></p>}
        <label className={styles.field}>
          New available amount ({currency})
          <input type="number" inputMode="decimal" step={isBuy ? "0.01" : "0.000001"} autoFocus value={amount} disabled={saving || !validRate}
            onChange={event => { setAmount(event.target.value); setError(""); }}
            aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} />
        </label>
        {error && <p id={errorId} className={styles.error} role="alert">{error}</p>}
        <footer className={styles.actions}>
          <button type="button" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" disabled={saving || !validRate || Number(amount) === Number(editableAmount(currentAd))}>
            {saving ? "Saving…" : "Save Amount"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
