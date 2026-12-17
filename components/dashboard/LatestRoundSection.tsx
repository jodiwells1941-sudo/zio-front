"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { getLotteryLatestOneRound } from "@/app/api/lottery";
import { lotteryCardAccent, lotteryCardBackground } from "@/components/containers/lottery/lotteryCardBackground";
import LotterySkeleton from "./LotterySkeleton";
import styles from "./LatestRoundSection.module.css";

type Prize = {
  position: number;
  winner_amount?: number;
  winner_ticket?: { ticket_code?: string };
};
import { winnerCardThemeStyle, type WinnerTheme } from "@/components/containers/lottery/winnerCardTheme";

type Round = WinnerTheme & {
  id: number; count?: number; name?: string; lottery_name?: string; end_time?: string; img?: string;
  theme_color?: string | null; theme_colors?: { primary?: string | null };
  lottery?: WinnerTheme & { name?: string; feature_img_url?: string | null; theme_color?: string | null; theme_colors?: { primary?: string | null } };
  lottery_round_prizes?: Prize[];
};
const money = (value?: number) => new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 2,
}).format(Number(value || 0));
const ordinal = (n: number) => n % 100 >= 11 && n % 100 <= 13 ? n + "th" : n + (["th", "st", "nd", "rd"][n % 10] || "th");

function LatestRoundCard({ round }: { round: Round }) {
  const name = round.name || round.lottery_name || round.lottery?.name || "Lottery";
  const savedColor = round.theme_color || round.theme_colors?.primary || round.lottery?.theme_color || round.lottery?.theme_colors?.primary || "#a855f7";
  const accent = lotteryCardAccent(savedColor, name);
  const theme = { ...winnerCardThemeStyle(round.lottery ?? {}, round), "--result-accent": accent, "--result-bg": `url("${lotteryCardBackground(savedColor, name)}")` } as CSSProperties;
  const logo = round.lottery?.feature_img_url || round.img;
  const prizes = [...(round.lottery_round_prizes || [])].sort((a, b) => a.position - b.position).slice(0, 10);
  const date = round.end_time ? new Date(round.end_time) : null;
  return <article className={styles.card} style={theme}>
    <div className={styles.header}>
      <span className={styles.round}>Round {round.count ?? round.id}</span>
      <span className={styles.status}><span className={styles.statusDot} /> Latest result</span>
    </div>
    {logo && <div className={styles.logoWrap}><Image src={logo} alt={`${name} logo`} width={148} height={68} className={styles.logo} unoptimized /></div>}
    <h3 className={styles.title}>{name}</h3>
    <p className={styles.drawDate}>{date && !Number.isNaN(date.getTime()) ? `Drawn ${date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}` : "Latest draw"}</p>
    <div className={styles.resultHeader}><span>Winning results</span><span>{prizes.length} prizes</span></div>
    <div className={styles.rows}>
      {prizes.length ? prizes.map((prize) => <div className={styles.row} key={prize.position}>
        <span className={styles.rank}><span aria-hidden="true">{prize.position === 1 ? "🏆" : prize.position <= 3 ? "🏅" : "✦"}</span>{ordinal(prize.position)}</span>
        <span className={styles.ticket}>{prize.winner_ticket?.ticket_code || "Pending"}</span>
        <strong className={styles.amount}>{money(prize.winner_amount)}</strong>
      </div>) : <p className={styles.empty}>Results will appear after the draw.</p>}
    </div>
    <Link className={styles.link} href="/dashboard/lottery-result/">View all results <span aria-hidden="true">→</span></Link>
  </article>;
}

export default function LatestRoundSection() {
  const [round, setRound] = useState<Round | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    getLotteryLatestOneRound()
      .then((res) => { if (active) setRound(res?.data || null); })
      .catch(() => { if (active) setRound(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  if (loading) return <LotterySkeleton />;
  if (!round) return <p className={styles.empty}>No lottery results available yet.</p>;
  return <LatestRoundCard round={round} />;
}
