'use client';

import { getLotteryWinners } from "@/app/api/lottery";
import { useHomeAutoplay } from "@/hooks/useHomeAutoplay";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import CountdownTimerNew from "../CountdownTimerNew";
import { winnerCardThemeStyle, type WinnerTheme } from "./winnerCardTheme";
import { lotteryCardAccent, lotteryCardBackground } from "./lotteryCardBackground";
import styles from "./LotteryWinnerCards.module.css";
import footerStyles from "./WinnerCardFooter.module.css";
import LotteryCardsLoading from "./LotteryCardsLoading";
import WinnerCardArtwork from "./WinnerCardArtwork";
import WinnerShield, { Laurels } from "./WinnerShield";
import boardStyles from "./LotteryBoard.module.css";

// ─── Types ────────────────────────────────────────────────────────────────────

type RankItem = {
  rank: string;
  number: string;
  position: number;
};

type LotteryCardStyle2 = {
  serial: string;
  price: string;
  thumb: string;
  title: string;
  drawAt: string;
  leftRanks: RankItem[];
  rightRanks: RankItem[];
  nextDrawTime?: string;
  start_time?: string;
  end_time?: string;
  lotteryName: string;
};

type LotteryRoundPrize = {
  position: number;
  winner_amount: number;
  winner_user_id: number;
  winner_total_tickets: number;
  winner_ticket?: { ticket_code?: string };
  winner_user?: { uu_id: string };
};

type LotteryRound = WinnerTheme & {
  id: number;
  count?: number;
  name?: string;
  start_time?: string;
  end_time?: string;
  next_round_time?: string;
  next_draw_time?: string;
  feature_img?: string;
  lottery_round_prizes?: LotteryRoundPrize[];
  lottery?: {
    name?: string;
    feature_img_url?: string | null;
  };
};

