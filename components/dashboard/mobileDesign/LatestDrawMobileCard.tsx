"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Slider from "react-slick";
import Link from "next/link";
import carouselStyles from "../TopInvestmentCard.module.css";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import styles from "./dashboard.module.css";
import { getLotteryLatestRounds } from "@/app/api/lottery";
import { lotteryCardAccent } from "@/components/containers/lottery/lotteryCardBackground";
import { winnerCardThemeStyle, type WinnerTheme } from "@/components/containers/lottery/winnerCardTheme";
import LotterySkeleton from "../LotterySkeleton";

// ── Types ────────────────────────────────────────────────────────────────────
type WinningRow = { rank: string; wonNo: string };

type DrawCard = {
  serial: string;
  theme: CSSProperties;
  title: string;
  drawAt: string;
  nextDraw?: string;
  leftLogoSrc: string;
  rowsLeft: WinningRow[];
  rowsRight: WinningRow[];
};

type LotteryRoundPrize = {
  position: number;
  winner_amount: number;
  winner_user_id: number;
  winner_total_tickets: number;
  winner_ticket?: { ticket_code?: string };
};

type LotteryRoundApi = WinnerTheme & {
  id: number;
  count?: number;
  name?: string;
  lottery_name?: string;
  end_time?: string;
  next_draw_time?: string;
  img?: string;
  lottery?: WinnerTheme & { feature_img_url?: string | null; name?: string };
  lottery_round_prizes?: LotteryRoundPrize[];
};

// ── Helpers ──────────────────────────────────────────────────────────────────
function ordinal(n: number) {
  if (n % 100 >= 11 && n % 100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1: return `${n}st`;
    case 2: return `${n}nd`;
    case 3: return `${n}rd`;
    default: return `${n}th`;
  }
}

function getDrawLabel(endTime?: string) {
  if (!endTime) return "Draw time unavailable";
  return `Draw at ${new Date(endTime).toLocaleString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  })}`;
}

function getNextDraw(endTime: string | undefined, now: number) {
  const diff = endTime ? new Date(endTime).getTime() - now : NaN;
  if (!Number.isFinite(diff) || diff <= 0) return null;
  const pad  = (n: number) => String(n).padStart(2, "0");
  return {
    d: `${pad(Math.floor(diff / 86400000))}D`,
    h: `${pad(Math.floor((diff / 3600000) % 24))}H`,
    m: `${pad(Math.floor((diff / 60000) % 60))}M`,
    s: `${pad(Math.floor((diff / 1000) % 60))}S`,
  };
}

function isValidImageUrl(url?: string | null) {
  return !!url && /^https?:\/\//.test(url) && !url.endsWith("/storage");
}

// ── Mapper ───────────────────────────────────────────────────────────────────
function mapRoundToDrawCard(round: LotteryRoundApi): DrawCard {
  const prizes = [...(round.lottery_round_prizes || [])].sort(
    (a, b) => a.position - b.position
  );

  const allRows: WinningRow[] = prizes.map((p) => ({
    rank:  ordinal(p.position),
    wonNo: p.winner_ticket?.ticket_code || "-",
  }));

  const brand = round.lottery?.name || round.lottery_name || round.name || "";
  const fallback = lotteryCardAccent("#a855f7", brand);
  const theme = winnerCardThemeStyle(round.lottery ?? { theme_color: fallback }, {
    ...round,
    theme_color: round.theme_color ?? round.theme_colors?.primary ?? round.lottery?.theme_color ?? round.lottery?.theme_colors?.primary ?? fallback,
  });

  return {
    theme: {
      ...theme,
      "--draw-highlight": round.theme_color ?? round.theme_colors?.primary ?? round.lottery?.theme_color ?? round.lottery?.theme_colors?.primary ?? fallback,
    } as CSSProperties,
    serial:   `#${round.count ?? "-"}`,
    title:    round.name || round.lottery_name || "Lottery Round",
    drawAt:   getDrawLabel(round.end_time),
    nextDraw: round.next_draw_time,
    leftLogoSrc: isValidImageUrl(round.lottery?.feature_img_url)
      ? (round.lottery!.feature_img_url as string)
      : isValidImageUrl(round.img)
      ? (round.img as string)
      : "/images/new/lucky-day.png",
    rowsLeft:  allRows.slice(0, 5),
    rowsRight: allRows.slice(5, 10),
  };
}

