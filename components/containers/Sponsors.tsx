"use client";

import { useHomeAutoplay } from "@/hooks/useHomeAutoplay";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { getAllActiveRounds } from "@/app/api/lottery";
import { lotteryCardAccent } from "./lottery/lotteryCardBackground";
import { Laurels } from "./lottery/WinnerShield";
import { winnerCardThemeStyle, type WinnerTheme } from "./lottery/winnerCardTheme";
import boardStyles from "./lottery/LotteryBoard.module.css";

type FeaturedLottery = WinnerTheme & {
  id: number;
  img?: string;
  slug?: string;
  end_time?: string;
  count?: number;
  name?: string;
  lottery_name?: string;
  lottery_id?: number;
  lottery?: WinnerTheme & { id?: number; name?: string };
};

export default function Sponsors() {
  const [lotteries, setLotteries] = useState<FeaturedLottery[]>([]);
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [activePage, setActivePage] = useState(0);
  const [pageCount, setPageCount] = useState(1);

  function ticketStep(track: HTMLDivElement) {
    const ticket = track.firstElementChild;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    return ticket ? ticket.getBoundingClientRect().width + gap : 0;
  }

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const update = () => {
      const step = ticketStep(track);
      const max = step ? Math.round((track.scrollWidth - track.clientWidth) / step) : 0;
      setPageCount(max + 1);
      setActivePage(step ? Math.min(max, Math.round(Math.abs(track.scrollLeft) / step)) : 0);
    };
    const observer = new ResizeObserver(update);
    observer.observe(track);
    track.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      track.removeEventListener("scroll", update);
    };
  }, [lotteries.length]);

  function showPage(index: number) {
    const track = trackRef.current;
    if (!track) return;
    const direction = getComputedStyle(track).direction === "rtl" ? -1 : 1;
    track.scrollTo({
      left: index * ticketStep(track) * direction,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  useHomeAutoplay(sectionRef, () => showPage((activePage + 1) % pageCount), pageCount > 1, 30000);

  useEffect(() => {
    let active = true;
    getAllActiveRounds().then((response) => {
      if (!active) return;
      const rounds = Array.isArray(response?.data) ? response.data as FeaturedLottery[] : [];
      const seen = new Set<string>();
      setLotteries(rounds.filter((round) => {
        const key = String(round.lottery_id ?? round.lottery?.id ?? round.lottery_name ?? round.name ?? round.id);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }));
    }).catch(() => {
      if (active) setLotteries([]);
    });
    return () => { active = false; };
  }, []);

  return (
    <section ref={sectionRef} className="sponsor featured-lotteries tertiary-bg" aria-labelledby="featured-lotteries-title">
      <div className="container">
        <div className="featured-lotteries__header">
          <h2 id="featured-lotteries-title"><Laurels /> <span>Featured <em>Lotteries</em></span> <Laurels right /></h2>
          <p>Compare upcoming draws and explore their tickets.</p>
        </div>
        <div className="featured-lotteries__grid" ref={trackRef}>
          {lotteries.map((lottery) => {
            const name = lottery.lottery_name || lottery.lottery?.name || lottery.name || "Lottery";
            const draw = lottery.end_time ? new Date(lottery.end_time) : null;
            const hasDraw = draw && Number.isFinite(draw.getTime());

            const color = lottery.theme_color ?? lottery.theme_colors?.primary ?? lottery.lottery?.theme_color ?? lottery.lottery?.theme_colors?.primary;
            const accent = color && /^#[0-9a-f]{6}$/i.test(color) ? color : lotteryCardAccent("#a855f7", name);
            const theme = {
              ...winnerCardThemeStyle(lottery.lottery ?? lottery, lottery),
              "--featured-accent": accent,
              "--animated-rim-color": accent,
            } as CSSProperties;

            return (
              <Link
                className={`featured-lotteries__item ${boardStyles.animatedRimCard}`}
                key={lottery.lottery_id ?? lottery.lottery?.id ?? lottery.id}
                href={lottery.slug ? `/lottery-details/${encodeURIComponent(lottery.slug)}` : "/lottery/"}
                style={theme}
              >
                <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />
                <span className="featured-lotteries__logo">
                  <Image
                    src={lottery.img || "/images/new/lucky-day.png"}
                    alt=""
                    width={116}
                    height={116}
                  />
                </span>
                <span className="featured-lotteries__draw">
                  {lottery.count != null && <span className="featured-lotteries__round">Round {lottery.count}</span>}
                  <strong>{name}</strong>
                  {hasDraw && <time dateTime={draw.toISOString()}>
                    <i className="ti ti-calendar" aria-hidden="true" /> Draws {draw.toLocaleDateString("en-US", { timeZone: "Asia/Dhaka", month: "short", day: "numeric" })}
                  </time>}
                </span>
                <span className="featured-lotteries__arrow" aria-hidden="true"><i className="ti ti-arrow-right" /></span>
              </Link>
            );
          })}
        </div>
        {pageCount > 1 && (
          <div className="featured-lotteries__pagination" role="group" aria-label="Browse featured lotteries">
            {Array.from({ length: pageCount }, (_, index) => (
              <button key={index} type="button" aria-label={`Show featured lottery group ${index + 1}`}
                aria-current={index === activePage ? "true" : undefined} onClick={() => showPage(index)} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
