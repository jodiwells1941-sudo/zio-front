import dynamic from "next/dynamic";
import type { Metadata } from "next";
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

const Sponsors = dynamic(() => import("@/components/containers/Sponsors"));

const ClientWrapper = dynamic(
	() => import("@/components/widgets/ClientWrapper")
);


export const generateMetadata = async (): Promise<Metadata> => ({
	title: "Home | Zio Lottery – Online Lottery Platform",
	description:
		"Welcome to Zio Lottery – the ultimate online lottery experience.",
	keywords: ["crypto gaming", "lottery", "lotto", "zio", "jio", "gio", "ziolottery", "jiolottery", "giolottery", "Zio Lottery", "casino", "blockchain"],
	openGraph: {
		title: "Official Zio Lottery – Secure Online Lottery Platform",
		description: "Experience seamless blockchain - based gaming and lotteries.",
		url: "https://ziolottery.com/",
		siteName: "Zio Lottery",
		images: [
			{
				url: "/images/og-image.png",
				width: 1200,
				height: 630,
				alt: "Lottery img",
			},
		],
		type: "website",
	},
	twitter: { card: "summary_large_image" },
});

const page = () => {
	return (
		<div className={`page-wrapper a-cursor ${styles.homePage}`}>
			<Header showTopGames={false} />
			<div className={styles.pageSections}>
				<div className={styles.showcase}>
					<HeroSectionThree />
					<Sponsors />
				</div>
				<LotteryTypes />
				<div className={styles.winnersShowcase}>
					<HomeAboutSection />
					<RecentChampions />
				</div>
				<Discover />
				<WorkSection />
				<SelectLottery />
				<AboutTwoSection />

				<InvestmentSection
					home
					title={<>Secure <em>Investment Platform</em></>}
					description="Compare the available plans by duration, payout schedule, and investment amount."
					wrapperClassName="investment-history-area investment-area"
				/>

				<HomeCommunity />
				<HomeClosing />
			</div>
			<ClientWrapper />
		</div>
	);
};

export default page;
