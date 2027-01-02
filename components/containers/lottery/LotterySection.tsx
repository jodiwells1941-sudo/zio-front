"use client";
import { lotteryThemeColor } from "./lotteryThemeOpacity";
import { lotteryCardAccent, lotteryCardBackground } from "./lotteryCardBackground";

import {
  getAllActiveRoundsWithTickets,
  ticketPurchase,
} from "@/app/api/lottery";
import { useAuth } from "@/hooks/useAuth";
import { useCountUp } from "@/hooks/useCountUp";
import { useHomeAutoplay } from "@/hooks/useHomeAutoplay";
import { getTradeEcho } from "@/utils/tradeEcho";
import moment from "moment";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal, flushSync } from "react-dom";
import LotteryCardsLoading from "./LotteryCardsLoading";
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import CountdownTimerNew from "../CountdownTimerNew";
import boardStyles from "./LotteryBoard.module.css";
import trendingStyles from "./LotteryTypes.module.css";
import LotteryBrandLogo from "./LotteryBrandLogo";
import TicketStackIcon from "./TicketStackIcon";
import TicketPriceIcon from "./TicketPriceIcon";

type Prize = {
  id: number;
  position: number;
  prize: number;
  winner_amount: number;
  computed_amount: number;
};

type Round = {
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
  auth_tickets: { ticket_code: string; created_at: string }[];
  auth_ticket_count: number;
  total_tickets_sold: number;
  winning_chance: number | null;
  theme_color?: string | null;
  theme_opacity?: number | null;
  theme_colors?: { primary?: string } | null;
};

