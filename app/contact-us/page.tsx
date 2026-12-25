import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/layout/header/Header";
import ContactSection from "@/components/containers/ContactSection";
import ContactMap from "@/components/containers/ContactMap";
import SiteFooter from "@/components/layout/footer/SiteFooter";
import ClientWrapper from "@/components/widgets/ClientWrapper";
import styles from "./contactPage.module.css";
import homeStyles from "@/app/homePage.module.css";

export const metadata: Metadata = {
  title: "Contact Us | Zio Lottery",
  description: "Contact Zio Lottery support for account help, questions, or feedback.",
};

export default function ContactPage() {
  return <div className={`page-wrapper ${styles.page} ${homeStyles.homePage}`}>
    <Header />
    <section className={styles.hero}>
      <div className={styles.heroInner}>
        <div className={styles.heroCopy}><h1><span className={styles.heroMailIcon} aria-hidden="true"><svg viewBox="0 0 52 38" fill="none"><defs><linearGradient id="contactEnvelopeGold" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#FFE965"/><stop offset="1" stopColor="#F3A82C"/></linearGradient></defs><rect x="2" y="3" width="48" height="32" rx="2" fill="url(#contactEnvelopeGold)" stroke="#48204E" strokeWidth="3.5"/><path d="M4 7 26 22 48 7" stroke="#48204E" strokeWidth="3.3" strokeLinejoin="round"/><path d="m4 32 16-14m28 14L32 18" stroke="#69305B" strokeWidth="2.5"/></svg></span><span className={styles.heroTitleText}>Contact <em>Us</em></span></h1><nav aria-label="Breadcrumb"><Link href="/"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5 2 11h2.3v10h6.1v-6.3h3.2V21h6.1V11H22L12 2.5Z"/></svg> Home</Link><span>›</span><span>Contact Us</span></nav></div>
        <div className={styles.heroScene} aria-hidden="true">
          <span className={`${styles.heroBall} ${styles.ballOne}`}><Image src="/images/contact-banner-ball-3.png" width={1254} height={1254} alt="" /><span className={styles.ballNumber}>3</span></span>
          <span className={`${styles.heroBall} ${styles.ballTwo}`}><Image src="/images/contact-banner-ball-3.png" width={1254} height={1254} alt="" /><span className={styles.ballNumber}>5</span></span>
          <span className={`${styles.heroBall} ${styles.ballThree}`}><Image src="/images/contact-banner-ball-3.png" width={1254} height={1254} alt="" /><span className={styles.ballNumber}>7</span></span>
          <Image className={`${styles.heroBall} ${styles.ballFour}`} src="/images/contact-banner-ball-8.png" width={1254} height={1254} alt="" />
          <Image className={styles.heroPlayer} src="/images/contact-banner-player.png" width={1536} height={1024} alt="" sizes="(max-width: 767px) 42vw, 32vw" />
          <span className={styles.heroTicket}>
            <span className={styles.ticketFace}>
              <strong>LOTTERY</strong>
              <span className={styles.ticketBarcode} />
              <small>LOTTERY TICKET</small>
            </span>
            <span className={styles.ticketStub}>ZIO LOTTERY · 2026</span>
          </span>
        </div>
      </div>
    </section>
    <main className={styles.contactSurface}>
      <ContactSection />
      <ContactMap />
    </main>
    <SiteFooter />
    <ClientWrapper />
  </div>;
}