type LotteryApi = WinnerTheme & {
  id: number;
  name?: string;
  feature_img_url?: string | null;
  lottery_rounds?: LotteryRound[];
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function ordinal(n: number) {
  if (n % 100 >= 11 && n % 100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:  return `${n}st`;
    case 2:  return `${n}nd`;
    case 3:  return `${n}rd`;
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

function isValidImageUrl(url?: string | null) {
  return !!url && /^https?:\/\//.test(url) && !url.endsWith("/storage");
}

function mapRoundToCard(round: LotteryRound): LotteryCardStyle2 {
  const prizes = [...(round.lottery_round_prizes || [])].sort(
    (a, b) => a.position - b.position
  );

  const allRanks: RankItem[] = prizes.map((p) => ({
    rank: ordinal(p.position),
    number: p.winner_ticket?.ticket_code || "-",
    position: p.position,
  }));

  const imgUrl = round.lottery?.feature_img_url;

  return {
    serial: `#${round.count ?? "-"}`,
    price: `R-${round.id}`,
    thumb: isValidImageUrl(imgUrl) ? (imgUrl as string) : "/images/new/lucky-day.png",
    title: round.name || "Lottery Round",
    drawAt: getDrawLabel(round.end_time),
    leftRanks: allRanks.slice(0, 5),   // positions 1–5
    rightRanks: allRanks.slice(5, 10), // positions 6–10
    nextDrawTime: round.next_draw_time ?? round.next_round_time,
    start_time: round.start_time,
    end_time: round.end_time,
    lotteryName: round.lottery?.name ?? "",
  };
}

// ─── RankBox ──────────────────────────────────────────────────────────────────

function RankBox({ items }: { items: RankItem[] }) {
  return (
    <div className={styles.rankGroup}>
      <div className={styles.rankHeading} aria-hidden="true">
        <span>Rank</span>
        <span>Winning No</span>
      </div>
      <ul className={styles.rankList}>
        {items.map(({ position, rank, number }) => (
          <li key={position} className={styles.rankRow}>
            <span className={styles.rankPlace}>
              {position <= 3 ? (
                <span className={styles.medal} data-place={position} aria-hidden="true">{position}</span>
              ) : (
                <svg viewBox="0 0 24 20" aria-hidden="true">
                  <path fill="currentColor" d="M2 6l5 4 5-7 5 7 5-4-3 10H5zm3 11h14v2H5z" />
                  <path d="m12 8 2 3-2 3-2-3z" fill="#10262e" />
                  <circle cx="2" cy="5" r="1.5" fill="currentColor" /><circle cx="12" cy="2" r="1.5" fill="currentColor" /><circle cx="22" cy="5" r="1.5" fill="currentColor" />
                </svg>
              )}
              {rank}
            </span>
            <span className={styles.winningCode}>
              <svg viewBox="0 0 26 20" aria-hidden="true">
                <path d="M4 4h18v3a3 3 0 0 0 0 6v3H4v-3a3 3 0 0 0 0-6z" fill="#36e969" stroke="#9aff9b" strokeWidth="1.5" />
                <path d="M8 8h7m-7 4h7m3-5v6" stroke="#dbffce" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
              <span>{number}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─── Single winner card ───────────────────────────────────────────────────────

function WinnerCardStyle2({
  idx,
  rounds,
  lotteryImage,
  lottery,
  animatedRim,
  referenceHeader = false,
}: {
  idx: number;
  rounds: LotteryRound[];
  lotteryImage?: string | null;
  lottery: LotteryApi;
  animatedRim: boolean;
  referenceHeader?: boolean;
}) {
  // Start at the latest round (last index) — same as BettingWinners
  const [index, setIndex] = useState(rounds.length - 1);
  const card = mapRoundToCard(rounds[index]);
  const referenceTitle = /[-–]\s*Round\s+\d+\s*$/i.test(card.title)
    ? card.title
    : `${card.lotteryName || card.title} – Round ${rounds[index]?.count ?? "-"}`;

  const goOlder = () => setIndex((i) => Math.max(0, i - 1));
  const goNewer = () => setIndex((i) => Math.min(rounds.length - 1, i + 1));

  const isOldest = index === 0;
  const isNewest = index === rounds.length - 1;

  // Resolve the thumbnail: prefer lottery-level image, then round-level
  const resolvedThumb =
    isValidImageUrl(lotteryImage) ? (lotteryImage as string) : card.thumb;
  const savedColor = rounds[index]?.theme_color ?? rounds[index]?.theme_colors?.primary ?? lottery.theme_color ?? lottery.theme_colors?.primary;
  const themeColor = savedColor && /^#[0-9a-f]{6}$/i.test(savedColor) ? savedColor : "#a855f7";
  const cardStyle = {
    ...winnerCardThemeStyle(lottery, rounds[index]),
    "--result-detail-color": savedColor && /^#[0-9a-f]{6}$/i.test(savedColor)
      ? savedColor
      : lotteryCardAccent(themeColor, card.lotteryName),
    "--result-accent": "var(--lottery-primary)",
    "--result-art": `url('${lotteryCardBackground(themeColor, card.lotteryName)}')`,
    "--animated-rim-color": "var(--result-accent)",
  } as CSSProperties;

  return (
    <div className={`lotteries-card-items style-2 ${styles.resultCard} ${referenceHeader ? styles.referenceHeaderCard : ""} ${animatedRim ? boardStyles.animatedRimCard : ""}`} data-brand={(card.lotteryName || card.title).trim().slice(0, 3).toUpperCase()} style={cardStyle}>
      {animatedRim && <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints} ${styles.lotteryRim}`} aria-hidden="true" />}
      <span className="serial">{referenceHeader ? `#${idx + 1}` : <WinnerShield rank={idx + 1} />}</span>
      <span className="price">{referenceHeader ? `R-${rounds[index]?.count ?? "-"}` : card.serial}</span>

      <div className={styles.logoSlot}>
        <Image
          src={resolvedThumb}
          alt="Lottery"
          width={200}
          height={200}
        />
      </div>

      <div className="content">
        <h5>{referenceHeader ? referenceTitle : card.title.replace(/\s*[-–]\s*Round\s+\d+\s*$/i, "")}</h5>
        {!referenceHeader && <div className={styles.roundLabel}><Laurels /> <span>Round {rounds[index]?.count ?? "-"}</span> <Laurels right /></div>}
        <p className="text-white"><i className="ti ti-calendar-event" aria-hidden="true" /> {card.drawAt}</p>
      </div>

      <WinnerCardArtwork firstPlace={idx === 0} />

      <h6><i className="ti ti-sparkles" aria-hidden="true" /> Today&apos;s Top 10 <strong>Winning Number</strong> <i className="ti ti-sparkles" aria-hidden="true" /></h6>

      <div className={styles.rankGrid}>
        <RankBox items={card.leftRanks} />
        <RankBox items={card.rightRanks} />
      </div>

      {/* Countdown */}
      <div className={`time-left-items ${footerStyles.timer} ${styles.pickTimer}`}>
        <p><i className="ti ti-clock" aria-hidden="true" /> Time Left to Buy</p>
        <div className="d-flex align-items-center justify-content-center gap-1">
          <CountdownTimerNew targetDate={card.nextDrawTime} />
        </div>
      </div>

      {/* Older / Newer navigation — identical to BettingWinners */}
      <div className={`lotterie-btn style-2 ${footerStyles.nav}`}>
        <button
          className={`btns ${isOldest ? "opacity-50" : ""}`}
          onClick={goOlder}
          disabled={isOldest}
        >
          <i className="ti ti-chevron-left"></i> Older
        </button>
        <button
          className={`btns ${isNewest ? "opacity-50" : ""}`}
          onClick={goNewer}
          disabled={isNewest}
        >
          Newer <i className="ti ti-chevron-right"></i>
        </button>
      </div>
    </div>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────

export default function LotteryWinnerCards({ compact = false, referenceHeader = false, autoplayDelay = 3000, mobileSideControls = false }: { compact?: boolean; referenceHeader?: boolean; autoplayDelay?: number; mobileSideControls?: boolean }) {
  const [lotteries, setLotteries] = useState<LotteryApi[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [isMobile, setIsMobile] = useState(false);
  const [mobileCard, setMobileCard] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 650px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    let active = true;
    getLotteryWinners()
      .then((response) => {
        if (!active) return;
        const data = response?.data;
        const entries: LotteryApi[] = Array.isArray(data) ? data : data ? [data] : [];
        setLotteries(entries.filter((entry) => entry?.lottery_rounds?.length));
        setStatus("ready");
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => setMobileCard(0), [lotteries]);

  const mobileSlider = compact && isMobile;
  const activeMobileCard = Math.min(mobileCard, Math.max(0, lotteries.length - 1));
  const visibleLotteries = mobileSlider
    ? lotteries.slice(activeMobileCard, activeMobileCard + 1)
    : lotteries;
  useHomeAutoplay(carouselRef, () => setMobileCard((index) => (index + 1) % lotteries.length), mobileSlider && lotteries.length > 1, autoplayDelay);

  if (status === "loading") {
    return <LotteryCardsLoading label="Loading lottery results…" kind="results" gridClassName={styles.resultsGrid} />;
  }
  if (status === "error") {
    return <p role="alert" className="text-center py-4">Lottery results could not be loaded. Refresh to try again.</p>;
  }
  if (!lotteries.length) {
    return <p role="status" className="text-center py-4">No lottery results are available yet.</p>;
  }

  return (
    <>
    <div className={mobileSlider && mobileSideControls ? styles.mobileSliderFrame : undefined}>
    <div
      ref={carouselRef}
      className={`${compact ? `${styles.resultsGrid} ${styles.compactGrid}` : styles.resultsGrid} ${mobileSlider ? styles.compactMobileSlider : ""}`}
      data-dashboard-card-track="results"
      onTouchStart={mobileSlider ? (event) => { touchStartX.current = event.touches[0]?.clientX ?? null; } : undefined}
      onTouchEnd={mobileSlider ? (event) => {
        if (touchStartX.current === null) return;
        const delta = event.changedTouches[0].clientX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(delta) < 40 || lotteries.length < 2) return;
        setMobileCard((index) => (index + (delta < 0 ? 1 : lotteries.length - 1)) % lotteries.length);
      } : undefined}
    >
      {visibleLotteries.map((lottery) => {
        const idx = lotteries.findIndex((item) => item.id === lottery.id);
        const rounds = lottery.lottery_rounds ?? [];
        if (rounds.length === 0) return null;

        return (
          <div
            key={lottery.id}
            className={`${styles.resultColumn} ${mobileSlider ? styles.mobileResultSlide : ""}`}
            data-aos="fade-up"
            data-aos-duration="600"
          >
            <WinnerCardStyle2
              idx={idx}
              rounds={rounds}
              lotteryImage={lottery.feature_img_url}
              lottery={lottery}
              animatedRim={compact}
              referenceHeader={referenceHeader}
            />
          </div>
        );
      })}
    </div>
    {mobileSlider && lotteries.length > 1 && (
      <nav className={`${styles.mobileResultControls} ${mobileSideControls ? styles.sideMobileResultControls : ""}`} aria-label="Winning number cards">
        <button type="button" aria-label="Previous winning numbers" onClick={() => setMobileCard((index) => (index + lotteries.length - 1) % lotteries.length)}>
          <i className="ti ti-chevron-left" aria-hidden="true" />
        </button>
        <div>
          {lotteries.map((lottery, index) => (
            <button
              key={lottery.id}
              type="button"
              aria-label={`Show winning numbers ${index + 1}: ${lottery.name || "Lottery"}`}
              aria-current={activeMobileCard === index ? "true" : undefined}
              onClick={() => setMobileCard(index)}
            />
          ))}
        </div>
        <span aria-live="polite">{activeMobileCard + 1} / {lotteries.length}</span>
        <button type="button" aria-label="Next winning numbers" onClick={() => setMobileCard((index) => (index + 1) % lotteries.length)}>
          <i className="ti ti-chevron-right" aria-hidden="true" />
        </button>
      </nav>
    )}
    </div>
    </>
  );
}