type LotteryCardProps = {
  round: Round;
  roundShow?: number;
  serial?: string;
  drawAtText?: string;
  onPurchaseSuccess?: () => Promise<void> | void;
  onHistoryChange?: (open: boolean) => void;
  mobileHistoryModal?: boolean;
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
const LotteryCard = ({
  round,
  roundShow = 0,
  serial = "#1",
  drawAtText = "Pricing List",
  onPurchaseSuccess,
  onHistoryChange,
  mobileHistoryModal = false,
  animatedRim = false,
}: LotteryCardProps) => {
  const [ticketCount, setTicketCount] = useState<number | "">(1);
  const [showHistory, setShowHistory] = useState(false);
  const [isPurchasing, setIsPurchasing] = useState(false);

  const ticketPrice = round?.price ?? 0;
  const prizes = round?.prizes ?? [];
  const savedTheme = round.theme_color ?? round.theme_colors?.primary;
  const themeColor = savedTheme && /^#[0-9a-f]{6}$/i.test(savedTheme) ? savedTheme : "#a855f7";
  const authTickets = round?.auth_tickets ?? [];

  useEffect(() => {
    if (!showHistory || !mobileHistoryModal) return;
    const previousOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;
    const previousPosition = document.body.style.position;
    const previousTop = document.body.style.top;
    const previousLeft = document.body.style.left;
    const previousRight = document.body.style.right;
    const previousWidth = document.body.style.width;
    const scrollY = window.scrollY;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowHistory(false);
        onHistoryChange?.(false);
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.documentElement.style.overflow = previousRootOverflow;
      document.body.style.position = previousPosition;
      document.body.style.top = previousTop;
      document.body.style.left = previousLeft;
      document.body.style.right = previousRight;
      document.body.style.width = previousWidth;
      window.scrollTo(0, scrollY);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [showHistory, mobileHistoryModal, onHistoryChange]);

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
    if (!/^\d{0,4}$/.test(val)) return;
    setTicketCount(val === "" ? "" : Number(val));
  };

  const handleTicketBlur = () => {
    const n = typeof ticketCount === "number" ? ticketCount : 0;
    if (!n || n < 1) setTicketCount(1);
  };

  const { isLoggedIn } = useAuth();
  const router = useRouter();

  const handleBuy = async (
    roundId: number | undefined,
    e: React.MouseEvent<HTMLButtonElement>,
  ) => {
    if (!isLoggedIn) {
      router.push("/sign-in?redirect=/lottery-details/" + round?.slug);
      return;
    }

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

      setIsPurchasing(true);
      try {
          const response = await ticketPurchase(roundId, count);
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
        } finally {
          setIsPurchasing(false);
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

  const historyPanel = (
    <section
      className={`${boardStyles.historyPanel} ${mobileHistoryModal ? boardStyles.historyModalPanel : ""}`}
      role={mobileHistoryModal ? "dialog" : undefined}
      aria-modal={mobileHistoryModal ? true : undefined}
      aria-label={mobileHistoryModal ? `Recent tickets for ${round?.lottery_name || round?.name || "lottery"}` : undefined}
      style={{ "--lottery-primary": lotteryThemeColor(themeColor, round.theme_opacity) } as React.CSSProperties}
      onClick={mobileHistoryModal ? (event) => event.stopPropagation() : undefined}
    >
      {mobileHistoryModal && (
        <button
          type="button"
          className={boardStyles.historyModalClose}
          aria-label="Close ticket history"
          onClick={() => {
            setShowHistory(false);
            onHistoryChange?.(false);
          }}
        >×</button>
      )}
      <h6 className="py-3 mt-1">
        Recent <span className="fw-7 text-warning">9</span> Tickets
        Purchase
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
            {round?.winning_chance != null
              ? `${round.winning_chance}%`
              : "—"}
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
        <Link href={`/lottery-details/${round?.slug}`}>
          <span className="text-xl-start text-warning border px-3 py-2 rounded-pill border-warning">
            Tickets History
          </span>
        </Link>
      </div>
    </section>
  );
  

  return (
    <div className={`${boardStyles.boardCard} ${boardStyles.publicCard} ${animatedRim ? boardStyles.animatedRimCard : ""}`} style={{ "--lottery-primary": lotteryThemeColor(themeColor, round.theme_opacity), "--lottery-card-background": `url('${lotteryCardBackground(themeColor, round.lottery_name || round.name)}')`, "--lottery-prize-accent": lotteryCardAccent(themeColor, round.lottery_name || round.name), "--animated-rim-color": lotteryCardAccent(themeColor, round.lottery_name || round.name) } as React.CSSProperties}>
      {animatedRim && <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />}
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
        <Link href={`/lottery-details/${round?.slug}`}>
          {round?.lottery_name || round?.name} – Round {round?.round}
        </Link>
        <div className={boardStyles.pricingPill}><span><TicketPriceIcon /> Pricing List</span></div>
      </div>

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
      {group4to6.length > 0 && (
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
      {group7to10.length > 0 && (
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
                <span>
                <TicketPriceIcon />Per Ticket Price:
              </span>
              <span className={boardStyles.ticketPriceValue}>
                ${ticketPrice}
              </span>
          </div>

          <div className={boardStyles.ticketCounter}>
              <span><TicketStackIcon /> No. of Tickets</span>
              <div className={boardStyles.ticketControls}>
                <button type="button" onClick={handleMinus} disabled={ticketCount === 1} aria-label="Remove one ticket">
                  -
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  value={ticketCount}
                  onChange={handleTicketInput}
                  onBlur={handleTicketBlur}
                  aria-label="Number of tickets"
                  maxLength={4}
                />
                <button type="button" onClick={handlePlus} disabled={ticketCount === 9999} aria-label="Add one ticket">
                  +
                </button>
              </div>
          </div>

          <div className={boardStyles.payArea}>
            {round?.end_time && new Date(round.end_time).getTime() - 60000 < Date.now() ? (
                <span>Wait few minutes for the next draw</span>
              ) : (
                <button
                  onClick={(e) => handleBuy(round?.id, e)}
                  className={boardStyles.payButton}
                  disabled={isPurchasing}
                >
                  <i className="fa-solid fa-cart-shopping" /> {isPurchasing ? "Processing…" : "Pay Now"} <span>${totalAmount}</span>
                  <i className="fa-solid fa-angle-right"></i>
                </button>
              )}
          </div>
      </div>

      <div className={boardStyles.trustRow}>
            <span><i className="fa-solid fa-bolt" /> Instant Purchase</span>
            <span><i className="fa-solid fa-shield-halved" /> Secure Payment</span>
          </div>
      <div className={boardStyles.historyAction}>
            <button
              onClick={() => {
                const nextOpen = !showHistory;
                if (mobileHistoryModal && nextOpen) {
                  flushSync(() => setShowHistory(true));
                } else {
                  setShowHistory(nextOpen);
                }
                onHistoryChange?.(nextOpen);
              }}
              className={boardStyles.historyButton}
              aria-expanded={showHistory}
            >
              <i className="fa-solid fa-clock-rotate-left" /> View History <i className="fa-solid fa-angle-right" />
            </button>
      </div>

      {showHistory && (mobileHistoryModal ? createPortal(
        <div
          className={boardStyles.historyModalOverlay}
          role="presentation"
          onClick={() => {
            setShowHistory(false);
            onHistoryChange?.(false);
          }}
        >
          {historyPanel}
        </div>,
        document.body,
      ) : historyPanel)}
    </div>
  );
};

// ── section ──────────────────────────────────────────────────────────────────
const lotteryViews = [
  { value: "all", label: "All Lotteries", icon: "ti-layout-grid" },
  { value: "trending", label: "Trending", icon: "ti-flame" },
  { value: "payout", label: "Highest Payout", icon: "ti-trophy" },
  { value: "played", label: "Most Played", icon: "ti-chart-bar" },
  { value: "newest", label: "New Launch", icon: "ti-rocket" },
] as const;

type LotteryView = (typeof lotteryViews)[number]["value"];

function roundRanking(round: Round, view: LotteryView, now: number) {
  const sold = Number(round.total_tickets_sold) || 0;
  const start = Date.parse(round.start_time);
  switch (view) {
    case "trending": return Number.isFinite(start) ? sold / Math.max(3600000, now - start) : 0;
    case "payout": return Math.max(0, ...(round.prizes ?? []).map((prize) => Number(prize.computed_amount) || 0));
    case "played": return sold;
    case "newest": return start || 0;
    default: return 0;
  }
}

type LotterySectionProps = {
  roundShow?: number;
  embedded?: boolean;
  showFilters?: boolean;
  mobileSlider?: boolean;
  autoplayDelay?: number;
};

const LotterySection = ({ roundShow = 0, embedded = false, showFilters = false, mobileSlider = false, autoplayDelay = 3000 }: LotterySectionProps) => {
  const containerClass = embedded ? undefined : "container px-2 px-md-0";
  const [allRounds, setAllRounds] = useState<Round[]>([]);
  const [view, setView] = useState<LotteryView>("trending");
  const [sort, setSort] = useState<LotteryView | "default">("default");
  const [isSmallScreen, setIsSmallScreen] = useState(false);
  const [mobileSlide, setMobileSlide] = useState(0);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [mobileSliderHeight, setMobileSliderHeight] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 575px)");
    const update = () => setIsSmallScreen(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const displayedRounds = useMemo(() => {
    const order = sort === "default" ? view : sort;
    if (!showFilters || order === "all") return allRounds;
    const now = Date.now();
    return [...allRounds].sort((a, b) => roundRanking(b, order, now) - roundRanking(a, order, now));
  }, [allRounds, showFilters, sort, view]);
  const mobileCarousel = isSmallScreen && (mobileSlider || (embedded && showFilters));
  const activeMobileSlide = Math.min(mobileSlide, Math.max(0, displayedRounds.length - 1));
  const roundsToRender = mobileCarousel
    ? displayedRounds.slice(activeMobileSlide, activeMobileSlide + 1)
    : displayedRounds;
  useLayoutEffect(() => {
    const slider = carouselRef.current;
    if (!mobileCarousel || !slider) {
      setMobileSliderHeight(null);
      return;
    }

    const measure = () => {
      const slide = slider.firstElementChild;
      if (slide) setMobileSliderHeight(Math.ceil(slide.getBoundingClientRect().height));
    };

    measure();
    const observer = new ResizeObserver(measure);
    if (slider.firstElementChild) observer.observe(slider.firstElementChild);
    return () => observer.disconnect();
  }, [activeMobileSlide, displayedRounds, mobileCarousel]);
  useHomeAutoplay(carouselRef, () => setMobileSlide((index) => (index + 1) % displayedRounds.length), mobileCarousel && displayedRounds.length > 1 && !mobileHistoryOpen, autoplayDelay);

  useEffect(() => {
    setMobileSlide(0);
    setMobileHistoryOpen(false);
  }, [view, sort]);

  const moveMobileSlide = (getNextIndex: (index: number) => number) => {
    setMobileHistoryOpen(false);
    setMobileSlide(getNextIndex);
  };

  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  const getRounds = async (refresh = false) => {
    try {
      const response = await getAllActiveRoundsWithTickets(refresh);
      setAllRounds(Array.isArray(response?.data) ? response.data : []);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  };

  useEffect(() => {
    getRounds();
  }, []);

  useEffect(() => {
    if (!allRounds.length) return;

    const echo = getTradeEcho();
    if (!echo) return;

    const roundIds = Array.from(
      new Set(allRounds.map((r) => r.id).filter(Boolean)),
    );
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    const channels = roundIds.map((roundId) => {
      const channelName = `lottery-round-result.${roundId}`;
      const channel = echo.channel(channelName);
      channel.listen(".lottery-round-result.update", () => {
        if (refreshTimer) clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => {
          getRounds(true);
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

  if (status === "loading") {
    return (
      <div className={containerClass}>
        <LotteryCardsLoading label="Loading active lotteries…" kind="tickets" gridClassName="row gutter-24" itemClassName="col-12 col-md-6 col-xl-4" />
      </div>
    );
  }
  if (!allRounds.length) {
    return status === "error"
      ? <p role="alert" className="text-center py-4">Active lotteries could not be loaded. Refresh to try again.</p>
      : <p role="status" className="text-center py-4">No active lottery draws are available right now.</p>;
  }

  return (
    <div className={containerClass}>
      {showFilters && (
        <div className={trendingStyles.filters}>
          <div className={trendingStyles.filterButtons} role="group" aria-label="Lottery categories">
            {lotteryViews.map(({ value, label, icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                onClick={() => {
                  setView(value);
                  setSort("default");
                }}
              >
                <i className={`ti ${icon}`} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
          <select
            aria-label="Sort lotteries"
            value={sort}
            onChange={(event) => setSort(event.target.value as LotteryView | "default")}
          >
            <option value="default">Sort By: {view === "trending" ? "Popular" : "Category"}</option>
            <option value="played">Sort By: Tickets Sold</option>
            <option value="payout">Sort By: Highest Payout</option>
            <option value="newest">Sort By: Newest</option>
          </select>
        </div>
      )}
      <div className={mobileCarousel ? trendingStyles.mobileSliderFrame : undefined}>
      <div
        ref={carouselRef}
        className={`row gutter-24 ${mobileCarousel ? trendingStyles.mobileSlider : ""}`}
        style={mobileCarousel && mobileSliderHeight ? { height: `${mobileSliderHeight}px` } : undefined}
        onTouchStart={mobileCarousel ? (event) => {
          const target = event.target;
          const startedOnControl = target instanceof Element && Boolean(
            target.closest("button, a, input, select, textarea, [role='button']"),
          );
          touchStartX.current = startedOnControl ? null : (event.touches[0]?.clientX ?? null);
        } : undefined}
        onTouchEnd={mobileCarousel ? (event) => {
          if (touchStartX.current === null) return;
          const delta = event.changedTouches[0].clientX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(delta) < 40 || displayedRounds.length < 2) return;
          moveMobileSlide((index) => (index + (delta < 0 ? 1 : displayedRounds.length - 1)) % displayedRounds.length);
        } : undefined}
      >
        {roundsToRender.map((round) => {
          const idx = displayedRounds.findIndex((item) => item.id === round.id);
          return (
          <div
            suppressHydrationWarning
            key={round.id}
            className={`col-12 col-md-6 col-xl-4 ${boardStyles.boardColumn} ${mobileCarousel ? trendingStyles.mobileSlide : ""}`}
            data-aos="fade-up"
            data-aos-duration="600"
          >
            <LotteryCard
              round={round}
              roundShow={roundShow}
              serial={`#${idx + 1}`}
              onPurchaseSuccess={getRounds}
              onHistoryChange={mobileCarousel ? setMobileHistoryOpen : undefined}
              mobileHistoryModal={mobileCarousel}
              animatedRim={embedded && showFilters}
            />
          </div>
          );
        })}
      </div>
      {mobileCarousel && displayedRounds.length > 1 && (
        <nav className={trendingStyles.mobileSliderControls} aria-label="Trending lotteries">
          <button
            type="button"
            aria-label="Previous lottery"
            onClick={() => moveMobileSlide((index) => (index + displayedRounds.length - 1) % displayedRounds.length)}
          ><i className="ti ti-chevron-left" aria-hidden="true" /></button>
          <div>
            {displayedRounds.map((round, index) => (
              <button
                key={round.id}
                type="button"
                aria-label={`Show lottery ${index + 1}: ${round.lottery_name}`}
                aria-current={activeMobileSlide === index ? "true" : undefined}
                onClick={() => moveMobileSlide(() => index)}
              />
            ))}
          </div>
          <span aria-live="polite">{activeMobileSlide + 1} / {displayedRounds.length}</span>
          <button
            type="button"
            aria-label="Next lottery"
            onClick={() => moveMobileSlide((index) => (index + 1) % displayedRounds.length)}
          ><i className="ti ti-chevron-right" aria-hidden="true" /></button>
        </nav>
      )}
      </div>
    </div>
  );
};

export default LotterySection;
