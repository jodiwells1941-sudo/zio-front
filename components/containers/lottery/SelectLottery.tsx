'use client';

import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import crown from "@/public/images/banner/pick-lottery-crown.webp";
import LotteryWinnerCards from "./LotteryWinnerCards";
import LotterySkeleton from "@/components/dashboard/LotterySkeleton";
import { useEffect, useState, type ComponentProps } from "react";
import { getLotteryLatestRounds } from "@/app/api/lottery";
import { Laurels } from "./WinnerShield";
import styles from "./SelectLottery.module.css";

const LotteryTypeSlider = dynamic(() => import("./LotteryTypeSlider"));

const stats = [
	["fa-users", "15M+", "Total Players"],
	["fa-trophy", "20M+", "Total Winners"],
	["fa-coins", "5K+", "Total Payouts"],
	["fa-ticket", "25M+", "Tickets Sold"],
	["fa-calendar-days", "Live", "Lottery Rounds"],
];

const SelectLottery = ({ showStats = true, autoplayDelay = 3000 }: { showStats?: boolean; autoplayDelay?: number }) => {

	const [winners, setWinners] = useState<ComponentProps<typeof LotteryTypeSlider>["winners"]>([]);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		let active = true;
		void getLotteryLatestRounds()
			.then((response) => {
				if (!active) return;
				const latest = response?.data?.data;
				setWinners(Array.isArray(latest) ? latest : []);
			})
			.catch(() => {
				if (active) setWinners([]);
			})
			.finally(() => {
				if (active) setLoading(false);
			});
		return () => { active = false; };
	}, []);

	return (
		<section
			className={`lottery-details lottery-alternate lottery home-compact-section home-pick-numbers ${styles.section}`}
			aria-labelledby="pick-lottery-title"
		>
			<div className="container">
				<header className={styles.top}>
					{showStats && (
						<div className={styles.statsRow}>
							<Laurels />
							<ul className={styles.stats} aria-label="Lottery statistics">
								{stats.map(([icon, value, label]) => (
									<li key={label}>
										<i className={`fa-solid ${icon}`} aria-hidden="true" />
										<span><strong>{value}</strong>{label}</span>
									</li>
								))}
							</ul>
							<Laurels right />
						</div>
					)}
					<div className={styles.banner}>
						<div>
							<span className={styles.badge}><strong>Pick,</strong> Lucky Numbers</span>
							<div className={styles.heading}>
								<Laurels />
								<h2 id="pick-lottery-title">Pick Your <em>Winning</em> <span>Numbers</span></h2>
								<Laurels right />
							</div>
						</div>
						<div className={styles.description}>
							<p>Explore the featured lottery draws at Zio Lottery, where every ticket brings you closer to exciting rewards and opportunities.</p>
							<Link href="/lottery" className={styles.cta}>
								Explore All Lotteries <i className="ti ti-arrow-right" aria-hidden="true" />
							</Link>
						</div>
						<Image className={styles.artwork} data-home-float data-home-tilt src={crown} alt="" sizes="(max-width: 575px) 235px, (max-width: 991px) 36vw, 24vw" />
					</div>
				</header>
				<div className={styles.carousel}>
					{loading ? <LotterySkeleton /> : winners.length > 0 ? <LotteryTypeSlider winners={winners} pick autoplayDelay={autoplayDelay} /> : null}
				</div>
				<LotteryWinnerCards compact referenceHeader mobileSideControls autoplayDelay={autoplayDelay} />
			</div>
		</section>
	);
};

export default SelectLottery;
