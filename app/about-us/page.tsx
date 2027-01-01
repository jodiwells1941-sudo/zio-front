import dynamic from "next/dynamic";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/layout/header/Header";
import HomeAboutSection from "@/components/containers/about/HomeAboutSection";
import AboutTwoSection from "@/components/containers/about/AboutTwoSection";
import HomeClosing from "@/components/containers/HomeClosing";
import SiteFooter from "@/components/layout/footer/SiteFooter";
import homeStyles from "@/app/homePage.module.css";
import refreshStyles from "@/app/home/refresh.module.css";
import bannerStyles from "@/app/contact-us/contactPage.module.css";
import styles from "./aboutPage.module.css";

const ClientWrapper = dynamic(() => import("@/components/widgets/ClientWrapper"));

export const generateMetadata = async (): Promise<Metadata> => ({
	title: "About | Zio Lottery – Online Lottery Platform",
	description: "Learn how Zio Lottery supports fair draws, secure payouts, and a trusted lottery experience.",
	keywords: ["crypto gaming", "lottery", "lotto", "zio", "jio", "gio", "ziolottery", "jiolottery", "giolottery", "Zio Lottery", "casino", "blockchain"],
	openGraph: {
		title: "Official Zio Lottery – Secure Online Lottery Platform",
		description: "Experience seamless blockchain - based gaming and lotteries.",
		url: "https://ziolottery.com/",
		siteName: "Zio Lottery",
		images: [{ url: "/images/og-image.png", width: 1200, height: 630, alt: "Lottery img" }],
		type: "website",
	},
	twitter: { card: "summary_large_image" },
});

export default function AboutPage() {
	return (
		<div className={`page-wrapper a-cursor ${styles.page} ${homeStyles.homePage} ${refreshStyles.refresh}`}>
			<Header />
			<section className={`${bannerStyles.hero} ${styles.heroBanner}`}>
				<div className={`${bannerStyles.heroInner} ${styles.heroInner}`}>
					<div className={bannerStyles.heroCopy}>
						<h1><span className={bannerStyles.heroMailIcon} aria-hidden="true"><svg viewBox="0 0 52 38" fill="none"><circle cx="26" cy="19" r="16" fill="#FFD352" stroke="#5D2371" strokeWidth="3"/><circle cx="26" cy="11" r="2.5" fill="#5D2371"/><path d="M26 17v11" stroke="#5D2371" strokeWidth="4" strokeLinecap="round"/></svg></span><span className={bannerStyles.heroTitleText}>About <em>Us</em></span></h1>
						<nav aria-label="Breadcrumb"><Link href="/"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5 2 11h2.3v10h6.1v-6.3h3.2V21h6.1V11H22L12 2.5Z"/></svg> Home</Link><span>›</span><span>About Us</span></nav>
					</div>
					<div className={bannerStyles.heroScene} aria-hidden="true">
						<span className={`${bannerStyles.heroBall} ${bannerStyles.ballOne}`}><Image src="/images/contact-banner-ball-3.png" width={1254} height={1254} alt=""/><span className={bannerStyles.ballNumber}>3</span></span>
						<span className={`${bannerStyles.heroBall} ${bannerStyles.ballTwo}`}><Image src="/images/contact-banner-ball-3.png" width={1254} height={1254} alt=""/><span className={bannerStyles.ballNumber}>5</span></span>
						<span className={`${bannerStyles.heroBall} ${bannerStyles.ballThree}`}><Image src="/images/contact-banner-ball-3.png" width={1254} height={1254} alt=""/><span className={bannerStyles.ballNumber}>7</span></span>
						<Image className={`${bannerStyles.heroBall} ${bannerStyles.ballFour}`} src="/images/contact-banner-ball-8.png" width={1254} height={1254} alt=""/>
						<Image className={`${bannerStyles.heroPlayer} ${styles.mobileHeroPlayer}`} src="/images/contact-banner-player.png" width={1536} height={1024} alt="" sizes="(max-width: 767px) 42vw, 32vw"/>
						<span className={bannerStyles.heroTicket}><span className={bannerStyles.ticketFace}><strong>LOTTERY</strong><span className={bannerStyles.ticketBarcode}/><small>LOTTERY TICKET</small></span><span className={bannerStyles.ticketStub}>ZIO LOTTERY · 2026</span></span>
					</div>
				</div>
			</section>
			<div className={`${homeStyles.pageSections} ${refreshStyles.sectionSpacing} ${styles.pageSections}`}>
				<HomeAboutSection />
				<AboutTwoSection />
				<HomeClosing sectionsOnly />
				<SiteFooter />
			</div>
			<ClientWrapper />
		</div>
	);
}
