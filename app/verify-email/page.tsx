import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import logo from "@/public/images/logo.png";
import FooterFour from "@/components/layout/footer/FooterFour";
import ClientWrapper from "@/components/widgets/ClientWrapper";
import VerifyEmailFlow from "@/components/containers/VerifyEmailFlow";
import authStyles from "@/app/sign-in/signIn.module.css";
import styles from "./verifyEmail.module.css";

export const metadata: Metadata = {
  title: "Verify Your Email | Zio Lottery",
  description: "Verify your email and secure your Zio Lottery account.",
};

type Props = { searchParams: Promise<{ email?: string }> };

export default async function VerifyEmailPage({ searchParams }: Props) {
  const { email } = await searchParams;
  return <div className={`${authStyles.page} ${styles.page}`}>
    <header className={authStyles.authHeader}><div className="container">
      <Link href="/" className={authStyles.referenceLogo} aria-label="Zio Lottery home"><Image src={logo} alt="Zio Lottery" width={150} style={{ height: "auto" }} priority /></Link>
      <Link href="/" className={authStyles.backHome}>← <span>Back To Home</span></Link>
    </div></header>
    <VerifyEmailFlow initialEmail={email || ""} />
    <FooterFour />
    <ClientWrapper />
  </div>;
}
