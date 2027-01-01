"use client";

import { useCountdown } from "@/components/dashboard/Tickets/TicketHistoryPage";
import { useHomeAutoplay } from "@/hooks/useHomeAutoplay";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { winnerCardThemeStyle, type WinnerTheme } from "./winnerCardTheme";
import { lotteryCardAccent, lotteryCardBackground } from "./lotteryCardBackground";
import styles from "./BettingWinners.module.css";
import footerStyles from "./WinnerCardFooter.module.css";
import WinnerCardArtwork from "./WinnerCardArtwork";
import WinnerShield, { Laurels } from "./WinnerShield";
import boardStyles from "./LotteryBoard.module.css";

type WinnerRow = {
  rank: string;
  userId: string;
  winningNo: string;
  amount: string;
  tickets: string;
};

type WinnerCard = {
  serial: string;
  code: string;
  thumb: string;
  title: string;
  drawAt: string;
  rows: WinnerRow[];
  nextDrawTime: string | undefined; // raw ISO string for countdown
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
  end_time?: string;
  next_draw_time?: string;
  feature_img?: string;
  lottery_round_prizes?: LotteryRoundPrize[];
};

type LotteryApi = WinnerTheme & {
  id: number;
  name?: string;
  feature_img_url?: string | null;
  lottery_rounds?: LotteryRound[];
};

// ─── helpers ────────────────────────────────────────────────────────────────

