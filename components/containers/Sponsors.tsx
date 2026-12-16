"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { getAllActiveRounds } from "@/app/api/lottery";
import { winnerCardThemeStyle, type WinnerTheme } from "./lottery/winnerCardTheme";

type FeaturedLottery = WinnerTheme & {
  id: number;
  img?: string;
  name?: string;
  lottery_name?: string;
  lottery_id?: number;
  lottery?: WinnerTheme & { id?: number; name?: string };
};

export default function Sponsors() {
  const [lotteries, setLotteries] = useState<FeaturedLottery[]>([]);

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
    <section className="sponsor featured-lotteries tertiary-bg" aria-labelledby="featured-lotteries-title">
      <div className="container">
        <div className="featured-lotteries__header">
          <span className="featured-lotteries__eyebrow">Explore the draws</span>
          <h2 id="featured-lotteries-title">Featured Lotteries</h2>
          <p>Pick a lottery and find the draw that feels right for you.</p>
        </div>
        <div className="featured-lotteries__grid">
          {lotteries.map((lottery) => (
            <div
              className="featured-lotteries__item"
              key={lottery.lottery_id ?? lottery.lottery?.id ?? lottery.id}
              style={winnerCardThemeStyle(lottery.lottery ?? lottery, lottery)}
            >
              <div className="featured-lotteries__logo">
                <Image
                  src={lottery.img || "/images/new/lucky-day.png"}
                  alt={lottery.lottery_name || lottery.lottery?.name || lottery.name || "Lottery"}
                  width={180}
                  height={100}
                />
              </div>
              <span>{lottery.lottery_name || lottery.lottery?.name || lottery.name || "Lottery"}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
