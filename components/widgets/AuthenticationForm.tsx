"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { loginAPI } from "@/app/api/auth";
import { login, PENDING_VERIFICATION_TOKEN_KEY } from "@/utils/auth";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";

type LoginUser = Parameters<typeof login>[1];

type LoginResponse = {
  data?: {
    access_token?: string;
    user?: LoginUser;
  };
};

const AuthenticationForm = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(false);
  const [emailValue, setEmailValue] = useState("");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("zio-remembered-email");
      if (saved) { setEmailValue(saved); setRememberEmail(true); }
    } catch { /* Storage may be disabled. */ }
  }, []);
  const searchParams = useSearchParams();
  const router = useRouter();
  const redirect = searchParams.get("redirect");

  const togglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
  };

  const [isLoading, setIsLoading] = useState(false);

  // Handle login form submission
  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("auth-email");
    const password = formData.get("auth-password");

    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || typeof password !== "string" || !password) {
      toast.error("Please enter a valid email and password.");
      setIsLoading(false);
      return;
    }

    try {
      const data = (await loginAPI(email, password)) as LoginResponse;
      if ((data as { error?: boolean; message?: string })?.error) {
        toast.error((data as { message?: string }).message || "Login failed. Please check your details and try again.");
        return;
      }
      const responseData = data?.data;

      if (responseData?.access_token && responseData?.user) {
        const sessionResponse = await fetch('/api/auth/login/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: responseData.access_token }),
        });
        if (!sessionResponse.ok) throw new Error('Could not create your login session. Please try again.');

        await login(responseData.access_token, responseData.user);

        try {
          if (rememberEmail) localStorage.setItem("zio-remembered-email", email);
          else localStorage.removeItem("zio-remembered-email");
        } catch { /* Login remains available without browser storage. */ }
        toast.success("Login successful...");
        const destination = redirect?.trim().replace(/^\/+/, '') || 'dashboard';
        const nextUrl = new URL(`/${destination}`, window.location.origin);
        const isDashboardPath = nextUrl.pathname === '/dashboard' || nextUrl.pathname.startsWith('/dashboard/');
        router.replace(isDashboardPath ? `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}` : '/dashboard/');
        return;
      } else {
        toast.error("Invalid login response. Please try again.");
      }
    } catch (err: unknown) {
      // ✅ Extract backend error message
      let message = err instanceof Error ? err.message : "Login failed. Please try again.";

      if (err && typeof err === "object" && "response" in err) {
        const axiosErr = err as { response?: { status?: number; data?: { message?: string; data?: { verification_token?: string } } } };
        const backendMessage = axiosErr.response?.data?.message;
        const status = axiosErr.response?.status;

        if (backendMessage) {
          message = backendMessage;
        }

        // ✅ Redirect to verify page if email not verified
        if (status === 403 && axiosErr.response?.data?.data?.verification_token) {
          const verificationToken = axiosErr.response?.data?.data?.verification_token;
          if (verificationToken) sessionStorage.setItem(PENDING_VERIFICATION_TOKEN_KEY, verificationToken);
          toast.error(message);
          router.push(`/verify-email?email=${encodeURIComponent(email)}`);
          return;
        }
      }

      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleLogin} noValidate>
      <div className="input-wrapper mt-30">
        <label htmlFor="authEmail">Your Email <span className="text-danger">*</span></label>
        <div className="input-single">
          <input
            type="email"
            name="auth-email"
            id="authEmail"
            value={emailValue}
            onChange={(event) => setEmailValue(event.target.value)}
            autoComplete="username"
            placeholder="Enter Email Address"
            required
          />
          <i className="fa-solid fa-envelope"></i>
        </div>
      </div>

      <div className="input-wrapper mt-30 password-group">
        <label htmlFor="authPassword">Your Password <span className="text-danger">*</span></label>
        <div className="input-single">
          <input
            type={showPassword ? "text" : "password"}
            name="auth-password"
            id="authPassword"
            placeholder="Enter password"
            required
          />
          <i
            className={`ti ${showPassword ? "ti-eye" : "ti-eye-off"} show-pass`}
            onClick={togglePasswordVisibility}
            style={{ cursor: "pointer" }}
            aria-label="Toggle password visibility"
          />
        </div>
      </div>

      <div className="auth-options"><label className="auth-remember"><input type="checkbox" checked={rememberEmail} onChange={(event) => setRememberEmail(event.target.checked)} /> Remember Email</label><Link href="/forgot-password">Forgot Password ?</Link></div>

      <div className="mt-20">
        <button
          type="submit"
          aria-label="submit message"
          title="submit message"
          className="btn--primary w-100 d-flex justify-content-center"
          disabled={isLoading}
        >
          {isLoading ? "Signing In..." : <><i className="ti ti-login" aria-hidden="true" /> Sign In <i className="ti ti-arrow-narrow-right"></i></>}
        </button>
      </div>

      <div className="auth-divider"><span>OR</span></div>

      <button
        type="button"
        className="btn--secondary w-100 d-flex justify-content-center align-items-center gap-2 mt-20"
        // onClick={() => signIn("google")}
      >
        <i className="fa-brands fa-google"></i>
        Continue with Google
      </button>
    </form>
  );
};

export default AuthenticationForm;
