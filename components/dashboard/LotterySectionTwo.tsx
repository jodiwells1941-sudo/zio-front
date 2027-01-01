"use client";
import { lotteryThemeColor } from "../containers/lottery/lotteryThemeOpacity";
import { lotteryCardAccent, lotteryCardBackground } from "../containers/lottery/lotteryCardBackground";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useCountUp } from "@/hooks/useCountUp";
import { getAllActiveRoundsWithTickets, ticketPurchase } from "@/app/api/lottery";
import CountdownTimerNew from "../containers/CountdownTimerNew";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import moment from "moment";
import { getTradeEcho } from "@/utils/tradeEcho";
import boardStyles from "../containers/lottery/LotteryBoard.module.css";
import LotteryBrandLogo from "../containers/lottery/LotteryBrandLogo";
import TicketStackIcon from "../containers/lottery/TicketStackIcon";
import TicketPriceIcon from "../containers/lottery/TicketPriceIcon";

type Prize = {
  id: number;
  position: number;
  prize: number;
  winner_amount: number;
  computed_amount: number;
};

type TicketHistoryItem = {
  ticket_code: string;
  created_at: string;
};

export type Round = {
  id: number;
  round: number;
  slug: string;
  name: string;
  start_time: string;
  end_time: string;
  status: number;
  lottery_name: string;
  price: number;
  img: string;
  prizes: Prize[];
  auth_tickets: TicketHistoryItem[];
  auth_ticket_count: number;
  total_tickets_sold: number;
  winning_chance: number | null;
  theme_color?: string | null;
  theme_opacity?: number | null;
  theme_colors?: { primary?: string } | null;
};

type LotteryCardProps = {
  round: Round;
  compact?: boolean;
  detailsView?: boolean;
  hideHistory?: boolean;
  smallLogo?: boolean;
  roundShow?: number;
  serial?: string;
  drawAtText?: string;
  onPurchaseSuccess?: () => Promise<void> | void;
  animatedRim?: boolean;
};

// ── prize amount hook per position ──────────────────────────────────────────
// const PrizeAmount = ({ amount }: { amount?: number }) => {
//   const val = useCountUp(amount ?? 0);
//   return <>${val}</>;
// };

const PrizeDisplay = ({ prize }: { prize: number }) => {
  const { count } = useCountUp(prize, 2000, 60000); // resets every 10s
  return <>${count}</>;
};

