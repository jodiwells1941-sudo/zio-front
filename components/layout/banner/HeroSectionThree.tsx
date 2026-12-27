import Image from "next/image";
import Link from "next/link";
import styles from "./HeroSectionThree.module.css";
import boardStyles from "@/components/containers/lottery/LotteryBoard.module.css";

const highlights = [
  ["ti-shield-check", "100%", "Secure & trusted"],
  ["ti-bolt", "Instant", "Results"],
  ["ti-headset", "24/7", "Support"],
];

const statistics = [
  ["ti-users", "15M+", "Total players"],
  ["ti-trophy", "20M+", "Total winners"],
  ["ti-coins", "5K+", "Total payouts"],
  ["ti-ticket", "25M+", "Tickets sold"],
  ["ti-calendar", "Live", "Lottery Rounds"],
];

export default function HeroSectionThree() {
  return (
    <section className={styles.hero} aria-labelledby="home-hero-title">
      <div className="container">
        <div className={styles.stage}>
          <div className={styles.copy}>
            <p className={styles.kicker}><span className={styles.kickerShield} aria-hidden="true"><i className="ti ti-check" /></span> Secure, Trusted, And Fast Lottery Experience.</p>
            <h1 id="home-hero-title">
              <span className={styles.titleLine}>Join Zio Lottery And Be</span>{" "}
              <span className={styles.titleLine}>Among Millions <em className={styles.winning}>Winning
                <svg viewBox="0 0 32 23" aria-hidden="true" focusable="false">
                  <path d="M2 5 10 12 16 3 22 12 30 5 27 21H5Z" fill="currentColor" />
                  <circle cx="2" cy="5" r="2" fill="currentColor" />
                  <circle cx="16" cy="3" r="2" fill="currentColor" />
                  <circle cx="30" cy="5" r="2" fill="currentColor" />
                </svg>
              </em></span>{" "}
              <span className={styles.titleLine}>Every Day.</span>
            </h1>
            <p className={styles.description}>Welcome to the ultimate lottery experience, where every ticket is a chance to change your life.</p>
            <div className={styles.actions}>
              <Link href="/lottery/" className={styles.primary}>Join Lottery <i className="ti ti-arrow-right" aria-hidden="true" /></Link>
              <Link href="#how-it-works" className={styles.secondary}><span className={styles.playIcon}><i className="ti ti-player-play" aria-hidden="true" /></span> How It Works</Link>
            </div>
            <ul className={styles.highlights}>
              {highlights.map(([icon, title, label]) => (
                <li key={title}>
                  {title === "100%" ? (
                    <Image src="/images/discover-secure-icon.svg" alt="" width={23} height={23} />
                  ) : (
                    <i className={`ti ${icon}`} aria-hidden="true" />
                  )}
                  <span><strong>{title}</strong>{label}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className={styles.artwork} aria-hidden="true">
            <div className={styles.scene}>
              <Image src="/images/banner/zio-hero-reference-no-balls.webp" alt="" width={1440} height={960}
                sizes="(max-width: 767px) 95vw, (max-width: 1199px) 59vw, 900px" priority />
              <span className={`${styles.ball} ${styles.ballEight}`} />
              <span className={`${styles.ball} ${styles.ballThree}`} />
              <span className={`${styles.ball} ${styles.ballTwentySeven}`} />
            </div>
          </div>
        </div>
        <div className={`${styles.statisticsFrame} ${boardStyles.animatedRimCard}`}>
          <ul className={styles.statistics} aria-label="Zio Lottery statistics">
            {statistics.map(([icon, value, label]) => (
              <li key={label}><i className={`ti ${icon}`} aria-hidden="true" /><span><strong>{value}</strong>{label}</span></li>
            ))}
          </ul>
          <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