// ── Single Card UI ────────────────────────────────────────────────────────────
function DrawCardItem({ card }: { card: DrawCard }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!card.nextDraw) return;
    const end = Date.parse(card.nextDraw);
    if (!Number.isFinite(end) || end <= Date.now()) return;
    const timer = window.setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= end) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [card.nextDraw]);
  const remaining = getNextDraw(card.nextDraw, now);
  const hasWinningNumbers = [...card.rowsLeft, ...card.rowsRight].some(({ wonNo }) => wonNo !== "-");
  return (
    <article className={styles.mobileDrawCard} style={card.theme}>
      <header className={styles.mobileDrawIdentity}>
        <Image src={card.leftLogoSrc} alt="" width={54} height={54} />
        <div>
          <h3>{card.title}</h3>
          <p>{card.drawAt}</p>
        </div>
        <span>{card.serial}</span>
      </header>
      <div className={styles.mobileDrawResults}>
        <h4>Winning numbers</h4>
        {hasWinningNumbers ? (
          <div className={styles.mobileDrawRanks}>
            {[card.rowsLeft, card.rowsRight].filter((rows) => rows.length > 0).map((rows) => (
              <dl key={rows[0].rank}>
                {rows.map((row) => (
                  <div key={row.rank}>
                    <dt>{row.rank}</dt>
                    <dd>{row.wonNo === "-" ? "—" : row.wonNo}</dd>
                  </div>
                ))}
              </dl>
            ))}
          </div>
        ) : (
          <div className={styles.mobileDrawPending}>
            <i className="fa-solid fa-ticket" aria-hidden="true" />
            <p>Results pending</p>
          </div>
        )}
      </div>
      <footer className={styles.mobileDrawFooter}>
        <strong><i className="fa-regular fa-clock" aria-hidden="true" /> Next draw</strong>
        {remaining ? (
          <div className={styles.mobileDrawTimer}>
            {Object.values(remaining).map((value) => <span key={value}>{value}</span>)}
          </div>
        ) : <span>Awaiting schedule</span>}
      </footer>
    </article>
  );
}

// ── Section with Slider ───────────────────────────────────────────────────────
export default function LatestDrawMobileCard() {
  const sliderRef                     = useRef<Slider | null>(null);
  const [rounds, setRounds]           = useState<LotteryRoundApi[]>([]);
  const [loading, setLoading]         = useState(true);
  const [activeIdx, setActiveIdx]     = useState(0);

  const getRounds = async () => {
    try {
      const res = await getLotteryLatestRounds();
      setRounds(res?.data?.data || []);
    } catch {
      setRounds([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getRounds();
  }, []);

  const settings = {
    dots:           false,
    arrows:         false,
    infinite:       false,
    speed:          500,
    slidesToShow:   1,
    slidesToScroll: 1,
    autoplay:       false,
    afterChange:    (idx: number) => setActiveIdx(idx),
  };

  if (loading) return <LotterySkeleton />;

  if (!rounds.length) return null;
  const cards = rounds.map(mapRoundToDrawCard);

  return (
    <section className={styles.section}>

      {/* Header */}
      <div className={styles.header}>
        <div className={styles.heading}>
          Latest <span className={styles.headingAccent}>Draw</span>
        </div>
        <Link className={styles.seeAll} href="/dashboard/lottery-result/">
          See All <i className="fa-solid fa-arrow-right" />
        </Link>
      </div>

      {/* Slider */}
      <Slider ref={sliderRef} {...settings}>
        {cards.map((card, idx) => (
          <div key={rounds[idx].id}>
            <DrawCardItem card={card} />
          </div>
        ))}
      </Slider>

      {cards.length > 1 && (
        <div className={carouselStyles.pagination} role="group" aria-label="Choose a recent draw">
          {rounds.map((round, index) => (
            <button key={round.id} type="button"
              aria-label={`Show draw ${index + 1} of ${rounds.length}`}
              aria-current={index === activeIdx ? "true" : undefined}
              className={`${carouselStyles.dot} ${index === activeIdx ? carouselStyles.activeDot : ""}`}
              onClick={() => sliderRef.current?.slickGoTo(index)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
