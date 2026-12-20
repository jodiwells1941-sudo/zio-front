import dynamic from "next/dynamic";
import Link from "next/link";
import Header from "@/components/layout/header/Header";
import HeroSectionThree from "@/components/layout/banner/HeroSectionThree";
import LotteryTypes from "@/components/containers/lottery/LotteryTypes";
import HomeAboutSection from "@/components/containers/about/HomeAboutSection";
import SelectLottery from "@/components/containers/lottery/SelectLottery";
import Discover from "@/components/containers/discover/Discover";
import WorkSection from "@/components/containers/WorkSection";
import RecentChampions from "@/components/containers/games/RecentChampions";
import AboutTwoSection from "@/components/containers/about/AboutTwoSection";
import HomeCommunity from "@/components/containers/HomeCommunity";
import HomeClosing from "@/components/containers/HomeClosing";
import InvestmentSection from "@/components/dashboard/Investment/InvestmentSection";
import styles from "./homePage.module.css";
import refreshStyles from "./home/refresh.module.css";
import HomeMotion from "./home/HomeMotion";

const Sponsors = dynamic(() => import("@/components/containers/Sponsors"));

const ClientWrapper = dynamic(
	() => import("@/components/widgets/ClientWrapper")
);


const sections = [
	["ti-ticket", "Live Draws", "#trending-lotteries-title"],
	["ti-trophy", "Latest Winners", "#recent-champions-title"],
	["ti-list-details", "How It Works", "#how-it-works"],
	["ti-coins", "Investment Plans", "#home-investment-plans"],
];

export default function HomePage({ refreshed = false }: { refreshed?: boolean }) {
	const homeHref = refreshed ? "/home/" : "/";
	return (
		<div id={refreshed ? "refreshed-home" : undefined} className={`page-wrapper a-cursor ${styles.homePage}${refreshed ? ` ${refreshStyles.refresh}` : ""}`}>
			<Header showTopGames={false} homeHref={homeHref} />
			<div className={styles.pageSections}>
				<div className={`${styles.showcase}${refreshed ? ` ${refreshStyles.showcaseBand}` : ""}`}>
					<HeroSectionThree />
					<Sponsors />
				</div>
				{refreshed && (
					<nav data-home-reveal className={refreshStyles.sectionNav} aria-label="Explore the homepage">
						<div className="container">
							<ul>
								{sections.map(([icon, label, href]) => (
									<li key={href}><Link href={href}><i className={`ti ${icon}`} aria-hidden="true" />{label}</Link></li>
								))}
							</ul>
						</div>
					</nav>
				)}
				<LotteryTypes />
				<div className={`${styles.winnersShowcase}${refreshed ? ` ${refreshStyles.winnersBand}` : ""}`}>
					<HomeAboutSection />
					<RecentChampions />
				</div>
				<Discover />
				<WorkSection />
				<SelectLottery />
				<AboutTwoSection />

				<div id={refreshed ? "home-investment-plans" : undefined}>
					<InvestmentSection
						home
						title={<>Secure <em>Investment Platform</em></>}
						description="Compare the available plans by duration, payout schedule, and investment amount."
						wrapperClassName="investment-history-area investment-area"
					/>
				</div>

				<HomeCommunity />
				<HomeClosing homeHref={homeHref} />
			</div>
			{refreshed && <HomeMotion />}
			<ClientWrapper />
		</div>
	);
}
