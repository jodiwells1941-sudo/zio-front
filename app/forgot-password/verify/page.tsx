import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import logo from "@/public/images/logo.png";
import FooterFour from "@/components/layout/footer/FooterFour";
import ClientWrapper from "@/components/widgets/ClientWrapper";
import ResetCodeFlow from "@/components/containers/ResetCodeFlow";
import authStyles from "@/app/sign-in/signIn.module.css";
import styles from "@/app/verify-email/verifyEmail.module.css";
import resetStyles from "./verifyReset.module.css";

export const metadata: Metadata = {
  title: "Verify Reset Code | Zio Lottery",
  description: "Verify your password reset code and choose a new password.",
};

type Props = { searchParams: Promise<{ email?: string }> };

export default async function VerifyResetPage({ searchParams }: Props) {
  const { email } = await searchParams;
  return <div className={`${authStyles.page} ${styles.page} ${resetStyles.page}`}>
    <header className={authStyles.authHeader}><div className="container">
      <Link href="/" className={authStyles.referenceLogo} aria-label="Zio Lottery home"><Image src={logo} alt="Zio Lottery" width={150} style={{ height: "auto" }} priority /></Link>
      <Link href="/" className={authStyles.backHome}>← <span>Back To Home</span></Link>
    </div></header>
    <ResetCodeFlow initialEmail={email || ""} />
    <FooterFour />
    <ClientWrapper />
  </div>;
}
