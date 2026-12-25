"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { changeVerificationEmail, getResendStatus, resendVerificationEmail, setVerifiedPassword, verifyOtp } from "@/app/api/auth";
import { login } from "@/utils/auth";
import styles from "@/app/verify-email/verifyEmail.module.css";

type Stage = "verify" | "password" | "ready";
const stageKey = "zio-email-setup-stage";
const passwordRules = [
  { text: "Between 8–15 Characters", test: (value: string) => value.length >= 8 && value.length <= 15 },
  { text: "At Least One Uppercase Letter (A–Z)", test: (value: string) => /[A-Z]/.test(value) },
  { text: "At Least One Number (0–9)", test: (value: string) => /\d/.test(value) },
  { text: "At Least One Special Character (e.g. ! @ # $ %)", test: (value: string) => /[^A-Za-z0-9]/.test(value) },
];

function messageFrom(error: unknown) {
  if (error && typeof error === "object" && "response" in error) {
    const data = (error as { response?: { data?: { message?: string } } }).response?.data;
    if (data?.message) return data.message;
  }
  return error instanceof Error ? error.message : "Please try again.";
}

function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  if (!name || !domain) return email || "your email";
  return `${name.slice(0, Math.min(2, name.length))}${"*".repeat(Math.max(4, name.length - 2))}@${domain}`;
}

