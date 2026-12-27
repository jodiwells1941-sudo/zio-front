"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./promotions.module.css";

type Category = "all" | "deposit" | "referral" | "special" | "cashback" | "vip" | "seasonal" | "codes";

type Offer = {
  id: string;
  title: string;
  accent: string;
  description: string;
  category: Category[];
  highlight: string;
  action: string;
  art: number;
  hot?: boolean;
};

const categories: { id: Category; label: string; icon: string }[] = [
  { id: "all", label: "All Promotions", icon: "ti-gift" },
  { id: "deposit", label: "Deposit Bonus", icon: "ti-coins" },
  { id: "referral", label: "Referral Rewards", icon: "ti-users" },
  { id: "special", label: "Special Offers", icon: "ti-star" },
  { id: "cashback", label: "Cashback", icon: "ti-refresh" },
  { id: "vip", label: "VIP Rewards", icon: "ti-crown" },
  { id: "seasonal", label: "Seasonal", icon: "ti-calendar-event" },
  { id: "codes", label: "Promo Code", icon: "ti-ticket" },
];

const offers: Offer[] = [
  { id: "deposit", title: "Deposit Bonus", accent: "Bonus", description: "Explore sample bonus tiers in the free demo experience.", category: ["deposit"], highlight: "Demo bonus tiers", action: "View Demo", art: 0, hot: true },
  { id: "cashback", title: "Cashback Rewards", accent: "Rewards", description: "See how a cashback campaign could look in the demo.", category: ["cashback"], highlight: "Cashback preview", action: "Learn More", art: 1 },
  { id: "referral", title: "Referral Ticket Rewards", accent: "Rewards", description: "Preview a friendly referral ticket campaign design.", category: ["referral"], highlight: "Demo ticket preview", action: "View Preview", art: 2 },
  { id: "vip", title: "VIP & Loyalty Rewards", accent: "Rewards", description: "Discover a showcase of VIP themed features and perks.", category: ["vip"], highlight: "VIP showcase", action: "View Benefits", art: 3 },
  { id: "seasonal", title: "Seasonal Special Offer", accent: "Offer", description: "Explore limited seasonal themes and demo events.", category: ["seasonal", "special"], highlight: "Seasonal preview", action: "Explore Offer", art: 4 },
  { id: "draw-day", title: "Draw Day Promotion", accent: "Promotion", description: "See a sample campaign themed around lottery draw days.", category: ["special", "seasonal"], highlight: "Draw day demo", action: "View Preview", art: 5 },
  { id: "welcome", title: "Welcome Rewards", accent: "Rewards", description: "Take a look at the welcome experience for new visitors.", category: ["special"], highlight: "New visitor preview", action: "Explore Welcome", art: 6 },
  { id: "tickets", title: "Free Ticket Rewards", accent: "Rewards", description: "Browse the free ticket artwork and sample tasks.", category: ["special", "referral"], highlight: "Demo tickets", action: "View Tickets", art: 7 },
  { id: "codes", title: "Exclusive Promo Codes", accent: "Codes", description: "Preview a themed promo code card in the free demo.", category: ["codes"], highlight: "Sample code preview", action: "View Codes", art: 8 },
];

const trustItems = [
  { icon: "ti-shield-check", title: "Fair & Transparent", description: "Clear demo information" },
  { icon: "ti-bolt", title: "Instant Experience", description: "Quick, responsive previews" },
  { icon: "ti-lock", title: "Safe & Secure", description: "Your data stays protected" },
  { icon: "ti-headset", title: "Helpful Support", description: "Here when you need us" },
];

function highlightedTitle(title: string, accent: string) {
  const start = title.lastIndexOf(accent);
  if (start < 0) return title;
  return <>{title.slice(0, start)}<em>{accent}</em>{title.slice(start + accent.length)}</>;
}

