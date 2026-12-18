"use client";

import React, { useEffect, useRef, useState } from "react";
import Slider from "react-slick";
import Link from "next/link";
import Image from "next/image";
import sliderStyles from "../TopInvestmentCard.module.css";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import styles from "./dashboard.module.css";
import { getPopularLottery } from "@/app/api/lottery";
import LotterySkeleton from "../LotterySkeleton";

// ── Types ────────────────────────────────────────────────────────────────────
type LotteryApi = {
  id: number;
  slug: string;
  name?: string;
  lottery_name?: string;
  price?: number;
  img?: string;
  tag?: string;
  total_tickets_sold?: number;
  round?: {
    id: number;
    name?: string;
    end_time?: string;
    lottery?: { feature_img_url?: string | null };
    lottery_round_prizes?: {
      position: number;
      winner_amount: number;
      winner_ticket?: { ticket_code?: string };
    }[];
  };
};

type Card = {
  id: number;
  slug: string;
  badge: string;
  badgeTone: "hot" | "new" | "default";
  title: string;
  subtitle: string;
  bgImage: string;
};

// ── Helpers ──────────────────────────────────────────────────────────────────
function isValidImageUrl(url?: string | null) {
  return !!url && /^https?:\/\//.test(url) && !url.endsWith("/storage");
}

function getBadgeTone(tag?: string): "hot" | "new" | "default" {
  if (!tag) return "hot";
  if (tag.toLowerCase() === "hot") return "hot";
  if (tag.toLowerCase() === "new") return "new";
  return "default";
}

// ── Mapper ───────────────────────────────────────────────────────────────────
function mapLotteryToCard(item: LotteryApi): Card {
  const bgImage = isValidImageUrl(item.round?.lottery?.feature_img_url)
    ? (item.round!.lottery!.feature_img_url as string)
    : isValidImageUrl(item.img)
    ? (item.img as string)
    : "/images/popular_img_1.svg";

  return {
    id:        item.id,
    slug:      item.slug,
    badge:     item.tag || "Hot",
    badgeTone: getBadgeTone(item.tag),
    title:     item.round?.name || item.name || item.lottery_name || "Lottery",
    subtitle:  item.lottery_name || item.name || "Lottery",
    bgImage,
  };
}

// ── Section ──────────────────────────────────────────────────────────────────
export default function PopularLotteryMobileCard() {
  const sliderRef                   = useRef<Slider | null>(null);
  const [allLottery, setAllLottery] = useState<LotteryApi[]>([]);
  const [loading, setLoading]       = useState(true);
  const [activeIdx, setActiveIdx]   = useState(0);

  const getPopulerLottery = async () => {
    try {
      const res = await getPopularLottery();
      const data = res?.data;
      // handles both single object and array
      setAllLottery(Array.isArray(data) ? data : data ? [data] : []);
    } catch {
      setAllLottery([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getPopulerLottery();
  }, []);

  if (loading) return <LotterySkeleton />;
  if (!allLottery.length) return null;

  const cards = allLottery.map(mapLotteryToCard);

  const settings = {
    dots:           false,
    arrows:         false,
    infinite:       false,
    speed:          500,
    slidesToShow:   Math.min(cards.length, 2),
    slidesToScroll: 1,
    autoplay:       false,
    afterChange:    (idx: number) => setActiveIdx(idx),
  };

  return (
    <section className={styles.popularSection}>

      {/* Header — identical to your static */}
      <div className={styles.popularHeader}>
        <h2 className={styles.popularHeading}>Popular lotteries</h2>
        <Link className={styles.popularSeeAll} href="/dashboard/lottery/">
          See All <i className="fa-solid fa-arrow-right" />
        </Link>
      </div>

      {/* Cards — same div/className structure as your static map */}
      <Slider ref={sliderRef} {...settings}>
        {cards.map((c) => (
          <div key={c.id} className={styles.popularSlide}>
            <Link className={styles.mobilePopularCard}
              href={c.slug ? `/dashboard/lottery-details/${encodeURIComponent(c.slug)}` : "/dashboard/lottery/"}>
              <span className={styles.mobilePopularImage}>
                <Image src={c.bgImage} alt="" width={110} height={78} unoptimized />
                <span className={styles.mobilePopularTag} data-tone={c.badgeTone}>{c.badge}</span>
              </span>
              <span className={styles.mobilePopularBody}>
                <strong>{c.title}</strong>
                <span>{c.subtitle}<i className="fa-solid fa-chevron-right" aria-hidden="true" /></span>
              </span>
            </Link>
          </div>
        ))}
      </Slider>
      {cards.length > 2 && (
        <div className={sliderStyles.pagination} role="group" aria-label="Choose popular lottery cards">
          {cards.slice(0, -1).map((card, index) => (
            <button key={card.id} type="button"
              className={`${sliderStyles.dot} ${index === activeIdx ? sliderStyles.activeDot : ""}`}
              aria-label={`Show lotteries ${index + 1} and ${index + 2}`}
              aria-current={index === activeIdx ? "true" : undefined}
              onClick={() => sliderRef.current?.slickGoTo(index)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
