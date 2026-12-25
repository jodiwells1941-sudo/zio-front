"use client";

import Image from "next/image";
import CountdownRing from "@/components/containers/CountdownRing";
import Link from "next/link";
import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { changeVerificationEmail, getResendStatus, resendVerificationEmail, verifyOtp } from "@/app/api/auth";
import { login, PENDING_VERIFICATION_TOKEN_KEY } from "@/utils/auth";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";
import styles from "@/app/verify-email/verifyEmail.module.css";

function messageFrom(error: unknown) {
  if (error && typeof error === "object" && "response" in error) {
    const data = (error as { response?: { data?: { message?: string } } }).response?.data;
    if (data?.message) return data.message;
  }
  return error instanceof Error ? error.message : "Please try again.";
}

export default function VerifyEmailFlow({ initialEmail }: { initialEmail: string }) {
  const router = useRouter();
  const [email, setEmail] = useState(initialEmail);
  const [newEmail, setNewEmail] = useState("");
  const [changingEmail, setChangingEmail] = useState(false);
  const [digits, setDigits] = useState(["", "", "", ""]);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [timerDuration, setTimerDuration] = useState(60);
  const [statusReady, setStatusReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    getResendStatus().then(response => {
      const remaining = Math.max(0, Number(response?.retry_after || 0));
      setTimerDuration(Math.max(60, remaining));
      setSecondsLeft(remaining);
    }).catch(() => setSecondsLeft(0)).finally(() => setStatusReady(true));
  }, []);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft(value => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft]);

  function updateDigit(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    setDigits(previous => previous.map((item, position) => position === index ? digit : item));
    if (digit && index < 3) inputs.current[index + 1]?.focus();
  }

  function onDigitKey(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) inputs.current[index - 1]?.focus();
  }

  function onPaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4).split("");
    setDigits(Array.from({ length: 4 }, (_, index) => pasted[index] || ""));
    inputs.current[Math.min(pasted.length, 3)]?.focus();
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (digits.join("").length !== 4) { toast.error("Enter the complete 4-digit code."); return; }
    setBusy(true);
    try {
      const response = await verifyOtp(digits.join(""));
      if (response?.error || !response?.data?.access_token || !response?.data?.user) {
        throw new Error(response?.message || "Verification failed.");
      }
      const session = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: response.data.access_token }),
      });
      if (!session.ok) throw new Error('Email verified, but your login session could not be created. Please sign in.');
      await login(response.data.access_token, response.data.user);
      sessionStorage.removeItem(PENDING_VERIFICATION_TOKEN_KEY);
      toast.success("Email verified successfully. You are signed in.");
      router.replace('/dashboard');
    } catch (caught) {
      toast.error(messageFrom(caught));
      setDigits(["", "", "", ""]);
      inputs.current[0]?.focus();
    } finally { setBusy(false); }
  }

  async function resend() {
    if (!statusReady || secondsLeft > 0 || busy) return;
    setBusy(true);
    try {
      const response = await resendVerificationEmail();
      if (response?.status !== true) throw new Error(response?.message || "Could not resend the code.");
      const remaining = Math.max(0, Number(response?.retry_after || 60));
      setTimerDuration(Math.max(60, remaining));
      setSecondsLeft(remaining);
      setDigits(["", "", "", ""]);
      toast.success("A new code was sent to your email.");
    } catch (caught) { toast.error(messageFrom(caught)); }
    finally { setBusy(false); }
  }

  async function changeEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())) {
      toast.error("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setSendingCode(true);
    try {
      const response = await changeVerificationEmail(newEmail.trim());
      setEmail(newEmail.trim());
      setChangingEmail(false);
      setDigits(["", "", "", ""]);
      const remaining = Math.max(0, Number(response?.retry_after || 60));
      setTimerDuration(Math.max(60, remaining));
      setSecondsLeft(remaining);
      toast.success(response?.message || "A code was sent to your new email.");
      window.history.replaceState(null, "", `/verify-email?email=${encodeURIComponent(newEmail.trim())}`);
    } catch (caught) { toast.error(messageFrom(caught)); }
    finally { setSendingCode(false); setBusy(false); }
  }

  return <main className={styles.main}>
    <div className={styles.container}>
      <div className={styles.columns}>
        <section className={styles.panel} aria-label="Verify your email">
          <div className={styles.intro}>
            <div className={styles.introIcon} aria-hidden="true"><Image src="/images/authentication/verify-email-icon.png" width={1024} height={1024} alt="" sizes="128px" /></div>
            <h1>Verify Your <em>Email</em></h1><p>Enter the 4-digit verification code sent to your email address.</p>
          </div>
          <div className={styles.emailBar}><i className="ti ti-mail" aria-hidden="true" /><span>Code sent to: <strong>{email || "your email"}</strong></span><button type="button" onClick={() => setChangingEmail(value => !value)} disabled={busy}><i className="ti ti-pencil" aria-hidden="true" /> Change Email</button></div>
          {changingEmail && <form className={styles.changeForm} onSubmit={changeEmail} noValidate><label htmlFor="new-verification-email">New email address</label><input id="new-verification-email" type="email" value={newEmail} onChange={event => setNewEmail(event.target.value)} required disabled={sendingCode} placeholder="Enter your new email" /><button type="submit" disabled={busy} aria-busy={sendingCode}>{sendingCode ? <><i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> Sending Code…</> : "Save & Send Code"}</button></form>}
          <form onSubmit={verify} className={styles.verifyForm}><label>Enter Verification Code</label><div className={styles.otpBoxes}>{digits.map((digit, index) => <input key={index} ref={element => { inputs.current[index] = element; }} value={digit} onChange={event => updateDigit(index, event.target.value)} onKeyDown={event => onDigitKey(index, event)} onPaste={onPaste} type="text" inputMode="numeric" autoComplete={index === 0 ? "one-time-code" : "off"} maxLength={1} aria-label={`Verification digit ${index + 1}`} />)}</div>
            <p className={styles.security}><Image src="/images/authentication/verification-security-shield.svg" width={28} height={32} alt="" /> Never share your verification code with anyone.</p>
            <button className={styles.primary} type="submit" disabled={busy || digits.some(digit => !digit)}><Image src="/images/authentication/verification-action-shield.svg" width={34} height={38} alt="" /> {busy ? "Verifying…" : "Verify Email"} <i className="ti ti-arrow-narrow-right" aria-hidden="true" /></button>
          </form>
          <div className={styles.resendRow}><CountdownRing secondsLeft={secondsLeft} duration={timerDuration} /><span>Didn’t receive the code? <button type="button" onClick={resend} disabled={!statusReady || secondsLeft > 0 || busy}>Resend Code</button></span></div>
          <p className={styles.help}>Having trouble? <Link href="/contact-us">Contact Support</Link></p><p className={styles.signIn}>Already Verified? <Link href="/sign-in">Sign In</Link></p>
        </section>
        <div className={styles.art} aria-hidden="true"><Image src="/images/authentication/verify-email-art.png" width={1254} height={1254} alt="" priority sizes="(max-width: 991px) 0px, 43vw" /></div>
      </div>
    </div>
  </main>;
}