export default function VerifyEmailFlow({ initialEmail }: { initialEmail: string }) {
  const storageKey = `${stageKey}:${initialEmail.toLowerCase()}`;
  const [stage, setStage] = useState<Stage>("verify");
  const [setupToken, setSetupToken] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [newEmail, setNewEmail] = useState("");
  const [changingEmail, setChangingEmail] = useState(false);
  const [digits, setDigits] = useState(["", "", "", ""]);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [statusReady, setStatusReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const saved = sessionStorage.getItem(storageKey);
    const token = sessionStorage.getItem(`${storageKey}:token`);
    if (saved === "ready" || (saved === "password" && token)) setStage(saved);
    if (token) setSetupToken(token);
    getResendStatus().then(response => {
      setSecondsLeft(Math.max(0, Number(response?.retry_after || 0)));
    }).catch(() => setSecondsLeft(0)).finally(() => setStatusReady(true));
  }, [storageKey]);

  useEffect(() => {
    if (stage !== "verify" || secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft(value => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [stage, secondsLeft]);

  const updateDigit = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    setDigits(previous => previous.map((item, position) => position === index ? digit : item));
    if (digit && index < 3) inputs.current[index + 1]?.focus();
  };
  const onDigitKey = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) inputs.current[index - 1]?.focus();
  };
  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4).split("");
    setDigits(Array.from({ length: 4 }, (_, index) => pasted[index] || ""));
    inputs.current[Math.min(pasted.length, 3)]?.focus();
  };

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (digits.join("").length !== 4) { setError("Enter the complete 4-digit code."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await verifyOtp(digits.join(""));
      if (response?.error || !response?.data?.access_token || !response?.data?.user || !response?.data?.password_setup_token) throw new Error(response?.message || "Verification failed.");
      const session = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: response.data.access_token }),
      });
      if (!session.ok) throw new Error('Could not finish your login session. Please sign in again.');
      await login(response.data.access_token, response.data.user);
      setSetupToken(response.data.password_setup_token);
      sessionStorage.setItem(`${storageKey}:token`, response.data.password_setup_token);
      sessionStorage.setItem(storageKey, "password");
      setStage("password");
    } catch (caught) {
      setError(messageFrom(caught));
      setDigits(["", "", "", ""]);
      inputs.current[0]?.focus();
    } finally { setBusy(false); }
  }

  async function resend() {
    if (!statusReady || secondsLeft > 0 || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await resendVerificationEmail();
      if (response?.status !== true) throw new Error(response?.message || "Could not resend the code.");
      setSecondsLeft(Number(response?.retry_after || 60));
      setDigits(["", "", "", ""]);
      setNotice("A new code was sent to your email.");
    } catch (caught) { setError(messageFrom(caught)); }
    finally { setBusy(false); }
  }

  async function changeEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await changeVerificationEmail(newEmail.trim());
      setEmail(newEmail.trim());
      setChangingEmail(false);
      setDigits(["", "", "", ""]);
      setSecondsLeft(Number(response?.retry_after || 60));
      setNotice(response?.message || "A code was sent to your new email.");
      window.history.replaceState(null, "", `/verify-email?email=${encodeURIComponent(newEmail.trim())}`);
    } catch (caught) { setError(messageFrom(caught)); }
    finally { setBusy(false); }
  }

  async function createPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!passwordRules.every(rule => rule.test(password))) { setError("Use a password that meets all four requirements."); return; }
    if (password !== confirmation) { setError("Passwords do not match."); return; }
    setBusy(true); setError("");
    try {
      await setVerifiedPassword(password, setupToken);
      sessionStorage.setItem(storageKey, "ready");
      sessionStorage.removeItem(`${storageKey}:token`);
      setPassword(""); setConfirmation("");
      setStage("ready");
    } catch (caught) { setError(messageFrom(caught)); }
    finally { setBusy(false); }
  }

  const art = stage === "verify" ? "/images/authentication/verify-email-art.png" : stage === "password" ? "/images/authentication/create-password-art.png" : "/images/authentication/account-ready-art.png";

  return <main className={styles.main}>
    <div className={styles.container}>
      <div className={styles.columns}>
        <section className={styles.panel} aria-label={stage === "verify" ? "Verify your email" : stage === "password" ? "Create a password" : "Account ready"}>
          <div className={styles.intro}>
            <div className={styles.introIcon} aria-hidden="true"><i className={`ti ${stage === "verify" ? "ti-mail-check" : stage === "password" ? "ti-lock-check" : "ti-circle-check"}`} /></div>
            {stage === "verify" ? <><h1>Verify Your <em>Email</em></h1><p>Enter the 4-digit verification code sent to your email address.</p></> :
              stage === "password" ? <><h1>Create New <em>Password</em></h1><p>Set a strong password to secure your account.</p></> :
              <><h1>Password Created<br /><em>Successfully!</em></h1><p>Your password has been updated and your account<br /> is now secure and ready to use.</p></>}
          </div>

          {stage === "verify" && <>
            <div className={styles.emailBar}><i className="ti ti-mail" aria-hidden="true" /><span>Code sent to: <strong>{maskEmail(email)}</strong></span><button type="button" onClick={() => setChangingEmail(value => !value)}><i className="ti ti-pencil" aria-hidden="true" /> Change Email</button></div>
            {changingEmail && <form className={styles.changeForm} onSubmit={changeEmail}><label htmlFor="new-verification-email">New email address</label><input id="new-verification-email" type="email" value={newEmail} onChange={event => setNewEmail(event.target.value)} required placeholder="Enter your new email" /><button type="submit" disabled={busy}>Save &amp; Send Code</button></form>}
            <form onSubmit={verify} className={styles.verifyForm}><label>Enter Verification Code</label><div className={styles.otpBoxes}>{digits.map((digit, index) => <input key={index} ref={element => { inputs.current[index] = element; }} value={digit} onChange={event => updateDigit(index, event.target.value)} onKeyDown={event => onDigitKey(index, event)} onPaste={onPaste} type="text" inputMode="numeric" autoComplete={index === 0 ? "one-time-code" : "off"} maxLength={1} aria-label={`Verification digit ${index + 1}`} />)}</div>
              <p className={styles.security}><i className="ti ti-shield-check" aria-hidden="true" /> Never share your verification code with anyone.</p>
              <button className={styles.primary} type="submit" disabled={busy || digits.some(digit => !digit)}><i className="ti ti-shield-check" aria-hidden="true" /> {busy ? "Verifying…" : "Verify Email"} <i className="ti ti-arrow-narrow-right" aria-hidden="true" /></button>
            </form>
            <div className={styles.resendRow}><span className={styles.timer}>{String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:{String(secondsLeft % 60).padStart(2, "0")}</span><span>Didn’t receive the code? <button type="button" onClick={resend} disabled={!statusReady || secondsLeft > 0 || busy}>Resend Code</button></span></div>
            <p className={styles.help}>Having trouble? <Link href="/contact-us">Contact Support</Link></p><p className={styles.signIn}>Already Verified? <Link href="/sign-in">Sign In</Link></p>
          </>}

          {stage === "password" && <form className={styles.passwordForm} onSubmit={createPassword}>
            <label htmlFor="verified-password">New Password <span>*</span></label><div className={styles.passwordField}><i className="ti ti-lock" aria-hidden="true" /><input id="verified-password" type={showPassword ? "text" : "password"} value={password} onChange={event => setPassword(event.target.value)} placeholder="Enter new password" autoComplete="new-password" required /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"}><i className={`ti ${showPassword ? "ti-eye" : "ti-eye-off"}`} /></button></div>
            <label htmlFor="verified-confirmation">Confirm New Password <span>*</span></label><div className={styles.passwordField}><i className="ti ti-lock" aria-hidden="true" /><input id="verified-confirmation" type={showConfirmation ? "text" : "password"} value={confirmation} onChange={event => setConfirmation(event.target.value)} placeholder="Confirm new password" autoComplete="new-password" required /><button type="button" onClick={() => setShowConfirmation(value => !value)} aria-label={showConfirmation ? "Hide confirmation" : "Show confirmation"}><i className={`ti ${showConfirmation ? "ti-eye" : "ti-eye-off"}`} /></button></div>
            <div className={styles.rules}><i className="ti ti-shield-check" aria-hidden="true" /><ul>{passwordRules.map(rule => <li key={rule.text} className={rule.test(password) ? styles.ruleMet : ""}>{rule.text}</li>)}</ul></div>
            <button className={styles.primary} type="submit" disabled={busy}><i className="ti ti-lock" aria-hidden="true" /> {busy ? "Updating…" : "Update Password"} <i className="ti ti-arrow-narrow-right" aria-hidden="true" /></button>
          </form>}

          {stage === "ready" && <><div className={styles.readyList}><div><i className="ti ti-mail-check" /> Email Verified <i className="ti ti-circle-check" /></div><div><i className="ti ti-lock-check" /> Password Created <i className="ti ti-circle-check" /></div><div><i className="ti ti-user-check" /> Account Activated <i className="ti ti-circle-check" /></div></div><Link className={styles.primary} href="/dashboard"><i className="ti ti-layout-dashboard" /> Go to Dashboard <i className="ti ti-arrow-narrow-right" /></Link><Link className={styles.secondary} href="/dashboard/account"><i className="ti ti-user-edit" /> Complete Your Profile</Link></>}
          {error && <p className={styles.error} role="alert">{error}</p>}{notice && <p className={styles.notice} role="status">{notice}</p>}
        </section>
        <div className={styles.art} aria-hidden="true"><Image src={art} width={1254} height={1254} alt="" priority sizes="(max-width: 991px) 0px, 43vw" /></div>
      </div>
      {stage !== "verify" && <div className={styles.steps}><span className={styles.done}><i className="ti ti-circle-check" /> Verify Email</span><b /><span className={stage === "password" ? styles.active : styles.done}><i className="ti ti-circle-check" /> Create Password</span><b /><span className={stage === "ready" ? styles.active : ""}><i className="ti ti-circle-check" /> Account Ready</span></div>}
    </div>
  </main>;
}
