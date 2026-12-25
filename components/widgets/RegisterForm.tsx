"use client";

import { FormEvent, use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Select from "react-select";
import countryList from "react-select-country-list";
import { registerAPI } from "@/app/api/auth";
import { clearAuthData, PENDING_VERIFICATION_TOKEN_KEY } from "@/utils/auth";
import { toast } from "react-toastify";
import { useRouter, useSearchParams } from "next/navigation";

type Option = { label: string; value: string };
type LoginResponse = {
  data?: {
    access_token?: string;
    user?: { email?: string };
  };
};

// ─── Validation helpers ───────────────────────────────────────────────────────

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,15}$/;

function validateFields(fields: {
  name: string;
  // country: string;
  email: string;
  password: string;
  ref?: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};

  // if (!fields.name.trim()) {
  //   errors.name = "Full name is required.";
  // } else if (fields.name.trim().length < 2) {
  //   errors.name = "Name must be at least 2 characters.";
  // }

  // if (!fields.country) {
  //   errors.country = "Please select your country.";
  // }

  if (!fields.email.trim()) {
    errors.email = "Email address is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!fields.password) {
    errors.password = "Password is required.";
  } else if (!PASSWORD_REGEX.test(fields.password)) {
    if (fields.password.length < 8 || fields.password.length > 15) {
      errors.password = "Password must be between 8 and 15 characters.";
    } else if (!/(?=.*[a-z])(?=.*[A-Z])/.test(fields.password)) {
      errors.password = "Password must include both upper and lower case letters.";
    } else if (!/\d/.test(fields.password)) {
      errors.password = "Password must include at least one number.";
    } else {
      errors.password = "Password must include at least one special character.";
    }
  }

  return errors;
}

// ─── FieldError component ─────────────────────────────────────────────────────

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="field-error" role="alert" aria-live="polite">
      <i className="fa-solid fa-circle-exclamation" style={{ marginRight: 5 }} />
      {message}
    </p>
  );
}

function ReferralTagIcon() {
  return <svg className="auth-referral-tag" viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false">
    <path d="M4 15.5 15.5 4H28v12.5L16.5 28 4 15.5Z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
    <circle cx="23" cy="9" r="2" fill="currentColor" />
  </svg>;
}

// ─── Component ────────────────────────────────────────────────────────────────

