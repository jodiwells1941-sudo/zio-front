import type { Metadata } from "next";
import SiteFooter from "@/components/layout/footer/SiteFooter";
import Header from "@/components/layout/header/Header";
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
    <Header />
    <ResetCodeFlow initialEmail={email || ""} />
    <SiteFooter />
    <ClientWrapper />
  </div>;
}
