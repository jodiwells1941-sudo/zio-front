"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ComponentProps } from "react";
import { getLotteryLatestRounds, getLotteryWinners } from "@/app/api/lottery";
import trophy from "@/public/images/banner/recent-champions-trophy.webp";
import BettingWinners from "../lottery/BettingWinners";
import LotteryTypeSlider from "../lottery/LotteryTypeSlider";
import { Laurels } from "../lottery/WinnerShield";
import styles from "./RecentChampions.module.css";

const stats = [
    ["ti-users", "20M+", "Total Winners"],
    ["ti-ticket", "25M+", "Tickets Sold"],
    ["ti-coins", "5K+", "Total Payouts"],
    ["ti-shield-check", "100%", "Fair & Transparent"],
];

type LatestRounds = ComponentProps<typeof LotteryTypeSlider>["winners"];

type WinnerResults = NonNullable<ComponentProps<typeof BettingWinners>["winners"]>;
type WinnerLottery = Extract<WinnerResults, unknown[]>[number];

export default function RecentChampions() {
    const [rounds, setRounds] = useState<LatestRounds | null>(null);

    const [winners, setWinners] = useState<WinnerLottery[] | null>(null);
    const [resultsFailed, setResultsFailed] = useState(false);

    useEffect(() => {
        let active = true;
        void getLotteryLatestRounds()
            .then((response) => {
                if (active) {
                    const latest = response?.data?.data;
                    setRounds(Array.isArray(latest) ? latest : []);
                }
            })
            .catch(() => {
                if (active) setRounds([]);
            });
        void getLotteryWinners()
            .then((response) => {
                if (!active) return;
                const data = response?.data;
                const lotteries: WinnerLottery[] = Array.isArray(data) ? data : data ? [data] : [];
                setWinners(lotteries.filter((lottery) => lottery?.lottery_rounds?.length));
            })
            .catch(() => {
                if (active) setResultsFailed(true);
            });
        return () => { active = false; };
    }, []);

    return (
        <section className={styles.section} aria-labelledby="recent-champions-title">
            <div className={`container ${styles.content}`}>
                <header className={styles.header}>
                    <div className={styles.badgeRow}>
                        <Laurels />
                        <span className={styles.badge}><i className="ti ti-trophy" aria-hidden="true" /> Latest, Betting Winners</span>
                        <Laurels right />
                    </div>
                    <h2 id="recent-champions-title">Recent <em>Champions</em> in Action</h2>
                    <p>We celebrate every win, no matter how big or small. Our platform is full of excitement as participants win jackpots and receive amazing lottery prizes every day.</p>
                    <Image className={styles.trophy} data-home-float src={trophy} alt="" sizes="(max-width: 991px) 1px, 330px" />
                </header>
                <ul className={styles.stats}>
                    {stats.map(([icon, value, label]) => (
                        <li key={label}>
                            <i className={`ti ${icon}`} aria-hidden="true" />
                            <span><strong>{value}</strong>{label}</span>
                        </li>
                    ))}
                </ul>
                {rounds?.length ? (
                    <div className={styles.carousel}>
                        <LotteryTypeSlider winners={rounds} champions />
                    </div>
                ) : (
                    <p className={styles.empty} role="status">
                        {rounds ? "Recent winning rounds are currently unavailable." : "Loading recent winners…"}
                    </p>
                )}
                <div className={styles.results} aria-label="Lottery results">
                    {winners?.length ? (
                        <BettingWinners winners={winners} compact />
                    ) : (
                        <p className={styles.resultsStatus} role="status">
                            {resultsFailed ? "Lottery results could not be loaded."
                                : winners ? "No lottery results are available yet." : "Loading lottery results…"}
                        </p>
                    )}
                </div>
                <Link className={styles.resultsLink} href="/lottery-winner">
                    View all results <i className="ti ti-arrow-right" aria-hidden="true" />
                </Link>
            </div>
        </section>
    );
}