const RegisterForm = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [open, setOpen] = useState(false);
  const [country, setCountry] = useState<Option | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [partnerCode, setPartnerCode] = useState("");

  const options = useMemo(() => countryList().getData() as Option[], []);
  const searchParams = useSearchParams();
  const router = useRouter();
  // const redirect = searchParams.get("redirect");

  const ref = searchParams.get('ref');

  useEffect(() => {
    if (ref) {
      setPartnerCode(ref);
      setOpen(true);
    }
  }, [ref]);


  // useEffect(() => {
  //   if (searchParams.get("verified") === "1") {
  //     toast.success("Email verified successfully! You can now sign in.");
  //   }
  // }, []);

  const togglePasswordVisibility = () => setShowPassword((prev) => !prev);
  const passwordRuleState = (valid: boolean) =>
    !password ? "is-pending" : valid ? "is-valid" : "is-invalid";

  // Clear a single field's error as the user types / changes it
  const clearError = (field: string) =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  const registerUser = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const name     = (formData.get("name")     as string) ?? "";
    const email    = (formData.get("email")    as string) ?? "";
    const password = (formData.get("password") as string) ?? "";
    const agreed = formData.get("agreed") === "on";
    // const countryValue = country?.label ?? "";
    const ref = partnerCode.trim() || undefined;

    // ── Client-side validation ────────────────────────────────────────────
    // const fieldErrors = validateFields({ name, country: countryValue, email, password, ref});
    const fieldErrors = validateFields({ name, email, password, ref});
    if (!agreed) fieldErrors.agreed = "Please agree to the Terms & Conditions.";

    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      toast.error(Object.values(fieldErrors)[0]);
      setIsLoading(false);
      return;
    }

    setErrors({});

    // ── API call ──────────────────────────────────────────────────────────
    try {
      const data = (await registerAPI({ name, email, password, ref })) as LoginResponse;
      const responseData = data?.data;

      if (responseData?.access_token && responseData?.user) {
        await clearAuthData();
        await fetch('/api/auth/logout', { method: 'POST' });
        sessionStorage.setItem(PENDING_VERIFICATION_TOKEN_KEY, responseData.access_token);
        toast.success("Check your email for the verification code.");
        router.push(`/verify-email?email=${encodeURIComponent(email)}`);

        // window.location.href = redirect || "/dashboard";
      } else {
        toast.error("Invalid registration response. Please try again.");
      }
    } catch (err: unknown) {
      // ── Map API validation errors onto fields if backend returns them ──
      const axiosErr = err as any;
      const apiErrors = axiosErr?.response?.data?.errors as Record<string, string[]> | undefined;
      if (apiErrors) {
        const mapped: Record<string, string> = {};
        Object.entries(apiErrors).forEach(([field, messages]) => {
          mapped[field] = messages[0]; // show first message per field
        });
        setErrors(mapped);
        toast.error(Object.values(mapped)[0] || "Please correct the highlighted fields.");
      } else {
        const status = axiosErr?.response?.status;
        const message = !axiosErr?.response
          ? "Could not connect to the registration server. Check your connection and try again."
          : status >= 500
            ? "Registration is temporarily unavailable. Please try again shortly."
            : axiosErr.response.data?.message || "Registration failed. Please try again.";
        toast.error(message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={registerUser} noValidate>

      {/* ── Full Name ── */}
      {/* <div className="input-group-wrapper">
        <div className={`input-wrapper ${errors.name ? "has-error" : ""}`}>
          <label htmlFor="authName">Full Name</label>
          <div className="input-single">
            <input
              type="text"
              name="name"
              id="authName"
              placeholder="Devon Lane"
              onChange={() => clearError("name")}
            />
            <i className="fa-solid fa-user" />
          </div>
          <FieldError message={errors.name} />
        </div>
      </div> */}

      {/* ── Country ── */}
      {/* <div className={`input-wrapper mt-30 ${errors.country ? "has-error" : ""}`}>
        <label>Country</label>
        <input type="hidden" name="auth-country" value={country?.label ?? ""} />
        <div className="input-single">
          <Select
            instanceId="authCountry"
            options={options}
            value={country}
            onChange={(v) => {
              setCountry(v as Option);
              clearError("country");
            }}
            placeholder="Select Country"
            isSearchable
            className="w-100 fs-6"
            classNamePrefix="rs"
          />
          <i className="fa-solid fa-globe" />
        </div>
        <FieldError message={errors.country} />
      </div> */}

      {/* ── Email ── */}
      <div className={`input-wrapper mt-30 ${errors.email ? "has-error" : ""}`}>
        <label htmlFor="authEmail">Your Email <span className="text-danger fs-3">*</span></label>
        <div className="input-single">
          <input
            type="email"
            name="email"
            id="authEmail"
            placeholder="Enter Email Address"
            autoComplete="email"
            onChange={() => clearError("email")}
          />
          <i className="fa-solid fa-envelope" />
        </div>
        <FieldError message={errors.email} />
      </div>

      {/* ── Password ── */}
      <div className={`input-wrapper mt-30 password-group ${errors.password ? "has-error" : ""}`}>
        <label htmlFor="authPassword">Your Password <span className="text-danger fs-3">*</span></label>
        <div className="input-single">
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            id="authPassword"
            value={password}
            placeholder="Enter Password"
            autoComplete="new-password"
            onChange={(event) => { setPassword(event.target.value); clearError("password"); }}
          />
          <button
            type="button"
            className={`ti ${showPassword ? "ti-eye" : "ti-eye-off"} show-pass`}
            onClick={togglePasswordVisibility}
            aria-label={showPassword ? "Hide password" : "Show password"}
          />
        </div>
        <FieldError message={errors.password} />
        <div className="auth-password-rules">
          <span className="auth-rules-shield" aria-hidden="true">
            <svg viewBox="0 0 64 72" fill="none" focusable="false">
              <path d="M32 6c-8 5-16 8-24 9v20c0 15 9 25 24 32 15-7 24-17 24-32V15C48 14 40 11 32 6Z" stroke="#C946F8" strokeWidth="5" strokeLinejoin="round" />
              <path d="m21 36 8 8 15-17" stroke="#E889FF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <ul aria-label="Password requirements">
            <li className={passwordRuleState(password.length >= 8 && password.length <= 15)}>Between 8–15 Characters</li>
            <li className={passwordRuleState(/[a-z]/.test(password) && /[A-Z]/.test(password))}>At Least One Uppercase And One Lowercase Letter</li>
            <li className={passwordRuleState(/\d/.test(password))}>At Least One Number</li>
            <li className={passwordRuleState(/[^A-Za-z\d]/.test(password))}>At Least One Special Character (e.g. ! @ # $ %)</li>
          </ul>
        </div>
      </div>

      {/* ── Referral code (optional) ── */}
      <div className="input-wrapper mt-30 auth-referral">
        <button
          type="button"
          className="d-flex align-items-center justify-content-between w-100 bg-transparent border-0 p-0"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="partnerCodeBox"
        >
          <span className="fw-6"><ReferralTagIcon /> Referral Code (Optional)</span>
          <i className={`fa-solid ${open ? "fa-chevron-up" : "fa-chevron-down"}`} />
        </button>
        {open && (
          <div className="input-single mt-2" id="partnerCodeBox">
            <input
              type="text"
              name="partner_code"
              value={partnerCode}
              onChange={(e) => setPartnerCode(e.target.value)}
              id="partnerCode"
              placeholder="Enter Code"
            />
            <ReferralTagIcon />
          </div>
        )}
      </div>

      {/* ── Terms ── */}
      <div className="input-wrapper mt-30 auth-terms">
        <div className="auth-terms-row">
          <input className="check_box" type="checkbox" id="agreed" name="agreed" required onChange={() => clearError("agreed")} />
          <label htmlFor="agreed" className="mb-0">
            I Agree To The <Link href="/terms-conditions">Terms &amp; Conditions</Link>
          </label>
        </div>
        <FieldError message={errors.agreed} />
      </div>

      {/* ── Submit ── */}
      <div className="mt-20 border-top pt-3 border-secondary border-opacity-25">
        <button
          type="submit"
          disabled={isLoading}
          aria-label="submit message"
          className="btn--primary w-100 d-flex justify-content-center"
        >
          {isLoading
            ? <><i className="fa-solid fa-spinner fa-spin" style={{ marginRight: 8 }} />Signing Up…</>
            : <><i className="ti ti-user-plus" aria-hidden="true" /> Sign Up <i className="ti ti-arrow-narrow-right" aria-hidden="true" /></>
          }
        </button>
      </div>

      <p className="create-msg mt-20 text-center">
        Have an account? <Link href="/sign-in">Sign In</Link>
      </p>

      <div className="auth-divider"><span>OR</span></div>
      <button
        type="button"
        className="btn--secondary w-100 d-flex justify-content-center align-items-center gap-2 mt-20"
      >
        <i className="fa-brands fa-google" />
        Continue with Google
      </button>

    </form>
  );
};

export default RegisterForm;