function ordinal(n: number) {
  if (n % 100 >= 11 && n % 100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1: return `${n}st`;
    case 2: return `${n}nd`;
    case 3: return `${n}rd`;
    default: return `${n}th`;
  }
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function getDrawLabel(endTime?: string) {
  if (!endTime) return "Draw time unavailable";
  return `Draw at ${new Date(endTime).toLocaleString("en-US", {
    month: "long", day: "numeric", year: "numeric",
  })}`;
}

function isValidImageUrl(url?: string | null) {
  return !!url && /^https?:\/\//.test(url) && !url.endsWith("/storage");
}

function mapRoundToCard(round: LotteryRound): WinnerCard {
  const prizes = [...(round.lottery_round_prizes || [])].sort(
    (a, b) => a.position - b.position
  );

  return {
    serial: `#${round.count ?? "-"}`,
    code: `R-${round.id}`,
    thumb: isValidImageUrl(round.feature_img) ? (round.feature_img as string) : "/images/new/lucky-day.png",
    title: round.name || "Lottery Round",
    drawAt: getDrawLabel(round.end_time),
    nextDrawTime: round.next_draw_time,
    rows: prizes.map((p) => ({
      rank: ordinal(p.position),
      userId: p.winner_user?.uu_id || p.winner_user_id ? `#${p.winner_user?.uu_id || p.winner_user_id}` : "—",
      winningNo: p.winner_ticket?.ticket_code || "-",
      amount: p.winner_ticket?.ticket_code || Number(p.winner_amount) > 0 ? formatMoney(p.winner_amount) : "—",
      tickets: p.winner_total_tickets ? String(p.winner_total_tickets) : "—",
    })),
  };
}

// ─── Countdown display ───────────────────────────────────────────────────────

function toTimeLeftFromIso(isoTime?: string): Parameters<typeof useCountdown>[0] {
  const zero = { d: "00D", h: "00H", m: "00M", s: "00S" };

  if (!isoTime) return zero;

  const target = new Date(isoTime).getTime();
  if (Number.isNaN(target)) return zero;

  let diff = Math.max(0, target - Date.now());

  const dayMs = 24 * 60 * 60 * 1000;
  const hourMs = 60 * 60 * 1000;
  const minuteMs = 60 * 1000;

  const days = Math.floor(diff / dayMs);
  diff %= dayMs;

  const hours = Math.floor(diff / hourMs);
  diff %= hourMs;

  const minutes = Math.floor(diff / minuteMs);
  diff %= minuteMs;

  const seconds = Math.floor(diff / 1000);

  return {
    d: String(days).padStart(2, "0") + "D",
    h: String(hours).padStart(2, "0") + "H",
    m: String(minutes).padStart(2, "0") + "M",
    s: String(seconds).padStart(2, "0") + "S",
  };
}

function NextDrawCountdown({ isoTime }: { isoTime?: string }) {
  const { d, h, m, s } = useCountdown(toTimeLeftFromIso(isoTime));
  return (
    <div>
      <p><i className="ti ti-clock" aria-hidden="true" /> Time Left to Buy</p>
      <div className="d-flex align-items-center justify-content-center gap-1">
        <span>{d}</span><span>{h}</span><span>{m}</span><span>{s}</span>
      </div>
    </div>
  );
}

// ─── Single winner card ──────────────────────────────────────────────────────

function WinnerCardItem({ idx, rounds, lotteryImage, lottery, animatedRim, compactHeader = false }: { idx: number; rounds: LotteryRound[]; lotteryImage?: string | null; lottery: LotteryApi; animatedRim: boolean; compactHeader?: boolean }) {
  // Start at the latest round (last index)
  const [index, setIndex] = useState(rounds.length - 1);
  const card = mapRoundToCard(rounds[index]);  

  const goOlder = () => setIndex((i) => Math.max(0, i - 1));
  const goNewer = () => setIndex((i) => Math.min(rounds.length - 1, i + 1));

  const isOldest = index === 0;
  const isNewest = index === rounds.length - 1;   
  const savedColor = rounds[index]?.theme_color ?? rounds[index]?.theme_colors?.primary ?? lottery.theme_color ?? lottery.theme_colors?.primary;
  const color = savedColor && /^#[0-9a-f]{6}$/i.test(savedColor) ? savedColor : "#a855f7";
  const cardStyle = {
    ...winnerCardThemeStyle(lottery, rounds[index]),
    "--result-detail-color": savedColor && /^#[0-9a-f]{6}$/i.test(savedColor)
      ? savedColor
      : lotteryCardAccent(color, lottery.name),
    "--winner-accent": "var(--lottery-primary)",
    "--winner-art": `url('${lotteryCardBackground(color, lottery.name)}')`,
    "--animated-rim-color": "var(--winner-accent)",
  } as CSSProperties;

  return (
    <div className={`lotteries-card-items style-lottery ${styles.winnerCard} ${compactHeader ? styles.compactHeaderCard : ""} ${animatedRim ? boardStyles.animatedRimCard : ""}`} data-brand={(lottery.name || card.title).trim().slice(0, 3).toUpperCase()} style={cardStyle}>
      {animatedRim && <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints} ${styles.lotteryRim}`} aria-hidden="true" />}
      <span className="serial">{compactHeader ? `#${idx + 1}` : <WinnerShield rank={idx + 1} />}</span>
      <span className="price" style={compactHeader ? { color: "#ffd84f", fontSize: "11px", lineHeight: 1, display: "inline-flex", alignItems: "center", justifyContent: "center" } : undefined}>
        {compactHeader ? `R-${rounds[index]?.count ?? "-"}` : card.serial}
      </span>

      <div className="thumb">
        <Image width={100} height={100} src={lotteryImage || card.thumb} alt="Lottery" />
      </div>

      <div className="content">
        <h5 style={compactHeader ? { fontSize: "20px", lineHeight: 1.12 } : undefined}>
          {compactHeader ? card.title : card.title.replace(/\s*[-–]\s*Round\s+\d+\s*$/i, "")}
        </h5>
        {!compactHeader && <div className={styles.roundLabel}><Laurels /> <span>Round {rounds[index]?.count ?? "-"}</span> <Laurels right /></div>}
        <p className="text-white" style={compactHeader ? { fontSize: "11px", lineHeight: 1.2 } : undefined}>
          <i className="ti ti-calendar-event" aria-hidden="true" /> {card.drawAt}
        </p>
      </div>

      <WinnerCardArtwork firstPlace={idx === 0} />

      <h6><i className="ti ti-sparkles" aria-hidden="true" /> Today&apos;s Top 10 <strong>Winning Number</strong> <i className="ti ti-sparkles" aria-hidden="true" /></h6>

      <div className={styles.resultsTable}>
        <table aria-label="Winning numbers">
          <thead>
            <tr>
              <th scope="col" aria-label="Rank">#</th>
              <th scope="col">User ID</th>
              <th scope="col">Winning No</th>
              <th scope="col">Amount</th>
              <th scope="col">Tickets</th>
            </tr>
          </thead>
          <tbody>
            {card.rows.map((row) => {
              const rank = parseInt(row.rank, 10);
              return (
                <tr key={row.rank}>
                  <td><span className={styles.rank} data-rank={rank}>{rank}</span></td>
                  <td><span className={styles.resultCell}>
                    <Image width={16} height={16} src="/images/new/user.png" alt="" />
                    {row.userId.replace(/^(.{2}).*(.{2})$/, "$1$2")}
                  </span></td>
                  <td>{row.winningNo}</td>
                  <td><span className={styles.resultAmount}>
                    <svg width="18" height="15" viewBox="0 0 24 18" aria-hidden="true" focusable="false">
                      <path d="M2 7 14 2l8 4v6l-12 5-8-4Z" fill="#39a73a" />
                      <path d="M2 7 14 2l8 4-12 5Z" fill="#8aef64" />
                      <path d="m2 9 8 4 12-5M2 11l8 4 12-5" fill="none" stroke="#b5fd95" strokeWidth=".7" />
                      <path d="m7 5 8 4v6l3-1.3V8l-8-4Z" fill="#ddffc0" />
                    </svg>
                    {row.amount}
                  </span></td>
                  <td><span className={styles.ticketCount}>{row.tickets}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Countdown */}
      <div className={`time-left-items ${footerStyles.timer}`}>
        <NextDrawCountdown isoTime={card.nextDrawTime} />
      </div>

      {/* Older / Newer navigation */}
      <div className={`lotterie-btn style-3 ${footerStyles.nav}`}>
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

// ─── Main export ─────────────────────────────────────────────────────────────

export default function BettingWinners({
  winners,
  compact = false,
  autoplayDelay = 3000,
  mobileSideControls = false,
}: {
  winners: LotteryApi | LotteryApi[] | null | undefined;
  compact?: boolean;
  autoplayDelay?: number;
  mobileSideControls?: boolean;
}) {
  const lotteries = Array.isArray(winners) ? winners : winners ? [winners] : [];   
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
  useEffect(() => setMobileCard(0), [winners]);
  const mobileSlider = compact && isMobile;
  const activeMobileCard = Math.min(mobileCard, Math.max(0, lotteries.length - 1));
  const visibleLotteries = mobileSlider
    ? lotteries.slice(activeMobileCard, activeMobileCard + 1)
    : lotteries;
  useHomeAutoplay(carouselRef, () => setMobileCard((index) => (index + 1) % lotteries.length), mobileSlider && lotteries.length > 1, autoplayDelay);

  return (
    <>
    <div className={mobileSlider && mobileSideControls ? styles.mobileSliderFrame : undefined}>
    <div
      ref={carouselRef}
      className={`${compact ? `${styles.winnerGrid} ${styles.compactGrid}` : styles.winnerGrid} ${mobileSlider ? styles.compactMobileSlider : ""}`}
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
            key={idx}
            className={`${styles.winnerColumn} ${mobileSlider ? styles.mobileWinnerSlide : ""}`}
            data-aos="fade-up"
            data-aos-duration="600"
          >
            <WinnerCardItem idx={idx} rounds={rounds} lotteryImage={lottery.feature_img_url} lottery={lottery} animatedRim={compact} compactHeader={compact} />
          </div>
        );
      })}
    </div>
    {mobileSlider && lotteries.length > 1 && (
      <nav className={`${styles.mobileWinnerControls} ${mobileSideControls ? styles.sideMobileWinnerControls : ""}`} aria-label="Recent champion cards">
        <button type="button" aria-label="Previous champion" onClick={() => setMobileCard((index) => (index + lotteries.length - 1) % lotteries.length)}>
          <i className="ti ti-chevron-left" aria-hidden="true" />
        </button>
        <div>
          {lotteries.map((lottery, index) => (
            <button
              key={lottery.id}
              type="button"
              aria-label={`Show champion card ${index + 1}: ${lottery.name || "Lottery"}`}
              aria-current={activeMobileCard === index ? "true" : undefined}
              onClick={() => setMobileCard(index)}
            />
          ))}
        </div>
        <span aria-live="polite">{activeMobileCard + 1} / {lotteries.length}</span>
        <button type="button" aria-label="Next champion" onClick={() => setMobileCard((index) => (index + 1) % lotteries.length)}>
          <i className="ti ti-chevron-right" aria-hidden="true" />
        </button>
      </nav>
    )}
    </div>
    </>
  );
}
