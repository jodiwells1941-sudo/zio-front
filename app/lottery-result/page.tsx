import dynamic from "next/dynamic";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/layout/header/Header";
import LotteryWinnerCards from "@/components/containers/lottery/LotteryWinnerCards";
import HomeAboutSection from "@/components/containers/about/HomeAboutSection";
import AboutTwoSection from "@/components/containers/about/AboutTwoSection";
import HomeClosing from "@/components/containers/HomeClosing";
import SiteFooter from "@/components/layout/footer/SiteFooter";
import homeStyles from "@/app/homePage.module.css";
import refreshStyles from "@/app/home/refresh.module.css";
import bannerStyles from "@/app/contact-us/contactPage.module.css";
import styles from "@/app/about-us/aboutPage.module.css";
import pageStyles from "./lotteryResultPage.module.css";

const ClientWrapper = dynamic(() => import("@/components/widgets/ClientWrapper"));

export const generateMetadata = async (): Promise<Metadata> => ({
	title: "Lottery Results | Zio Lottery – Official Draw Results",
	description: "View published Zio Lottery draw results and winning numbers.",
	keywords: ["lottery results", "winning numbers", "Zio Lottery", "draw results"],
	openGraph: {
		title: "Lottery Results | Zio Lottery",
		description: "View published Zio Lottery draw results and winning numbers.",
		url: "https://ziolottery.com/lottery-result/",
		siteName: "Zio Lottery",
		images: [{ url: "/images/og-image.png", width: 1200, height: 630, alt: "Zio Lottery results" }],
		type: "website",
	},
	twitter: { card: "summary_large_image" },
});

export default function LotteryResultPage() {
	return (
		<div className={`page-wrapper a-cursor ${styles.page} ${homeStyles.homePage} ${refreshStyles.refresh}`}>
			<Header />
			<section className={`${bannerStyles.hero} ${pageStyles.heroBanner}`}>
				<div className={`${bannerStyles.heroInner} ${styles.heroInner}`}>
					<div className={bannerStyles.heroCopy}>
						<h1><span className={bannerStyles.heroMailIcon} aria-hidden="true"><svg viewBox="0 0 52 38" fill="none"><path d="M5 10h5a4 4 0 0 0 0 8H5v10h42V18h-5a4 4 0 0 0 0-8h5V3H5v7Z" fill="#FFD352" stroke="#5D2371" strokeWidth="3" strokeLinejoin="round"/><path d="M23 6v19" stroke="#7A3189" strokeWidth="2" strokeDasharray="3 3"/><circle cx="35" cy="16" r="5" fill="#7A3189"/></svg></span><span className={bannerStyles.heroTitleText}>Lottery <em>Results</em></span></h1>
						<nav aria-label="Breadcrumb"><Link href="/"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5 2 11h2.3v10h6.1v-6.3h3.2V21h6.1V11H22L12 2.5Z"/></svg> Home</Link><span>›</span><span>Lottery Results</span></nav>
					</div>
					<div className={bannerStyles.heroScene} aria-hidden="true">
						<span className={`${bannerStyles.heroBall} ${bannerStyles.ballOne}`}><Image src="/images/contact-banner-ball-3.png" width={1254} height={1254} alt=""/><span className={bannerStyles.ballNumber}>3</span></span>
						<span className={`${bannerStyles.heroBall} ${bannerStyles.ballTwo}`}><Image src="/images/contact-banner-ball-3.png" width={1254} height={1254} alt=""/><span className={bannerStyles.ballNumber}>5</span></span>
						<span className={`${bannerStyles.heroBall} ${bannerStyles.ballThree}`}><Image src="/images/contact-banner-ball-3.png" width={1254} height={1254} alt=""/><span className={bannerStyles.ballNumber}>7</span></span>
						<Image className={`${bannerStyles.heroBall} ${bannerStyles.ballFour}`} src="/images/contact-banner-ball-8.png" width={1254} height={1254} alt=""/>
						<Image className={`${bannerStyles.heroPlayer} ${pageStyles.mobileHeroPlayer}`} src="/images/contact-banner-player.png" width={1536} height={1024} alt="" sizes="(max-width: 767px) 42vw, 32vw"/>
						<span className={bannerStyles.heroTicket}><span className={bannerStyles.ticketFace}><strong>LOTTERY</strong><span className={bannerStyles.ticketBarcode}/><small>LOTTERY TICKET</small></span><span className={bannerStyles.ticketStub}>ZIO LOTTERY · 2026</span></span>
					</div>
				</div>
			</section>
			<div className={`${homeStyles.pageSections} ${refreshStyles.sectionSpacing} ${pageStyles.pageSections}`}>
				<section className="home-compact-section" aria-label="Published lottery results">
					<div className="container"><LotteryWinnerCards compact /></div>
				</section>
				<HomeAboutSection />
				<AboutTwoSection />
				<HomeClosing sectionsOnly />
				<SiteFooter showMobileContact />
			</div>
			<ClientWrapper />
		</div>
	);
}
