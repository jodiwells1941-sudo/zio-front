"use client";

import { getAllActiveRoundsWithTickets, getTopRoundTicket } from "@/app/api/lottery";
import { getTradeEcho } from "@/utils/tradeEcho";
import { useCallback, useEffect, useRef, useState } from "react";
import Slider from "react-slick";
import { LotteryCard, type Round } from "./LotterySectionTwo";
import styles from "./SidebarLotteryCard.module.css";

export default function SidebarLotteryCard() {
  const sliderRef = useRef<Slider>(null);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const [response, topResponse] = await Promise.all([
        getAllActiveRoundsWithTickets(),
        getTopRoundTicket().catch(() => null),
      ]);
      const rounds = Array.isArray(response?.data) ? response.data as Round[] : [];
      const topRoundId = topResponse?.data?.round?.id;
      const ordered = [...rounds].sort((a, b) => Number(b.id === topRoundId) - Number(a.id === topRoundId));
      setRounds(ordered);
    } catch {
      setRounds([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!rounds.length) return;
    const echo = getTradeEcho();
    if (!echo) return;
    const channelNames = rounds.map((round) => `lottery-round-result.${round.id}`);
    channelNames.forEach((name) => echo.channel(name).listen(".lottery-round-result.update", refresh));
    return () => {
      channelNames.forEach((name) => {
        echo.channel(name).stopListening(".lottery-round-result.update");
        echo.leave(name);
      });
    };
  }, [rounds, refresh]);

  if (loading) return <div className="text-center text-secondary py-4">Loading lottery…</div>;
  if (!rounds.length) return <div className="text-center text-secondary py-4">No active lottery round.</div>;

  return <div className={styles.carousel} aria-label="Active lotteries">
    <Slider
      ref={sliderRef}
      dots={false}
      arrows={false}
      infinite={rounds.length > 1}
      slidesToShow={1}
      slidesToScroll={1}
      speed={reduceMotion ? 0 : 500}
      autoplay={rounds.length > 1 && !reduceMotion}
      autoplaySpeed={3500}
      pauseOnHover
      pauseOnFocus
      accessibility
      afterChange={setActiveIndex}
    >
      {rounds.map((round, index) => <div key={round.id} className={styles.slide}>
        <LotteryCard round={round} compact serial={`#${index + 1}`} onPurchaseSuccess={refresh} />
      </div>)}
    </Slider>
    {rounds.length > 1 && <div className={styles.pagination} aria-label="Choose lottery">
      {rounds.map((round, index) => <button
        key={round.id}
        type="button"
        className={`${styles.dot} ${activeIndex === index ? styles.activeDot : ""}`}
        aria-label={`Show ${round.lottery_name || round.name}`}
        aria-current={activeIndex === index ? "true" : undefined}
        onClick={() => sliderRef.current?.slickGoTo(index)}
      />)}
    </div>}
  </div>;
}
