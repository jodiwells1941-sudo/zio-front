import dynamic from "next/dynamic";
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


export default function HomePage() {
	return (
		<div id="refreshed-home" className={`page-wrapper a-cursor ${styles.homePage} ${refreshStyles.refresh}`}>
			<Header showTopGames={false} />
			<div className={`${styles.pageSections} ${refreshStyles.sectionSpacing}`}>
				<div className={`${styles.showcase} ${refreshStyles.showcaseBand}`}>
					<HeroSectionThree />
					<Sponsors />
				</div>
				<LotteryTypes />
				<div className={`${styles.winnersShowcase} ${refreshStyles.winnersBand}`}>
					<HomeAboutSection />
					<RecentChampions />
				</div>
				<Discover />
				<WorkSection />
				<SelectLottery showStats={false} autoplayDelay={30000} />
				<AboutTwoSection />

				<div id="home-investment-plans">
					<InvestmentSection
						home
						title={<>Secure <em>Investment Platform</em></>}
						description="Compare the available plans by duration, payout schedule, and investment amount."
						wrapperClassName="investment-history-area investment-area"
					/>
				</div>

				<HomeCommunity />
				<HomeClosing />
			</div>
			<HomeMotion />
			<ClientWrapper />
		</div>
	);
}
