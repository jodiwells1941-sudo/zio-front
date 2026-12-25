
import dynamic from "next/dynamic";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import SiteFooter from "@/components/layout/footer/SiteFooter";
import Header from "@/components/layout/header/Header";
import LotteryDetails from "@/components/containers/lottery/LotteryDetails";
import bannerStyles from "@/app/contact-us/contactPage.module.css";
import homeStyles from "@/app/homePage.module.css";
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
    <div className={`page-wrapper a-cursor ${styles.page} ${homeStyles.homePage}`}>
      <Header />
      <section className={`${bannerStyles.hero} ${styles.detailsHero}`}>
        <div className={bannerStyles.heroInner}>
          <div className={bannerStyles.heroCopy}>
            <h1><span className={bannerStyles.heroMailIcon} aria-hidden="true"><svg viewBox="0 0 52 38" fill="none"><path d="M5 10h5a4 4 0 0 0 0 8H5v10h42V18h-5a4 4 0 0 0 0-8h5V3H5v7Z" fill="#FFD352" stroke="#5D2371" strokeWidth="3" strokeLinejoin="round"/><path d="M23 6v19" stroke="#7A3189" strokeWidth="2" strokeDasharray="3 3"/><circle cx="35" cy="16" r="5" fill="#7A3189"/></svg></span><span className={bannerStyles.heroTitleText}>Lottery <em>Details</em></span></h1>
            <nav aria-label="Breadcrumb"><Link href="/"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5 2 11h2.3v10h6.1v-6.3h3.2V21h6.1V11H22L12 2.5Z"/></svg> Home</Link><span>›</span><span>Lottery Details</span></nav>
          </div>
          <div className={styles.artScene} aria-hidden="true">
            <Image className={`${styles.ball} ${styles.ballEight}`} src="/images/banner/top-rated-pieces/ball-8.webp" width={715} height={720} alt="" priority />
            <Image className={`${styles.ball} ${styles.ballThreeLow}`} src="/images/banner/top-rated-pieces/ball-3.webp" width={702} height={720} alt="" />
            <Image className={`${styles.ball} ${styles.ballFive}`} src="/images/banner/top-rated-pieces/ball-5.webp" width={708} height={720} alt="" />
            <Image className={`${styles.ball} ${styles.ballThreeHigh}`} src="/images/banner/top-rated-pieces/ball-3.webp" width={702} height={720} alt="" />
            <Image className={styles.ticketArtwork} src="/images/lottery-details-ticket-scene-transparent.png" width={1536} height={1024} alt="" priority />
          </div>
        </div>
      </section>
      <main className={styles.detailsContent}>
        <LotteryDetails slug={slug} publicMode />
      </main>
      <SiteFooter />
      <ClientWrapper />
    </div>
  );
};

export default page;