// ── single card ──────────────────────────────────────────────────────────────
export const LotteryCard = ({
  round,
  compact = false,
  detailsView = false,
  hideHistory = false,
  smallLogo = false,
  roundShow = 0,
  serial = "#1",
  drawAtText = "Pricing List",
  onPurchaseSuccess,
  animatedRim = false,
}: LotteryCardProps) => {
  const [ticketCount, setTicketCount] = useState<number | "">(1);
  const [showHistory, setShowHistory] = useState(false);

  const ticketPrice = round?.price ?? 0;
  const prizes      = round?.prizes ?? [];
  const savedTheme = round.theme_color ?? round.theme_colors?.primary;
  const themeColor = savedTheme && /^#[0-9a-f]{6}$/i.test(savedTheme) ? savedTheme : "#a855f7";
  const authTickets = round?.auth_tickets ?? [];  
  

  const totalAmount = useMemo(() => {
    const count = typeof ticketCount === "number" ? ticketCount : 0;
    return Number(ticketPrice) * count;
  }, [ticketPrice, ticketCount]);

  const handlePlus = () => {
    const current = typeof ticketCount === "number" ? ticketCount : 0;
    setTicketCount(current + 1);
  };

  const handleMinus = () => {
    const current = typeof ticketCount === "number" ? ticketCount : 0;
    setTicketCount(current > 1 ? current - 1 : 1);
  };

  const handleTicketInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!/^\d*$/.test(val)) return;
    setTicketCount(val === "" ? "" : Number(val));
  };

  const handleTicketBlur = () => {
    const n = typeof ticketCount === "number" ? ticketCount : 0;
    if (!n || n < 1) setTicketCount(1);
  };

  const handleBuy = async (roundId: number | undefined, e: React.MouseEvent<HTMLButtonElement>) => {

    // check time before allowing purchase 
    if (round?.end_time && new Date(round.end_time).getTime() - 60000 < Date.now()) {
      e.preventDefault();
      toast.error("Ticket purchasing closes 1 minute before the draw. Please wait for the next round.");
      return;
    }
    
    const count = typeof ticketCount === "number" ? ticketCount : 0;
    if (!count || count < 1) {
      e.preventDefault();
      toast.error("Please enter a valid number of tickets.");
      setTicketCount(1);
      return;
    }

    if (!roundId) {
      e.preventDefault();
      toast.error("Lottery round ID is missing. Cannot proceed with purchase.");
      return;
    }

    try {
      const response =  await ticketPurchase(roundId, count);
      
      if (response?.error) {
        toast.error(response.message);
        return;
      }

      await onPurchaseSuccess?.();
      toast.success("Ticket purchase successful!");
    } catch (err) {
      const errorMessage = (() => {
        if (err && typeof err === "object" && "response" in err) {
          const response = (err as { response?: { data?: Record<string, unknown> } }).response?.data;
          if (response && typeof response === "object") {
            if ("message" in response && typeof response.message === "string") return response.message;
            if ("error" in response && typeof response.error === "string") return response.error;
          }
        }
        if (err instanceof Error) return err.message;
        return "Ticket purchase failed";
      })();

      toast.error(errorMessage);
      Swal.fire({
        title: "Purchase Failed",
        text: errorMessage,
        icon: "error",
        confirmButtonText: "OK",
      });
    }

  };  

  const prize1 = prizes[0];
  const group2to3 = prizes.slice(1, 3);   // 2nd–3rd
  const group4to6 = prizes.slice(3, 6);   // 4th–6th
  const group7to10 = prizes.slice(6, 10); // 7th–10th

  const ordinal = (n: number) => {
    if (n === 1) return '1st';
    if (n === 2) return '2nd';
    if (n === 3) return '3rd';
    return `${n}th`;
  };

  return (
    <div className={`${boardStyles.boardCard} ${compact ? boardStyles.compactCard : ""} ${detailsView ? boardStyles.detailsCard : ""} ${smallLogo ? boardStyles.smallLogo : ""} ${animatedRim ? boardStyles.animatedRimCard : ""}`} style={{ "--lottery-primary": lotteryThemeColor(themeColor, round.theme_opacity), "--lottery-card-background": `url('${lotteryCardBackground(themeColor, round.lottery_name || round.name)}')`, "--lottery-prize-accent": lotteryCardAccent(themeColor, round.lottery_name || round.name) } as React.CSSProperties}>
      {animatedRim && <span className={boardStyles.animatedRim} aria-hidden="true" />}
      <div className={boardStyles.boardTop}>
        <span className={boardStyles.roundBadge}>{serial}</span>
        <LotteryBrandLogo src={round.img} name={round.lottery_name || round.name} />
        <span className={boardStyles.roundCode}><i className="fa-solid fa-star" /> R-{round?.round}</span>
      </div>
      <div className={boardStyles.boardHeading}>
        <span className={boardStyles.themeTicket} aria-hidden="true">
          <i className="fa-solid fa-crown" />
          <b>LOTTERY</b>
          <span className={boardStyles.ticketLines} />
          <span className={boardStyles.ticketBarcode} />
        </span>
        <span className={boardStyles.themeBall} aria-hidden="true">
          <i className="fa-solid fa-crown" />
          <span>{round?.round}</span>
        </span>
        <Link href={`/dashboard/lottery-details/${round?.slug}`}>
          {round?.lottery_name || round?.name} – Round {round?.round}
        </Link>
        <div className={boardStyles.pricingPill}><span><TicketPriceIcon /> Pricing List</span></div>
      </div>

      <div className={boardStyles.playPanel}>
      <div className={boardStyles.prizeSection}>
      {/* 1st prize */}
      {prize1 && (
        <div className={`${boardStyles.firstPrize} ${Math.floor(prize1.computed_amount ?? 0).toString().length >= 5 ? boardStyles.longPrize : ""}`}>
          <span className={boardStyles.firstPrizeBadge}><i className="fa-solid fa-crown" /> 1st Prize</span>
          <span className={boardStyles.prizeAmount}>
            <PrizeDisplay prize={prize1.computed_amount ?? 0} />
          </span>
        </div>
      )}

      {/* 2nd – 3rd */}
      {group2to3.length > 0 && (
        <div className={`${boardStyles.prizeRow} ${boardStyles.topPrizeRow}`}>
          {group2to3.map((p) => (
            <div key={p.id} className={`${boardStyles.prizeCapsule} ${p.position === 2 ? boardStyles.silverPrize : boardStyles.bronzePrize}`}>
              <span className={boardStyles.medalIcon} aria-hidden="true"><span className={boardStyles.medalNumber}>{p.position}</span></span>
              <span className={boardStyles.prizeCopy}>
                <span className={boardStyles.prizeTitle}>{ordinal(p.position)} Prize</span>
                <span className={boardStyles.prizeAmount}><PrizeDisplay prize={p.computed_amount ?? 0} /></span>
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 4th – 6th */}
      {!compact && group4to6.length > 0 && (
        <div className={`${boardStyles.prizeRow} ${boardStyles.middlePrizeRow}`}>
          {group4to6.map((p) => (
            <div key={p.id} className={`${boardStyles.prizeCapsule} ${boardStyles.purplePrize}`}>
              <i className={`fa-solid fa-gift ${boardStyles.prizeIcon}`} />
              <span className={boardStyles.prizeCopy}>
                <span className={boardStyles.prizeTitle}>{ordinal(p.position)} Prize</span>
                <span className={boardStyles.prizeAmount}><PrizeDisplay prize={p.computed_amount ?? 0} /></span>
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 7th – 10th */}
      {!compact && group7to10.length > 0 && (
        <div className={`${boardStyles.prizeRow} ${boardStyles.lastPrizeRow}`}>
          {group7to10.map((p) => (
            <div key={p.id} className={`${boardStyles.prizeCapsule} ${boardStyles.bluePrize}`}>
              <i className={`fa-solid fa-gift ${boardStyles.prizeIcon}`} />
              <span className={boardStyles.prizeCopy}>
                <span className={boardStyles.prizeTitle}>{ordinal(p.position)} Prize</span>
                <span className={boardStyles.prizeAmount}><PrizeDisplay prize={p.computed_amount ?? 0} /></span>
              </span>
            </div>
          ))}
        </div>
      )}
      </div>

      {/* countdown using real end_time */}
      <div className={boardStyles.timeLeft}>
        <p><i className="fa-regular fa-hourglass-half" />Time Left to Buy</p>
        <CountdownTimerNew targetDate={round?.end_time} variant="lottery-board" className={boardStyles.countdown} />
      </div>

      {/* buy section */}
      <div className={boardStyles.purchasePanel}>
            <div className={boardStyles.ticketPrice}>
              <span><TicketPriceIcon />Per Ticket Price:</span>
              <span className={boardStyles.ticketPriceValue}>${ticketPrice}</span>
            </div>

            <div className={boardStyles.ticketCounter}>
              <span><TicketStackIcon /> No. of Tickets</span>
              <div className={boardStyles.ticketControls}>
                <button type="button" onClick={handleMinus}>-</button>
                <input
                  type="text"
                  inputMode="numeric"
                  value={ticketCount}
                  onChange={handleTicketInput}
                  onBlur={handleTicketBlur}
                  aria-label="Number of tickets"
                />
                <button type="button" onClick={handlePlus}>+</button>
              </div>
            </div>
          <div className={boardStyles.payArea}>
            
            {round?.end_time && new Date(round.end_time).getTime() - 60000 < Date.now() ? (
              <span>Wait few minutes for the next draw</span>
            ) : (
              <button
                onClick={(e) => handleBuy(round?.id, e)}
                className={boardStyles.payButton}
              >
                <i className="fa-solid fa-cart-shopping" /> Pay Now <span>${totalAmount}</span>
                <i className="fa-solid fa-angle-right"></i>
              </button>
            )}
          </div>
      </div>

      <div className={boardStyles.trustRow}>
            <span><i className="fa-solid fa-bolt" /> Instant Purchase</span>
            <span><i className="fa-solid fa-shield-halved" /> Secure Payment</span>
          </div>
      </div>
      {!hideHistory && <div className={boardStyles.historyAction}>
            <button
              onClick={() => setShowHistory(!showHistory)}
              className={boardStyles.historyButton}
            >
              <i className="fa-solid fa-clock-rotate-left" /> View History <i className="fa-solid fa-angle-right" />
            </button>
      </div>}

      {/* history panel */}
      {!hideHistory && showHistory && (
        <section className={boardStyles.historyPanel}>
          <h6 className="py-3 mt-1">
            Recent <span className="fw-7 text-warning">9</span> Tickets Purchase
          </h6>

          <div className="ticket-purchase-history-box pb-2">
            <div className="d-flex justify-content-between border-bottom py-2 border-dark-light px-2">
              <span className={boardStyles.historyStatLabel}><TicketPriceIcon />Your Tickets</span>
              <span className="value">{round?.auth_ticket_count ?? 0}</span>
            </div>

            <div className="d-flex justify-content-between border-bottom py-2 border-dark-light px-2">
              <span className={boardStyles.historyStatLabel}><i className="fa-solid fa-layer-group" aria-hidden="true" />Total Sold</span>
              <span className="value">{round?.total_tickets_sold ?? 0}</span>
            </div>

            <div className="d-flex justify-content-between border-bottom py-2 border-dark-light px-2">
              <span className={boardStyles.historyStatLabel}><i className="fa-solid fa-bullseye" aria-hidden="true" />Winning Chance</span>
              <span className="value text-warning">
                {round?.winning_chance != null ? `${round.winning_chance}%` : "—"}
              </span>
            </div>

            <div className={boardStyles.historyTicketHeading}>Ticket No</div>
            {authTickets.length > 0 ? (
              <div className={boardStyles.historyTicketGrid}>
                {authTickets.slice(0, 9).map((item, idx) => (
                  <div key={idx} className={boardStyles.historyTicket}>
                    <TicketPriceIcon />
                    <span>{item.ticket_code}</span>
                    <small>{moment(item.created_at).format("DD MMM YY, hh:mm A")}</small>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-secondary py-3">
                No tickets purchased yet.
              </p>
            )}
          </div>

          <div className="lotterie-btn style-3 mt-3 border-top border-secondary pt-3">
            <Link href={`/dashboard/lottery-details/${round?.slug}`}>
              <span className="text-xl-start text-warning border px-3 py-2 rounded-pill border-warning">
                Tickets History
              </span>
            </Link>
          </div>
        </section>
      )}
    </div>
  );
};

// ── section ──────────────────────────────────────────────────────────────────
type LotterySectionProps = {
  roundShow?: number;
};

const LotterySectionTwo = ({ roundShow = 0 }: LotterySectionProps) => {
  const [allRounds, setAllRounds] = useState<Round[]>([]);

  const getRounds = async () => {
    const res = await getAllActiveRoundsWithTickets();
    setAllRounds(res?.data ?? []);
  };

  useEffect(() => {
    getRounds();
  }, []);

  useEffect(() => {
    if (!allRounds.length) return;

    const echo = getTradeEcho();
    if (!echo) return;

    const roundIds = Array.from(new Set(allRounds.map((r) => r.id).filter(Boolean)));
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    const channels = roundIds.map((roundId) => {
      const channelName = `lottery-round-result.${roundId}`;
      const channel = echo.channel(channelName);
      channel.listen(".lottery-round-result.update", () => {
        if (refreshTimer) clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => {
          getRounds();
        }, 250);
      });
      return { channel, channelName };
    });

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      channels.forEach(({ channel, channelName }) => {
        channel.stopListening(".lottery-round-result.update");
        echo.leave(channelName);
      });
    };
  }, [allRounds]);

  return (
    <div className="container px-2 px-md-0">
      <div className="row gutter-24" data-dashboard-card-track>
        {allRounds.map((round, idx) => (
          <div
            suppressHydrationWarning
            key={round.id}              
            className={`col-12 col-md-6 col-xl-4 ${boardStyles.boardColumn}`}
            data-aos="fade-up"
            data-aos-duration="600"
          >
            <LotteryCard
              round={round}
              roundShow={roundShow}
              serial={`#${idx + 1}`}
              onPurchaseSuccess={getRounds}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default LotterySectionTwo;
