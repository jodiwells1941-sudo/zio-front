"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Slider from "react-slick";
import { getLotteryLatestResults } from "@/app/api/lottery";
import { lotteryCardAccent, lotteryCardBackground } from "@/components/containers/lottery/lotteryCardBackground";
import styles from "./LatestRoundSection.module.css";
import carouselStyles from "./TopInvestmentCard.module.css";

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
  const name = round.lottery?.name || round.lottery_name || round.name?.replace(/\s*[-–—]?\s*Round\s+\d+\s*$/i, "") || "Lottery";
  const savedColor = round.theme_color || round.theme_colors?.primary || round.lottery?.theme_color || round.lottery?.theme_colors?.primary || "#a855f7";
  const accent = lotteryCardAccent(savedColor, name);
  const theme = { ...winnerCardThemeStyle(round.lottery ?? {}, round), "--result-accent": accent, "--result-bg": `url("${lotteryCardBackground(savedColor, name)}")` } as CSSProperties;
  const logo = round.lottery?.feature_img_url || round.img;
  const prizes = [...(round.lottery_round_prizes || [])].sort((a, b) => a.position - b.position).slice(0, 3);
  const hasResults = prizes.some((prize) => prize.winner_ticket?.ticket_code);
  const date = round.end_time ? new Date(round.end_time) : null;
  return <article className={styles.card} style={theme}>
    <div className={styles.header}>
      <span className={styles.round}>Round {round.count ?? round.id}</span>
      <span className={styles.status}><span className={styles.statusDot} /> {hasResults ? "Completed" : "Pending"}</span>
    </div>
    {logo && <div className={styles.logoWrap}><Image src={logo} alt={`${name} logo`} width={148} height={68} className={styles.logo} unoptimized /></div>}
    <h3 className={styles.title}>{name}</h3>
    <p className={styles.drawDate}>{date && !Number.isNaN(date.getTime()) ? `Drawn ${date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}` : "Latest draw"}</p>
    <div className={styles.resultHeader}><span>Winning results</span><span>{prizes.length ? `Top ${prizes.length}` : "Pending"}</span></div>
    <div className={styles.rows}>
      {prizes.length ? prizes.map((prize) => <div className={styles.row} key={prize.position}>
        <span className={styles.rank}><span className={styles.medal} data-rank={prize.position} aria-hidden="true">{prize.position}</span>{ordinal(prize.position)}</span>
        <span className={styles.ticket}>{prize.winner_ticket?.ticket_code || "Pending"}</span>
        <strong className={styles.amount}>{prize.winner_ticket?.ticket_code || Number(prize.winner_amount) > 0 ? money(prize.winner_amount) : "—"}</strong>
      </div>) : <p className={styles.empty}>Results will appear after the draw.</p>}
    </div>
    <Link className={styles.link} href="/dashboard/lottery-result/">View all results <i className="fa-solid fa-chevron-right" aria-hidden="true" /></Link>
  </article>;
}

export default function LatestRoundSection() {
  const slider = useRef<Slider>(null);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [position, setPosition] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    let active = true;
    getLotteryLatestResults()
      .then((response) => {
        if (!active) return;
        const data = response?.data?.data;
        setRounds(Array.isArray(data) ? data.slice(0, 5) : []);
        setStatus("ready");
      })
      .catch(() => { if (active) setStatus("error"); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  if (status === "loading") {
    return <div role="status" className={styles.loading}>
      <span className="visually-hidden">Loading recent lottery results…</span>
      <span aria-hidden="true" /><span aria-hidden="true" /><span aria-hidden="true" />
    </div>;
  }
  if (status === "error") return <p role="alert" className={styles.empty}>Lottery results could not be loaded.</p>;
  if (!rounds.length) return <p className={styles.empty}>No lottery results available yet.</p>;
  if (rounds.length === 1) return <LatestRoundCard round={rounds[0]} />;

  return (
    <section className={styles.slider} aria-label="Recent lottery results">
      <Slider
        ref={slider}
        slidesToShow={1}
        slidesToScroll={1}
        infinite
        dots={false}
        arrows={false}
        adaptiveHeight
        speed={reduceMotion ? 0 : 500}
        autoplay={!reduceMotion}
        autoplaySpeed={3500}
        pauseOnHover
        pauseOnFocus
        accessibility
        afterChange={setPosition}
      >
        {rounds.map((round) => (
          <div key={round.id} className={styles.slide}><LatestRoundCard round={round} /></div>
        ))}
      </Slider>
      <div className={carouselStyles.pagination} role="group" aria-label="Choose lottery result">
        {rounds.map((round, index) => (
          <button
            key={round.id}
            type="button"
            className={`${carouselStyles.dot} ${position === index ? carouselStyles.activeDot : ""}`}
            aria-label={`Show result ${index + 1} of ${rounds.length}`}
            aria-current={position === index ? "true" : undefined}
            onClick={() => slider.current?.slickGoTo(index)}
          />
        ))}
      </div>
    </section>
  );
}
