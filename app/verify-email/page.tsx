import type { Metadata } from "next";
import SiteFooter from "@/components/layout/footer/SiteFooter";
import Header from "@/components/layout/header/Header";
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
    <Header />
    <VerifyEmailFlow initialEmail={email || ""} />
    <SiteFooter />
    <ClientWrapper />
  </div>;
}
