"use client";

import { FormEvent, useEffect, useId, useRef, useState } from "react";
import { toast } from "react-toastify";
import { getAd, updateMerchantAdAmount, type P2pAdsData } from "@/app/api/p2padsapi";
import { formatUsdLabel } from "@/utils/formatUsdLabel";
import styles from "./MerchantAdAmountModal.module.css";

type Props = {
  ad: P2pAdsData;
  onClose: () => void;
  onAmountChanged: (id: number, amount: number) => void;
};

export default function MerchantAdAmountModal({ ad, onClose, onAmountChanged }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const errorId = useId();
  const currency = formatUsdLabel(ad.asset || "USD");
  const [currentAmount, setCurrentAmount] = useState(Number(ad.total_amount));
  const [amount, setAmount] = useState(String(ad.total_amount));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { dialog.current?.showModal(); }, []);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    if (!amount.trim() || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }

    setError("");
    setSaving(true);
    try {
      const response = await updateMerchantAdAmount(ad.id, {
        total_amount: amount,
        expected_total_amount: currentAmount,
      });
      onAmountChanged(ad.id, Number(response.data.total_amount));
      onClose();
      toast.success("Ad amount updated.");
    } catch (err) {
      const response = (err as { response?: { status?: number; data?: { message?: string; errors?: Record<string, string[]> } } }).response;
      if (response?.status === 409) {
        const latest = await getAd(ad.id).catch(() => null);
        if (latest?.data) {
          const updated = Number(latest.data.total_amount);
          setCurrentAmount(updated);
          setAmount(String(updated));
          onAmountChanged(ad.id, updated);
          setError("The available amount changed. Enter the new amount you want to save.");
          return;
        }
      }
      setError(response?.data?.errors?.total_amount?.[0] ?? response?.data?.message ?? "Could not update the ad amount.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog ref={dialog} className={`${styles.dialog} ${ad.type === "sell" ? styles.sell : ""}`}
      aria-labelledby={title} onCancel={event => { event.preventDefault(); if (!saving) onClose(); }}>
      <form onSubmit={save} noValidate>
        <header className={styles.header}>
          <h2 id={title}>Edit {ad.type === "buy" ? "Buy" : "Sell"} Amount</h2>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close">
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </header>
        <p className={styles.current}>Available now <strong>{currentAmount.toLocaleString(undefined, { maximumFractionDigits: 8 })} {currency}</strong></p>
        <label className={styles.field}>
          New available amount ({currency})
          <input type="number" inputMode="decimal" step="any" autoFocus value={amount} disabled={saving}
            onChange={event => { setAmount(event.target.value); setError(""); }}
            aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} />
        </label>
        {error && <p id={errorId} className={styles.error} role="alert">{error}</p>}
        <footer className={styles.actions}>
          <button type="button" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" disabled={saving || Number(amount) === currentAmount}>{saving ? "Saving…" : "Save Amount"}</button>
        </footer>
      </form>
    </dialog>
  );
}
