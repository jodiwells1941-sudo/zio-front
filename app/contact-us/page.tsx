import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/layout/header/Header";
import ContactSection from "@/components/containers/ContactSection";
import ContactMap from "@/components/containers/ContactMap";
import ContactFooter from "@/components/layout/footer/ContactFooter";
import ClientWrapper from "@/components/widgets/ClientWrapper";
import styles from "./contactPage.module.css";

export const metadata: Metadata = {
  title: "Contact Us | Zio Lottery",
  description: "Contact Zio Lottery support for account help, questions, or feedback.",
};

export default function ContactPage() {
  return <div className={`page-wrapper ${styles.page}`}>
    <Header />
    <section className={styles.hero}>
      <div className={styles.heroInner}>
        <div className={styles.heroCopy}><h1><i className="ti ti-mail" aria-hidden="true" /> Contact <em>Us</em></h1><nav aria-label="Breadcrumb"><Link href="/"><i className="ti ti-home" aria-hidden="true" /> Home</Link><span>›</span><span>Contact Us</span></nav></div>
        <Image className={styles.heroArtwork} src="/images/lottery-details-banner-art.png" width={1536} height={1024} alt="" aria-hidden="true" priority sizes="(max-width: 767px) 75vw, 52vw" />
      </div>
    </section>
    <ContactSection />
    <ContactMap />
    <ContactFooter />
    <ClientWrapper />
  </div>;
}
