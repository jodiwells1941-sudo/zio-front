
import dynamic from "next/dynamic";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import logo from "@/public/images/logo.png";
import FooterTwo from "@/components/layout/footer/FooterTwo";
import LotteryDetails from "@/components/containers/lottery/LotteryDetails";
import styles from "./page.module.css";

const ClientWrapper = dynamic(
  () => import("@/components/widgets/ClientWrapper")
);

export const generateMetadata = async (): Promise<Metadata> => ({
  title: "Lottery Details | Zio Lottery",
  description: "View lottery prizes, draw times, winning numbers, and ticket information.",
  keywords: ["lottery details", "lottery prizes", "draw results", "Zio Lottery"],
});

// Accept params as a prop
const page = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params;

  return (
    <div className={`page-wrapper a-cursor ${styles.page}`}>
      <header className={styles.hero}>
        <div className={styles.heroInner}>
          <Link href="/" className={styles.logo} aria-label="Zio Lottery home"><Image src={logo} alt="Zio Lottery" width={170} priority /></Link>
          <div className={styles.heroCopy}>
            <h1><i className="ti ti-ticket" aria-hidden="true" /> Lottery <em>Details</em></h1>
            <nav aria-label="Breadcrumb"><Link href="/"><i className="ti ti-home" aria-hidden="true" /> Home</Link><span>›</span><span>Lottery Details</span></nav>
          </div>
          <Image className={styles.heroArt} src="/images/lottery-details-banner-art.png" width={1536} height={1024} alt="" aria-hidden="true" priority sizes="(max-width: 767px) 55vw, 52vw" />
        </div>
      </header>
      <main className={styles.detailsContent}>
        <LotteryDetails slug={slug} publicMode />
      </main>
      <FooterTwo />
      <ClientWrapper />
    </div>
  );
};

export default page;
