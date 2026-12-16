"use client";

import { getLotteryWinnersById, getRoundById, ticketPurchase } from "@/app/api/lottery";
import { useAuth } from "@/hooks/useAuth";
import { getTradeEcho } from "@/utils/tradeEcho";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { toast } from "react-toastify";
import LotteryBrandLogo from "./LotteryBrandLogo";
import { lotteryCardAccent, lotteryCardBackground } from "./lotteryCardBackground";
import { lotteryThemeColor } from "./lotteryThemeOpacity";
import styles from "./LotteryDetailsView.module.css";

type Prize = { id: number; position: number; computed_amount: number };
type RoundData = {
  details: {
    img?: string;
    lottery_round_id: number;
    lottery_name: string;
    round_name: string;
    round: number;
    end_time: string;
    theme_color?: string | null;
    theme_opacity?: number | null;
    theme_colors?: { primary?: string } | null;
  };
  ticket_price: number;
  user_ticket: number;
  winning_possibility: string;
  my_tickets?: string[];
  prizes: Prize[];
};
type WinnerPrize = {
  position: number;
  winner_amount: number;
  winner_total_tickets: number;
  winner_user_id?: number;
  winner_user?: { uu_id?: string };
  winner_ticket?: { ticket_code?: string };
};
type WinnerRound = {
  id: number;
  name: string;
  end_time?: string;
  lottery_round_prizes?: WinnerPrize[];
};

function ordinal(position: number): string {
  if (position % 100 >= 11 && position % 100 <= 13) return `${position}th`;
  return `${position}${position % 10 === 1 ? "st" : position % 10 === 2 ? "nd" : position % 10 === 3 ? "rd" : "th"}`;
}

