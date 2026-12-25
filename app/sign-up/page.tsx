import type { Metadata } from "next";
import AuthenticationSection from "@/components/containers/AuthenticationSection";
import SiteFooter from "@/components/layout/footer/SiteFooter";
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
      <Header />
      <AuthenticationSection initialTab="signup" />
      <SiteFooter />
      <ClientWrapper />
    </div>
  );
}
