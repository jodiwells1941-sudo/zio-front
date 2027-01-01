import type { Metadata } from "next";
import ForgotPasswordSection from "@/components/containers/ForgotPasswordSection";
import Header from "@/components/layout/header/Header";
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
      <Header logoOnly />
      <ForgotPasswordSection token={token} initialEmail={email} />
      <footer className={authStyles.authCopyright}>© {new Date().getFullYear()} Zio Lottery. All Rights Reserved.</footer>
      <ClientWrapper />
    </div>
  );
}
