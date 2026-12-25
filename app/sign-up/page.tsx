import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import logo from "@/public/images/logo.png";
import AuthenticationSection from "@/components/containers/AuthenticationSection";
import FooterFour from "@/components/layout/footer/FooterFour";
import ClientWrapper from "@/components/widgets/ClientWrapper";
import styles from "@/app/sign-in/signIn.module.css";

export const metadata: Metadata = {
  title: "Sign Up | Zio Lottery – Online Lottery Platform",
  description: "Create your Zio Lottery account.",
};

export default function SignUpPage() {
  return (
    <div className={`page-wrapper ${styles.page}`}>
      <header className={styles.authHeader}>
        <div className="container">
          <Link href="/" className={styles.referenceLogo} aria-label="Zio Lottery home"><Image src={logo} alt="Zio Lottery" width={150} style={{ height: "auto" }} priority /></Link>
          <Link href="/" className={styles.backHome}>← <span>Back To Home</span></Link>
        </div>
      </header>
      <AuthenticationSection initialTab="signup" />
      <FooterFour />
      <ClientWrapper />
    </div>
  );
}
