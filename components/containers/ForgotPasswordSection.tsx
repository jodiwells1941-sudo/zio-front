"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { completePasswordReset, requestPasswordResetLink } from "@/app/api/auth";
import styles from "@/app/forgot-password/forgotPassword.module.css";

type Props = { token?: string; initialEmail?: string };

function errorMessage(error: unknown): string {
  if (error && typeof error === "object" && "response" in error) {
    const response = (error as { response?: { data?: { message?: string } } }).response;
    if (response?.data?.message) return response.data.message;
  }
  return "Something went wrong. Please try again.";
}

export default function ForgotPasswordSection({ token, initialEmail = "" }: Props) {
  const isReset = Boolean(token);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (isReset && password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      if (isReset) {
        const response = await completePasswordReset({
          token: token!, email: email.trim(), password,
          password_confirmation: confirmation,
        }) as { message?: string };
        setMessage(response.message || "Your password has been reset. You can now sign in.");
        setPassword("");
        setConfirmation("");
      } else {
        const response = await requestPasswordResetLink(email.trim()) as { message?: string };
        setMessage(response.message || "If an account exists for this email, a password reset link has been sent.");
      }
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <div className={styles.columns}>
          <div className={styles.panel}>
            <div className={styles.intro}>
              <div className={styles.lockIcon} aria-hidden="true">
                <svg viewBox="0 0 160 120" focusable="false">
                  <defs>
                    <linearGradient id="reset-lock" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#dd9bff" /><stop offset=".52" stopColor="#8f34e3" /><stop offset="1" stopColor="#49129e" /></linearGradient>
                    <linearGradient id="reset-gold" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff48c" /><stop offset=".52" stopColor="#ffc325" /><stop offset="1" stopColor="#e58a00" /></linearGradient>
                  </defs>
                  <path d="M46 50V29a25 25 0 0 1 50 0v21" fill="none" stroke="#e3a9ff" strokeWidth="11" strokeLinecap="round" />
                  <path d="M46 50V29a25 25 0 0 1 50 0v21" fill="none" stroke="#6c32d8" strokeWidth="6" strokeLinecap="round" />
                  <rect x="30" y="45" width="82" height="65" rx="12" fill="url(#reset-lock)" stroke="#e6adff" strokeWidth="3" />
                  <circle cx="71" cy="70" r="7" fill="#160627" /><path d="m68 74-3 16h12l-3-16" fill="#160627" />
                  <rect x="20" y="90" width="94" height="26" rx="8" fill="url(#reset-lock)" stroke="#e6adff" strokeWidth="2" />
                  <text x="31" y="110" fill="#fff" fontSize="24" fontWeight="bold" letterSpacing="3">****</text>
                  <path d="M111 74a24 24 0 0 1 37 2m0 0v-14m0 14h-14M148 91a24 24 0 0 1-38-1m0 0v14m0-14h14" fill="none" stroke="url(#reset-gold)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <h1>{isReset ? <>Reset Your <em>Password</em></> : <>Forgot <em>Password?</em></>}</h1>
              <p>{isReset ? "Enter and confirm your new password to complete your password reset." : <>No worries! Enter your registered email address and<br className={styles.desktopBreak} /> we’ll send you a password reset link.</>}</p>
            </div>

            <form className={styles.form} onSubmit={handleSubmit}>
              <label htmlFor="reset-email">Your Email <span>*</span></label>
              <div className={styles.inputField}>
                <i className="fa-regular fa-envelope" aria-hidden="true" />
                <input id="reset-email" type="email" name="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="Enter Your Registered Email" autoComplete="email" required disabled={loading} />
              </div>

              {isReset && <>
                <label htmlFor="new-password">New Password <span>*</span></label>
                <div className={styles.inputField}>
                  <i className="ti ti-lock" aria-hidden="true" />
                  <input id="new-password" type={showPassword ? "text" : "password"} value={password} onChange={event => setPassword(event.target.value)} placeholder="Enter New Password" autoComplete="new-password" minLength={8} required disabled={loading} />
                  <button type="button" className={styles.visibility} onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide new password" : "Show new password"}><i className={`ti ${showPassword ? "ti-eye" : "ti-eye-off"}`} /></button>
                </div>
                <label htmlFor="confirm-password">Confirm New Password <span>*</span></label>
                <div className={styles.inputField}>
                  <i className="ti ti-lock" aria-hidden="true" />
                  <input id="confirm-password" type={showConfirmation ? "text" : "password"} value={confirmation} onChange={event => setConfirmation(event.target.value)} placeholder="Re-enter New Password" autoComplete="new-password" minLength={8} required disabled={loading} />
                  <button type="button" className={styles.visibility} onClick={() => setShowConfirmation(value => !value)} aria-label={showConfirmation ? "Hide confirmation password" : "Show confirmation password"}><i className={`ti ${showConfirmation ? "ti-eye" : "ti-eye-off"}`} /></button>
                </div>
              </>}

              <button className={styles.submit} type="submit" disabled={loading}>
                <i className={`ti ${isReset ? "ti-lock-check" : "ti-send"}`} aria-hidden="true" />
                {loading ? "Please Wait…" : isReset ? "Reset Password" : "Send Reset Link"}
                <i className="ti ti-arrow-narrow-right" aria-hidden="true" />
              </button>
              {error && <p className={styles.error} role="alert">{error}</p>}
              {message && <p className={styles.success} role="status">{message}</p>}
            </form>

            {!isReset && <><div className={styles.divider}><span>OR</span></div><Link className={styles.support} href="/contact-us"><i className="ti ti-headset" aria-hidden="true" /> Contact Support</Link></>}
            <p className={styles.signIn}>Remember Your Password? <Link href="/sign-in">Sign In</Link></p>
          </div>

          <div className={styles.art} aria-hidden="true"><Image src="/images/authentication/forgot-password-art-v4.png" width={1354} height={1161} alt="" priority sizes="(max-width: 991px) 0px, 42vw" /></div>
        </div>

        <div className={styles.benefits}>
          <div><i className="ti ti-shield-check" aria-hidden="true" /><span><strong>Secure Process</strong>Your account is fully protected</span></div>
          <div><i className="ti ti-bolt" aria-hidden="true" /><span><strong>Quick Reset</strong>Reset in just a few steps</span></div>
          <div><i className="ti ti-mail" aria-hidden="true" /><span><strong>Email Verification</strong>Get a secure reset link instantly</span></div>
        </div>
      </div>
    </main>
  );
}