function money(value: number): string {
  return `$${Number(value || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

function DrawCountdown({ endTime }: { endTime?: string }) {
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    const update = () => setRemaining(Math.max(0, new Date(endTime || "").getTime() - Date.now()) || 0);
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [endTime]);

  const units = [
    [Math.floor(remaining / 86400000), "Days"],
    [Math.floor(remaining / 3600000) % 24, "Hours"],
    [Math.floor(remaining / 60000) % 60, "Minutes"],
    [Math.floor(remaining / 1000) % 60, "Seconds"],
  ] as const;
  return <div className={styles.countdown}>{units.map(([value, label]) => <div key={label}><strong>{String(value).padStart(2, "0")}</strong><span>{label}</span></div>)}</div>;
}

export default function LotteryDetailsView({ slug }: { slug: string }) {
  const [round, setRound] = useState<RoundData | null>(null);
  const [winnerRounds, setWinnerRounds] = useState<WinnerRound[]>([]);
  const [winnerIndex, setWinnerIndex] = useState(0);
  const [ticketCount, setTicketCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [showTickets, setShowTickets] = useState(false);
  const { isLoggedIn } = useAuth();
  const router = useRouter();

  const refresh = useCallback(async () => {
    const [roundResult, winnersResult] = await Promise.allSettled([
      getRoundById(slug),
      getLotteryWinnersById(slug),
    ]);
    if (roundResult.status === "fulfilled") setRound(roundResult.value?.data ?? null);
    const rounds = winnersResult.status === "fulfilled" && Array.isArray(winnersResult.value?.data)
      ? winnersResult.value.data as WinnerRound[] : [];
    setWinnerRounds(rounds);
    setWinnerIndex(Math.max(0, rounds.length - 1));
    setLoading(false);
  }, [slug]);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const roundId = round?.details.lottery_round_id;
    const echo = getTradeEcho();
    if (!roundId || !echo) return;
    const channelName = `lottery-round-result.${roundId}`;
    const channel = echo.channel(channelName);
    channel.listen(".lottery-round-result.update", refresh);
    return () => { channel.stopListening(".lottery-round-result.update"); echo.leave(channelName); };
  }, [round?.details.lottery_round_id, refresh]);

  const details = round?.details;
  const savedColor = details?.theme_color ?? details?.theme_colors?.primary;
  const color = savedColor && /^#[0-9a-f]{6}$/i.test(savedColor) ? savedColor : "#a855f7";
  const themeStyle = {
    "--lottery-primary": lotteryThemeColor(color, details?.theme_opacity),
    "--lottery-accent": lotteryCardAccent(color, details?.lottery_name),
    "--lottery-art": `url('${lotteryCardBackground(color, details?.lottery_name)}')`,
  } as CSSProperties;
  const prizes = useMemo(() => [...(round?.prizes ?? [])].sort((a, b) => a.position - b.position), [round?.prizes]);
  const currentWinners = winnerRounds[winnerIndex];
  const ticketPrice = Number(round?.ticket_price ?? 0);
  const total = ticketPrice * ticketCount;
  const purchaseClosed = !!details?.end_time && new Date(details.end_time).getTime() - 60000 < Date.now();

  const buyTickets = async () => {
    if (!isLoggedIn) { router.push(`/sign-in?redirect=/lottery-details/${slug}`); return; }
    if (!details?.lottery_round_id || purchaseClosed) { toast.error("Ticket purchasing is closed for this round."); return; }
    if (!Number.isInteger(ticketCount) || ticketCount < 1) { toast.error("Enter at least one ticket."); return; }
    setPurchasing(true);
    try {
      const response = await ticketPurchase(details.lottery_round_id, ticketCount);
      if (response?.error) { toast.error(response.message || "Ticket purchase failed."); return; }
      toast.success("Ticket purchase successful!");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Ticket purchase failed.");
    } finally { setPurchasing(false); }
  };

  if (loading) return <div className={styles.state}>Loading lottery details…</div>;
  if (!round) return <div className={styles.state}>This lottery round is unavailable.</div>;

  return (
    <section className={styles.page} style={themeStyle}>
      <div className={styles.header}>
        <div className={styles.logo}><LotteryBrandLogo src={details?.img} name={details?.lottery_name} /></div>
        <div className={styles.headerCopy}>
          <span className={styles.eyebrow}>Official lottery draw</span>
          <h1>{details?.lottery_name} <span>Round {details?.round}</span></h1>
          <p>{details?.end_time ? `Draw closes ${new Date(details.end_time).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}` : "Draw time unavailable"}</p>
        </div>
        <span className={styles.roundCode}><i className="fa-solid fa-star" aria-hidden="true" /> R-{details?.round}</span>
      </div>

      <div className={styles.mainGrid}>
        <section className={styles.prizesPanel} aria-labelledby="details-prizes-title">
          <div className={styles.panelHeading}><div><span className={styles.eyebrow}>Prize list</span><h2 id="details-prizes-title">Winning prizes</h2></div><span>Top 10 ranks</span></div>
          <div className={styles.prizeGrid}>
            {prizes.slice(0, 10).map((prize) => (
              <div key={prize.id} className={`${styles.prize} ${prize.position === 1 ? styles.firstPrize : ""} ${prize.position <= 3 ? styles.topPrize : ""} ${prize.position >= 7 ? styles.lastPrize : ""}`}>
                <span className={styles.prizeRank}><i className={`fa-solid ${prize.position === 1 ? "fa-crown" : prize.position <= 3 ? "fa-medal" : "fa-gift"}`} aria-hidden="true" /> {ordinal(prize.position)} Prize</span>
                <strong>{money(prize.computed_amount)}</strong>
              </div>
            ))}
          </div>
        </section>

        <aside className={styles.purchasePanel} aria-labelledby="details-purchase-title">
          <span className={styles.eyebrow}>Get your tickets</span>
          <h2 id="details-purchase-title">Enter this draw</h2>
          <p className={styles.countdownLabel}><i className="fa-regular fa-hourglass-half" aria-hidden="true" /> Time left to buy</p>
          <DrawCountdown endTime={details?.end_time} />
          <div className={styles.purchaseDivider} />
          <div className={styles.priceLine}><span>Price per ticket</span><strong>{money(ticketPrice)}</strong></div>
          <label className={styles.quantityLabel} htmlFor="details-ticket-count">Number of tickets</label>
          <div className={styles.stepper}>
            <button type="button" onClick={() => setTicketCount((value) => Math.max(1, value - 1))} aria-label="Remove one ticket">−</button>
            <input id="details-ticket-count" type="number" min="1" max="9999" value={ticketCount} onChange={(event) => setTicketCount(Math.max(1, Math.min(9999, Number(event.target.value) || 1)))} />
            <button type="button" onClick={() => setTicketCount((value) => Math.min(9999, value + 1))} aria-label="Add one ticket">+</button>
          </div>
          <div className={styles.totalLine}><span>Total</span><strong>{money(total)}</strong></div>
          <button className={styles.buyButton} type="button" onClick={buyTickets} disabled={purchasing || purchaseClosed}>
            <i className="fa-solid fa-cart-shopping" aria-hidden="true" /> {purchaseClosed ? "Sales closed" : purchasing ? "Processing…" : isLoggedIn ? "Buy tickets" : "Sign in to buy"} <i className="fa-solid fa-arrow-right" aria-hidden="true" />
          </button>
          <p className={styles.secureNote}><i className="fa-solid fa-shield-halved" aria-hidden="true" /> Secure payment · Instant ticket confirmation</p>
        </aside>
      </div>

      <div className={styles.lowerGrid}>
        <section className={styles.resultsPanel} aria-labelledby="details-results-title">
          <div className={styles.panelHeading}><div><span className={styles.eyebrow}>Previous draw</span><h2 id="details-results-title">Winning numbers</h2></div><span>{currentWinners?.name || "Results pending"}</span></div>
          <div className={styles.tableScroll}>
            <table className={styles.resultsTable}>
              <thead><tr><th>Rank</th><th>User</th><th>Ticket number</th><th>Prize</th><th>Tickets</th></tr></thead>
              <tbody>{currentWinners?.lottery_round_prizes?.length ? [...currentWinners.lottery_round_prizes].sort((a, b) => a.position - b.position).map((winner) => (
                <tr key={winner.position}><td><span className={styles.rankCell}>{ordinal(winner.position)}</span></td><td>{winner.winner_user?.uu_id || winner.winner_user_id || "—"}</td><td>{winner.winner_ticket?.ticket_code || "—"}</td><td>{money(winner.winner_amount)}</td><td>{winner.winner_total_tickets ?? 0}</td></tr>
              )) : <tr><td colSpan={5} className={styles.empty}>Winning numbers will appear after the draw.</td></tr>}</tbody>
            </table>
          </div>
          {winnerRounds.length > 1 && <div className={styles.resultNav}><button type="button" onClick={() => setWinnerIndex((value) => Math.max(0, value - 1))} disabled={winnerIndex === 0}>‹ Older</button><button type="button" onClick={() => setWinnerIndex((value) => Math.min(winnerRounds.length - 1, value + 1))} disabled={winnerIndex === winnerRounds.length - 1}>Newer ›</button></div>}
        </section>

        <section className={styles.ticketsPanel} aria-labelledby="details-tickets-title">
          <span className={styles.eyebrow}>Your activity</span><h2 id="details-tickets-title">Your tickets</h2>
          <div className={styles.stats}><div><span>Tickets bought</span><strong>{round.user_ticket ?? 0}</strong></div><div><span>Amount spent</span><strong>{money((round.user_ticket ?? 0) * ticketPrice)}</strong></div><div><span>Winning chance</span><strong>{round.winning_possibility || "0%"}</strong></div></div>
          <h3>Ticket numbers</h3>
          {round.my_tickets?.length ? <div className={styles.ticketList}>{round.my_tickets.slice(0, 12).map((ticket, index) => <span key={`${ticket}-${index}`}><i className="fa-solid fa-ticket" aria-hidden="true" /> {ticket}</span>)}</div> : <p className={styles.emptyTickets}>Your ticket numbers will appear here after purchase.</p>}
          {round.my_tickets && round.my_tickets.length > 12 && <button className={styles.showMore} type="button" onClick={() => setShowTickets(true)}>Show all {round.my_tickets.length} tickets</button>}
          <Link className={styles.historyLink} href={`/dashboard/ticket-history?tab=${encodeURIComponent(details?.lottery_name || "All")}`}>View ticket history <i className="fa-solid fa-arrow-right" aria-hidden="true" /></Link>
        </section>
      </div>

      {showTickets && <div className={styles.modalBackdrop} role="presentation" onClick={() => setShowTickets(false)}><div className={styles.modal} role="dialog" aria-modal="true" aria-label="All ticket numbers" onClick={(event) => event.stopPropagation()}><div className={styles.modalHeader}><h2>All ticket numbers</h2><button type="button" onClick={() => setShowTickets(false)} aria-label="Close">×</button></div><div className={styles.ticketList}>{round.my_tickets?.map((ticket, index) => <span key={`${ticket}-${index}`}><i className="fa-solid fa-ticket" aria-hidden="true" /> {ticket}</span>)}</div></div></div>}
    </section>
  );
}
