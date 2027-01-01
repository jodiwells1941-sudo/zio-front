import type { Metadata } from "next";
import AuthenticationSection from "@/components/containers/AuthenticationSection";
import Header from "@/components/layout/header/Header";
import ClientWrapper from "@/components/widgets/ClientWrapper";
import styles from "@/app/sign-in/signIn.module.css";

export const metadata: Metadata = {
  title: "Sign Up | Zio Lottery – Online Lottery Platform",
  description: "Create your Zio Lottery account.",
};

export default function SignUpPage() {
  return (
    <div className={`page-wrapper ${styles.page} ${styles.authDarkPage}`}>
      <Header logoOnly />
      <AuthenticationSection initialTab="signup" />
      <footer className={styles.authCopyright}>© {new Date().getFullYear()} Zio Lottery. All Rights Reserved.</footer>
      <ClientWrapper />
    </div>
  );
}
