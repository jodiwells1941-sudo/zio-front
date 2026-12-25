"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { completePasswordReset, requestPasswordResetLink } from "@/app/api/auth";
import { saveResetCodeExpiry } from "@/utils/resetCodeExpiry";
import { toast } from "react-toastify";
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
  const router = useRouter();
  const isReset = Boolean(token);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error("Enter a valid email address.");
      return;
    }
    if (isReset && password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    if (isReset && password !== confirmation) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      if (isReset) {
        const response = await completePasswordReset({
          token: token!, email: email.trim(), password,
          password_confirmation: confirmation,
        }) as { message?: string };
        toast.success(response.message || "Your password has been reset. You can now sign in.");
        setPassword("");
        setConfirmation("");
      } else {
        const response = await requestPasswordResetLink(email.trim()) as { message?: string; code_expires_in?: number };
        toast.success(response.message || "If an account exists for this email, a reset link and verification code have been sent.");
        saveResetCodeExpiry(email, response.code_expires_in || 60);
        router.push(`/forgot-password/verify?email=${encodeURIComponent(email.trim())}`);
      }
    } catch (caught) {
      toast.error(errorMessage(caught));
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
                <Image src="/images/authentication/forgot-password-icon.png" width={1760} height={894} alt="" sizes="230px" />
              </div>
              <h1>{isReset ? <>Reset Your <em>Password</em></> : <>Forgot <em>Password?</em></>}</h1>
              <p>{isReset ? "Enter and confirm your new password." : <>Enter your registered email address and<br className={styles.desktopBreak} /> we’ll send a reset link and verification code.</>}</p>
            </div>

            <form className={styles.form} onSubmit={handleSubmit} noValidate>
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
                {loading ? "Please Wait…" : isReset ? "Reset Password" : "Send Reset Options"}
                <i className="ti ti-arrow-narrow-right" aria-hidden="true" />
              </button>
            </form>

            <p className={styles.signIn}>Remember Your Password? <Link href="/sign-in">Sign In</Link></p>

            <div className={styles.benefits}>
              <div><i className="ti ti-mail" aria-hidden="true" /><span><strong>Email Verification</strong>Choose a secure link or code</span></div>
              <div><i className="ti ti-bolt" aria-hidden="true" /><span><strong>Quick Reset</strong>Reset in just a few steps</span></div>
              <div><span className={styles.secureIcon} aria-hidden="true" /><span><strong>Secure Process</strong>Your account is fully protected</span></div>
            </div>
          </div>

          <div className={styles.art} aria-hidden="true"><Image src="/images/authentication/forgot-password-art-v4.png" width={1354} height={1161} alt="" priority sizes="(max-width: 991px) 0px, 42vw" /></div>
        </div>

      </div>
    </main>
  );
}
