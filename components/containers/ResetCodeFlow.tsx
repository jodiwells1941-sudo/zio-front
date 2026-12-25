"use client";

import Image from "next/image";
import CountdownRing from "@/components/containers/CountdownRing";
import Link from "next/link";
import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { completePasswordReset, requestPasswordResetLink, verifyPasswordResetCode } from "@/app/api/auth";
import styles from "@/app/verify-email/verifyEmail.module.css";
import resetStyles from "@/app/forgot-password/verify/verifyReset.module.css";
import { clearResetCodeExpiry, readResetCodeExpiry, saveResetCodeExpiry } from "@/utils/resetCodeExpiry";
import { toast } from "react-toastify";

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
  const [expiresAt, setExpiresAt] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [timerDuration, setTimerDuration] = useState(60);
  const [resetToken, setResetToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    setExpiresAt(readResetCodeExpiry(email));
  }, [email]);

  useEffect(() => {
    const update = () => setSecondsLeft(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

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
    setBusy(true);
    try {
      const response = await verifyPasswordResetCode(email.trim(), digits.join("")) as { token?: string };
      if (!response.token) throw new Error("Could not verify the code. Please try again.");
      setResetToken(response.token);
      setStage("password");
      toast.success("Code verified. Choose your new password.");
    } catch (caught) { toast.error(messageFrom(caught)); }
    finally { setBusy(false); }
  }

  async function resend() {
    if (secondsLeft > 0 || busy) return;
    setBusy(true);
    try {
      const response = await requestPasswordResetLink(email.trim()) as { code_expires_in?: number };
      setDigits(["", "", "", ""]);
      const duration = response.code_expires_in || 60;
      setTimerDuration(duration);
      setExpiresAt(saveResetCodeExpiry(email, duration));
      toast.success("If this email has an account, a new link and code have been sent.");
    } catch (caught) { toast.error(messageFrom(caught)); }
    finally { setBusy(false); }
  }

  async function resetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!passwordRules.every(rule => rule.test(password))) { toast.error("Use a password that meets all four requirements."); return; }
    if (password !== confirmation) { toast.error("Passwords do not match."); return; }
    setBusy(true);
    try {
      await completePasswordReset({ email: email.trim(), token: resetToken, password, password_confirmation: confirmation });
      clearResetCodeExpiry(email);
      setPassword(""); setConfirmation(""); setDigits(["", "", "", ""]);
      setStage("done");
      toast.success("Your password has been reset. You can now sign in.");
    } catch (caught) { toast.error(messageFrom(caught)); }
    finally { setBusy(false); }
  }

  return <main className={`${styles.main} ${resetStyles.resetMain} ${stage === "done" ? resetStyles.successMain : ""}`}><div className={styles.container}><div className={styles.columns}>
    <section className={`${styles.panel} ${stage === "done" ? resetStyles.successPanel : ""}`} aria-label="Reset password verification">
      {stage === "done" ? <div className={resetStyles.successIntro}>
        <Image className={resetStyles.successIcon} src="/images/authentication/reset-success-icon.png" width={1920} height={819} alt="" sizes="340px" />
        <h1>Password Reset <em>Successfully!</em></h1>
        <p>Your password has been updated and your account is now secure and ready to use.</p>
      </div> : <div className={styles.intro}>
        <div className={styles.introIcon} aria-hidden="true">{stage === "verify" ? <Image src="/images/authentication/verify-email-icon.png" width={1024} height={1024} alt="" sizes="128px" /> : <Image className={resetStyles.passwordIconImage} src="/images/authentication/create-password-icon.png" width={1254} height={1254} alt="" sizes="205px" />}</div>
        <h1>{stage === "verify" ? <>Verify Your <em>Email</em></> : <>Create New <em>Password</em></>}</h1>
        <p>{stage === "verify" ? "Enter the 4-digit password reset code sent to your email address." : "Set a strong password to secure your account."}</p>
      </div>}
      {stage === "verify" && <>
        <div className={styles.emailBar}><i className="ti ti-mail" aria-hidden="true" /><span>Code sent to: <strong>{maskEmail(email)}</strong></span><Link href="/forgot-password">Change Email</Link></div>
        <form onSubmit={verify} className={styles.verifyForm}><label>Enter Verification Code</label><div className={styles.otpBoxes}>{digits.map((digit, index) => <input key={index} ref={element => { inputs.current[index] = element; }} value={digit} onChange={event => updateDigit(index, event.target.value)} onKeyDown={event => onDigitKey(index, event)} onPaste={onPaste} type="text" inputMode="numeric" autoComplete={index === 0 ? "one-time-code" : "off"} maxLength={1} aria-label={`Verification digit ${index + 1}`} />)}</div>
          <p className={styles.security}><Image src="/images/authentication/verification-security-shield.svg" width={28} height={32} alt="" /> Never share your verification code with anyone.</p>
          <button className={styles.primary} type="submit" disabled={busy || digits.some(digit => !digit)}><Image src="/images/authentication/verification-action-shield.svg" width={34} height={38} alt="" /> {busy ? "Verifying…" : "Verify Code"} <i className="ti ti-arrow-narrow-right" aria-hidden="true" /></button>
        </form>
        <div className={styles.resendRow}><CountdownRing secondsLeft={secondsLeft} duration={timerDuration} /><span>{secondsLeft > 0 ? "Didn’t receive the code?" : expiresAt ? "Code expired?" : "Need a new code?"} <button type="button" onClick={resend} disabled={secondsLeft > 0 || busy}>Resend Code</button></span></div>
        <p className={styles.help}>Having trouble? <Link href="/contact-us">Contact Support</Link></p><p className={styles.signIn}>Remember your password? <Link href="/sign-in">Sign In</Link></p>
      </>}
      {stage === "password" && <form className={styles.passwordForm} onSubmit={resetPassword} noValidate>
        <label htmlFor="reset-new-password">New Password <span>*</span></label><div className={styles.passwordField}><i className="ti ti-lock" aria-hidden="true" /><input id="reset-new-password" type={showPassword ? "text" : "password"} value={password} onChange={event => setPassword(event.target.value)} placeholder="Enter new password" minLength={8} maxLength={15} autoComplete="new-password" required /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"}><i className={`ti ${showPassword ? "ti-eye" : "ti-eye-off"}`} /></button></div>
        <label htmlFor="reset-confirm-password">Confirm New Password <span>*</span></label><div className={styles.passwordField}><i className="ti ti-lock" aria-hidden="true" /><input id="reset-confirm-password" type={showConfirmation ? "text" : "password"} value={confirmation} onChange={event => setConfirmation(event.target.value)} placeholder="Confirm new password" minLength={8} maxLength={15} autoComplete="new-password" required /><button type="button" onClick={() => setShowConfirmation(value => !value)} aria-label={showConfirmation ? "Hide confirmation" : "Show confirmation"}><i className={`ti ${showConfirmation ? "ti-eye" : "ti-eye-off"}`} /></button></div>
        <div className={styles.rules}><div className={styles.rulesShield}><Image src="/images/authentication/password-rules-shield.svg" width={80} height={90} alt="" /></div><ul>{passwordRules.map(rule => <li key={rule.text} className={rule.test(password) ? styles.ruleMet : password ? styles.ruleUnmet : ""}>{rule.text}</li>)}</ul></div>
        <button className={styles.primary} type="submit" disabled={busy}><i className="ti ti-lock-check" aria-hidden="true" /> {busy ? "Updating…" : "Update Password"} <i className="ti ti-arrow-narrow-right" aria-hidden="true" /></button>
      </form>}
      {stage === "done" && <>
        <div className={`${styles.readyList} ${resetStyles.successList}`}>
          <div><i className="ti ti-mail-check" aria-hidden="true" /><span>Code Verified</span><span className={resetStyles.statusCheck} aria-hidden="true">✓</span></div>
          <div><i className="ti ti-lock-check" aria-hidden="true" /><span>Password Updated</span><span className={resetStyles.statusCheck} aria-hidden="true">✓</span></div>
          <div><i className="ti ti-shield-check" aria-hidden="true" /><span>Account Secured</span><span className={resetStyles.statusCheck} aria-hidden="true">✓</span></div>
        </div>
        <Link className={`${styles.primary} ${resetStyles.successPrimary}`} href="/sign-in?redirect=/dashboard"><i className="ti ti-layout-dashboard" aria-hidden="true" /> Sign In To Dashboard <i className="ti ti-arrow-narrow-right" aria-hidden="true" /></Link>
      </>}
    </section>
    <div className={`${styles.art} ${resetStyles.artPanel} ${stage === "done" ? resetStyles.successArt : ""}`} aria-hidden="true"><Image src={stage === "done" ? "/images/authentication/reset-success-art.png" : stage === "password" ? "/images/authentication/create-password-art.png" : "/images/authentication/verify-email-art.png"} width={1254} height={1254} alt="" priority sizes="(max-width: 991px) 0px, 38vw" /></div>
  </div></div></main>;
}
