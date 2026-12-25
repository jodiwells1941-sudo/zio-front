"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { completePasswordReset, requestPasswordResetLink, verifyPasswordResetCode } from "@/app/api/auth";
import styles from "@/app/verify-email/verifyEmail.module.css";

function messageFrom(error: unknown) {
  if (error && typeof error === "object" && "response" in error) {
    const data = (error as { response?: { data?: { message?: string } } }).response?.data;
    if (data?.message) return data.message;
  }
  return "Please try again.";
}

function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  if (!name || !domain) return "your email";
  return `${name.slice(0, 2)}${"*".repeat(Math.max(4, name.length - 2))}@${domain}`;
}

export default function ResetCodeFlow({ initialEmail }: { initialEmail: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [stage, setStage] = useState<"verify" | "password" | "done">("verify");
  const [digits, setDigits] = useState(["", "", "", ""]);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (stage !== "verify" || secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft(value => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [stage, secondsLeft]);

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
    if (digits.some(digit => !digit)) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await verifyPasswordResetCode(email.trim(), digits.join(""));
      setStage("password");
    } catch (caught) { setError(messageFrom(caught)); }
    finally { setBusy(false); }
  }

  async function resend() {
    if (secondsLeft > 0 || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await requestPasswordResetLink(email.trim());
      setDigits(["", "", "", ""]);
      setSecondsLeft(60);
      setNotice("If this email has an account, a new link and code have been sent.");
    } catch (caught) { setError(messageFrom(caught)); }
    finally { setBusy(false); }
  }

  async function resetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirmation) { setError("Passwords do not match."); return; }
    setBusy(true); setError("");
    try {
      await completePasswordReset({ email: email.trim(), code: digits.join(""), password, password_confirmation: confirmation });
      setPassword(""); setConfirmation(""); setDigits(["", "", "", ""]);
      setStage("done");
    } catch (caught) { setError(messageFrom(caught)); }
    finally { setBusy(false); }
  }

  return <main className={styles.main}><div className={styles.container}><div className={styles.columns}>
    <section className={styles.panel} aria-label="Reset password verification">
      <div className={styles.intro}>
        <div className={styles.introIcon} aria-hidden="true">{stage === "verify" ? <Image src="/images/authentication/verify-email-icon.png" width={1024} height={1024} alt="" sizes="128px" /> : <i className={`ti ${stage === "done" ? "ti-circle-check" : "ti-lock-check"}`} />}</div>
        <h1>{stage === "verify" ? <>Verify Your <em>Email</em></> : stage === "password" ? <>Create New <em>Password</em></> : <>Password Reset <em>Successfully!</em></>}</h1>
        <p>{stage === "verify" ? "Enter the 4-digit password reset code sent to your email address." : stage === "password" ? "Choose a new password to secure your account." : "Your password has been updated. You can now sign in."}</p>
      </div>
      {stage === "verify" && <>
        <div className={styles.emailBar}><i className="ti ti-mail" aria-hidden="true" /><span>Code sent to: <strong>{maskEmail(email)}</strong></span><Link href="/forgot-password">Change Email</Link></div>
        <form onSubmit={verify} className={styles.verifyForm}><label>Enter Verification Code</label><div className={styles.otpBoxes}>{digits.map((digit, index) => <input key={index} ref={element => { inputs.current[index] = element; }} value={digit} onChange={event => updateDigit(index, event.target.value)} onKeyDown={event => onDigitKey(index, event)} onPaste={onPaste} type="text" inputMode="numeric" autoComplete={index === 0 ? "one-time-code" : "off"} maxLength={1} aria-label={`Verification digit ${index + 1}`} />)}</div>
          <p className={styles.security}><Image src="/images/authentication/verification-security-shield.svg" width={28} height={32} alt="" /> Never share your verification code with anyone.</p>
          <button className={styles.primary} type="submit" disabled={busy || digits.some(digit => !digit)}><Image src="/images/authentication/verification-action-shield.svg" width={34} height={38} alt="" /> {busy ? "Verifying…" : "Verify Code"} <i className="ti ti-arrow-narrow-right" aria-hidden="true" /></button>
        </form>
        <div className={styles.resendRow}><span className={styles.timer}>{String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:{String(secondsLeft % 60).padStart(2, "0")}</span><span>Didn’t receive the code? <button type="button" onClick={resend} disabled={secondsLeft > 0 || busy}>Resend Code</button></span></div>
        <p className={styles.help}>Having trouble? <Link href="/contact-us">Contact Support</Link></p><p className={styles.signIn}>Remember your password? <Link href="/sign-in">Sign In</Link></p>
      </>}
      {stage === "password" && <form className={styles.passwordForm} onSubmit={resetPassword}>
        <label htmlFor="reset-new-password">New Password <span>*</span></label><div className={styles.passwordField}><i className="ti ti-lock" aria-hidden="true" /><input id="reset-new-password" type={showPassword ? "text" : "password"} value={password} onChange={event => setPassword(event.target.value)} minLength={8} autoComplete="new-password" required /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"}><i className={`ti ${showPassword ? "ti-eye" : "ti-eye-off"}`} /></button></div>
        <label htmlFor="reset-confirm-password">Confirm New Password <span>*</span></label><div className={styles.passwordField}><i className="ti ti-lock" aria-hidden="true" /><input id="reset-confirm-password" type={showPassword ? "text" : "password"} value={confirmation} onChange={event => setConfirmation(event.target.value)} minLength={8} autoComplete="new-password" required /></div>
        <button className={styles.primary} type="submit" disabled={busy}><i className="ti ti-lock-check" aria-hidden="true" /> {busy ? "Updating…" : "Reset Password"} <i className="ti ti-arrow-narrow-right" aria-hidden="true" /></button>
      </form>}
      {stage === "done" && <Link className={styles.primary} href="/sign-in"><i className="ti ti-login" aria-hidden="true" /> Sign In <i className="ti ti-arrow-narrow-right" aria-hidden="true" /></Link>}
      {error && <p className={styles.error} role="alert">{error}</p>}{notice && <p className={styles.notice} role="status">{notice}</p>}
    </section>
    <div className={styles.art} aria-hidden="true"><Image src="/images/authentication/verify-email-art.png" width={1254} height={1254} alt="" priority sizes="(max-width: 991px) 0px, 43vw" /></div>
  </div></div></main>;
}
