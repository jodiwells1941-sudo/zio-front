'use client';

import dynamic from "next/dynamic";
import Header from "@/components/layout/header/Header";
import Breadcrumb from "@/components/layout/banner/Breadcrumb";
import SiteFooter from "@/components/layout/footer/SiteFooter";
import LotteryWinner from "@/components/containers/lottery-winners/LotteryWinner";
import Testimonial from "@/components/containers/testimonial/Testimonial";
import LotteryCardsLoading from "@/components/containers/lottery/LotteryCardsLoading";
import winnerStyles from "@/components/containers/lottery/BettingWinners.module.css";
import BettingWinners from "@/components/containers/lottery/BettingWinners";
import ReferSection from "@/components/containers/ReferSection";
import AboutSection from "@/components/containers/about/AboutSection";
import { getLotteryWinners } from "../api/lottery";
import { useEffect, useState } from "react";

const ClientWrapper = dynamic(
	() => import("@/components/widgets/ClientWrapper")
);

export default function LotteryWinnersPage() {
	const [winners, setWinners] = useState<NonNullable<Parameters<typeof BettingWinners>[0]["winners"]>>([]);
	const [status, setStatus] = useState<"loading" | "ready" | "empty" | "error">("loading");

	useEffect(() => {
		let active = true;
		getLotteryWinners()
			.then((response) => {
				if (!active) return;
				const data = response?.data;
				const lotteries = Array.isArray(data) ? data : data ? [data] : [];
				const results = lotteries.filter((lottery) => lottery?.lottery_rounds?.length);
				setWinners(results);
				setStatus(results.length ? "ready" : "empty");
			})
			.catch(() => {
				if (active) setStatus("error");
			});
		return () => { active = false; };
	}, []);

	return (
		<div className="page-wrapper a-cursor">
			<Header />
			<Breadcrumb title="Lottery Winners" />
			<div className="pt-5 mt-md-5 px-0 px-md-2">
				<div className="container">
					{status === "ready" && <BettingWinners winners={winners} compact />}
					{status === "loading" && <LotteryCardsLoading label="Loading lottery winners…" kind="winners" gridClassName={winnerStyles.winnerGrid} />}
					{status === "empty" && <p role="status" className="text-center">No lottery results are available yet.</p>}
					{status === "error" && <p role="alert" className="text-center">Lottery results could not be loaded. Refresh to try again.</p>}
				</div>
			</div>
			<LotteryWinner />
			<AboutSection />
			<Testimonial />
			<ReferSection />
			<SiteFooter />
			<ClientWrapper />
		</div>
	);
}
