import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/layout/header/Header";
import InvestmentSection from "@/components/dashboard/Investment/InvestmentSection";
import RecentChampions from "@/components/containers/games/RecentChampions";
import HomeAboutSection from "@/components/containers/about/HomeAboutSection";
import AboutTwoSection from "@/components/containers/about/AboutTwoSection";
import HomeClosing from "@/components/containers/HomeClosing";
import SiteFooter from "@/components/layout/footer/SiteFooter";
import bannerStyles from "@/app/contact-us/contactPage.module.css";
import homeStyles from "@/app/homePage.module.css";
import refreshStyles from "@/app/home/refresh.module.css";
import winnersStyles from "@/app/lottery-winner/lotteryWinnersPage.module.css";
import styles from "./investmentPage.module.css";

const ClientWrapper = dynamic(() => import("@/components/widgets/ClientWrapper"));

export const metadata: Metadata = {
  title: "Investment Plans | Zio Lottery",
  description: "Compare Zio Lottery investment plans, payout schedules, durations, and returns.",
  openGraph: {
    title: "Investment Plans | Zio Lottery",
    description: "Explore available investment plans and compare their durations and payout schedules.",
    url: "https://ziolottery.com/investment/",
    siteName: "Zio Lottery",
    images: [{ url: "/images/og-image.png", width: 1200, height: 630, alt: "Zio Lottery investment plans" }],
    type: "website",
  },
};

export default function InvestmentPage() {
  return (
    <div className={`page-wrapper a-cursor ${styles.page} ${homeStyles.homePage} ${refreshStyles.refresh}`}>
      <Header />
      <section className={`${bannerStyles.hero} ${styles.heroBanner}`}>
        <div className={bannerStyles.heroInner}>
          <div className={bannerStyles.heroCopy}>
            <h1>
              <span className={bannerStyles.heroMailIcon} aria-hidden="true">
                <svg viewBox="0 0 52 38" fill="none">
                  <path d="M26 2.5 44 9v9.2c0 9.2-7.1 15-18 18.8C15.1 33.2 8 27.4 8 18.2V9L26 2.5Z" fill="#FFD352" stroke="#5D2371" strokeWidth="3" />
                  <path d="m18 19 5.5 5.5L34.5 13" stroke="#5D2371" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <span className={bannerStyles.heroTitleText}>Investment <em>Plans</em></span>
            </h1>
            <nav aria-label="Breadcrumb">
              <Link href="/">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5 2 11h2.3v10h6.1v-6.3h3.2V21h6.1V11H22L12 2.5Z" /></svg>
                Home
              </Link>
              <span>›</span>
              <span>Investment</span>
            </nav>
          </div>
          <div className={bannerStyles.heroScene} aria-hidden="true">
            <span className={`${bannerStyles.heroBall} ${bannerStyles.ballOne}`}><Image src="/images/contact-banner-ball-3.png" width={1254} height={1254} alt="" /><span className={bannerStyles.ballNumber}>3</span></span>
            <span className={`${bannerStyles.heroBall} ${bannerStyles.ballTwo}`}><Image src="/images/contact-banner-ball-3.png" width={1254} height={1254} alt="" /><span className={bannerStyles.ballNumber}>5</span></span>
            <span className={`${bannerStyles.heroBall} ${bannerStyles.ballThree}`}><Image src="/images/contact-banner-ball-3.png" width={1254} height={1254} alt="" /><span className={bannerStyles.ballNumber}>7</span></span>
            <Image className={`${bannerStyles.heroBall} ${bannerStyles.ballFour}`} src="/images/contact-banner-ball-8.png" width={1254} height={1254} alt="" />
            <Image className={`${bannerStyles.heroPlayer} ${styles.mobileHeroPlayer}`} src="/images/contact-banner-player.png" width={1536} height={1024} alt="" sizes="(max-width: 767px) 42vw, 32vw" />
            <span className={bannerStyles.heroTicket}><span className={bannerStyles.ticketFace}><strong>INVEST</strong><span className={bannerStyles.ticketBarcode} /><small>ZIO LOTTERY</small></span><span className={bannerStyles.ticketStub}>PLAN · 2026</span></span>
          </div>
        </div>
      </section>

      <main className={styles.content}>
        <InvestmentSection
          title={<>Secure <em>Investment Platform</em></>}
          description="Compare every available plan by duration, payout schedule, investment amount, and return."
          wrapperClassName="container investment-history-area investment-area"
          showOverview
        />
      </main>

      <div className={`${homeStyles.pageSections} ${refreshStyles.sectionSpacing} ${winnersStyles.pageSections}`}>
        <RecentChampions showMobileDetails />
        <HomeAboutSection />
        <AboutTwoSection />
        <HomeClosing sectionsOnly />
        <SiteFooter />
      </div>
      <ClientWrapper />
    </div>
  );
}