export default function PromotionsExperience() {
  const [category, setCategory] = useState<Category>("all");
  const [selected, setSelected] = useState<Offer | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const visibleOffers = category === "all" ? offers : offers.filter((offer) => offer.category.includes(category));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selected && !dialog.open) dialog.showModal();
    if (!selected && dialog.open) dialog.close();
  }, [selected]);

  return (
    <main className={styles.main}>
      <div className={styles.topDots} aria-hidden="true" />
      <section className={styles.hero} aria-labelledby="promotions-heading">
        <div className={styles.heroCopy}>
          <div className={styles.heroHeading}>
            <span className={styles.heroGift} aria-hidden="true"><Image src="/images/promotions/hero-gift-icon.png" alt="" width={1338} height={1175} sizes="96px" /></span>
            <div>
              <h1 id="promotions-heading">Promotions &amp; <em>Offers</em></h1>
              <p>Explore themed campaigns, special lottery offers, and seasonal moments in the free Zio Lottery demo.</p>
              <span className={styles.demoNote}>Free demo · No purchases or prizes</span>
            </div>
          </div>
        </div>
        <div className={styles.heroArt} aria-hidden="true">
          <Image src="/images/promotions/hero-offers-detailed.png" alt="" width={1774} height={887} priority sizes="(max-width: 800px) 90vw, 48vw" />
        </div>
      </section>

      <section className={styles.catalog} aria-label="Promotion previews">
        <div className={styles.categoryBar} aria-label="Promotion categories">
          {categories.map((item) => (
            <button key={item.id} type="button" className={`${styles.categoryButton} ${category === item.id ? styles.categoryActive : ""}`} aria-pressed={category === item.id} onClick={() => setCategory(item.id)}>
              <i className={`ti ${item.icon}`} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className={styles.cards} aria-live="polite">
          {visibleOffers.map((offer) => {
            const artStyle = { "--art-x": `${(offer.art % 3) * 50}%`, "--art-y": `${Math.floor(offer.art / 3) * 50}%` } as CSSProperties;
            return (
              <article className={styles.card} key={offer.id}>
                <span className={styles.animatedRim} aria-hidden="true" />
                {offer.hot && <span className={styles.hot}><i className="ti ti-flame" aria-hidden="true" /> HOT</span>}
                <div className={styles.cardArt} style={artStyle} aria-hidden="true" />
                <div className={styles.cardCopy}>
                  <h2>{highlightedTitle(offer.title, offer.accent)}</h2>
                  <p>{offer.description}</p>
                  <span className={styles.highlight}><i className="ti ti-sparkles" aria-hidden="true" />{offer.highlight}</span>
                  <button type="button" className={styles.cardAction} onClick={() => setSelected(offer)}>{offer.action}<i className="ti ti-arrow-right" aria-hidden="true" /></button>
                </div>
              </article>
            );
          })}
        </div>

        <div className={styles.trustBar}>
          {trustItems.map((item) => (
            <div className={styles.trustItem} key={item.title}>
              <i className={`ti ${item.icon}`} aria-hidden="true" />
              <div><strong>{item.title}</strong><span>{item.description}</span></div>
            </div>
          ))}
        </div>
      </section>

      <dialog ref={dialogRef} className={styles.offerDialog} onClose={() => setSelected(null)} onClick={(event) => { if (event.target === dialogRef.current) dialogRef.current?.close(); }} aria-labelledby="offer-dialog-title">
        {selected && <div className={styles.dialogBody}>
          <button className={styles.dialogClose} type="button" aria-label="Close preview" onClick={() => dialogRef.current?.close()}><i className="ti ti-x" aria-hidden="true" /></button>
          <span className={styles.dialogEyebrow}>Promotion preview</span>
          <h2 id="offer-dialog-title">{selected.title}</h2>
          <p>{selected.description}</p>
          <p>This page is a prize-free demo preview. No purchases, payouts, or rewards are offered here.</p>
          <button type="button" className={styles.dialogDone} onClick={() => dialogRef.current?.close()}>Got it</button>
        </div>}
      </dialog>
    </main>
  );
}
