import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import logo from "@/public/images/logo.png";
import ForgotPasswordSection from "@/components/containers/ForgotPasswordSection";
import FooterFour from "@/components/layout/footer/FooterFour";
import ClientWrapper from "@/components/widgets/ClientWrapper";
import authStyles from "@/app/sign-in/signIn.module.css";
import styles from "./forgotPassword.module.css";

export const metadata: Metadata = {
  title: "Forgot Password | Zio Lottery",
  description: "Reset your Zio Lottery account password securely.",
};

type Props = { searchParams: Promise<{ token?: string; email?: string }> };

export default async function ForgotPasswordPage({ searchParams }: Props) {
  const { token, email } = await searchParams;

  return (
    <div className={`${authStyles.page} ${styles.page}`}>
      <header className={authStyles.authHeader}>
        <div className="container">
          <Link href="/" className={authStyles.referenceLogo} aria-label="Zio Lottery home"><Image src={logo} alt="Zio Lottery" width={150} style={{ height: "auto" }} priority /></Link>
          <Link href="/" className={authStyles.backHome}>← <span>Back To Home</span></Link>
        </div>
      </header>
      <ForgotPasswordSection token={token} initialEmail={email} />
      <FooterFour />
      <ClientWrapper />
    </div>
  );
}
