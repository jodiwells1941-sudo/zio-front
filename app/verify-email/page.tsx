import type { Metadata } from "next";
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
    <Header logoOnly />
    <VerifyEmailFlow initialEmail={email || ""} />
    <footer className={authStyles.authCopyright}>© {new Date().getFullYear()} Zio Lottery. All Rights Reserved.</footer>
    <ClientWrapper />
  </div>;
}
