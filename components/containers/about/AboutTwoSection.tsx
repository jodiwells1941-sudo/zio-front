import Image from "next/image";
import Link from "next/link";
import seal from "@/public/images/banner/fair-transparent-seal.webp";
import boardStyles from "@/components/containers/lottery/LotteryBoard.module.css";
import styles from "./AboutTwoSection.module.css";

const features = [
    ["fa-scale-balanced", "Fair Draws", "Browse published draw results and winning numbers."],
    ["fa-bolt", "Prize Payouts", "Manage your lottery winnings through your account wallet."],
    ["fa-database", "Secure Data", "Manage your account and wallet from your dashboard."],
    ["fa-users", "Accessibility", "Explore lottery draws and results on desktop or mobile."],
];

const highlights = [
    ["fa-shield-halved", "SSL", "Encrypted"],
    ["fa-award", "Provably", "Fair"],
    ["fa-headset", "24/7", "Support"],
    ["fa-users", "1M+", "Happy Players"],
];

export default function AboutTwoSection() {
    return (
        <section className={styles.section} aria-labelledby="secure-lottery-title">
            <div className={`container ${styles.layout}`}>
                <div className={styles.artworkScene} aria-hidden="true">
                    <svg className={styles.orbit} viewBox="0 0 700 500" aria-hidden="true">
                        <defs>
                            <linearGradient id="secureOrbitGradient" x1="0" y1="1" x2="1" y2="0">
                                <stop offset="0" stopColor="#d74cff" />
                                <stop offset=".32" stopColor="#b338f3" />
                                <stop offset=".62" stopColor="#ffd76b" />
                                <stop offset=".82" stopColor="#ffad30" />
                                <stop offset="1" stopColor="#df56ff" />
                            </linearGradient>
                            <filter id="secureOrbitGlow" x="-20%" y="-20%" width="140%" height="140%">
                                <feGaussianBlur stdDeviation="5" />
                            </filter>
                        </defs>
                        <ellipse className={styles.orbitGlow} cx="350" cy="250" rx="318" ry="164" transform="rotate(-16 350 250)" />
                        <ellipse className={styles.orbitLine} cx="350" cy="250" rx="318" ry="164" transform="rotate(-16 350 250)" />
                    </svg>
                    <span className={`${styles.asset} ${styles.platform}`} />
                    <span className={`${styles.asset} ${styles.goldBall}`} />
                    <span className={`${styles.asset} ${styles.greenBall}`} />
                    <span className={`${styles.asset} ${styles.goldTicket}`} />
                    <span className={`${styles.asset} ${styles.purpleTicket}`} />
                    <span className={`${styles.asset} ${styles.redBall}`} />
                    <span className={`${styles.asset} ${styles.purpleBall}`} />
                    <span className={`${styles.piece} ${styles.small29}`} />
                    <span className={`${styles.piece} ${styles.small7}`} />
                    <span className={`${styles.piece} ${styles.small36}`} />
                    <span className={`${styles.piece} ${styles.small12}`} />
                    <span className={`${styles.piece} ${styles.small5}`} />
                    <span className={`${styles.piece} ${styles.small24}`} />
                    <span className={`${styles.piece} ${styles.small8}`} />
                    <span className={`${styles.piece} ${styles.small22}`} />
                    <span className={`${styles.asset} ${styles.coins}`} />
                    <span className={`${styles.asset} ${styles.shield}`} />
                    <span className={`${styles.spark} ${styles.sparkOne}`} />
                    <span className={`${styles.spark} ${styles.sparkTwo}`} />
                    <span className={`${styles.spark} ${styles.sparkThree}`} />
                </div>
                <div className={styles.copy}>
                    <span className={styles.badge}><strong>Join</strong> Smart. Win Amazing Prizes.</span>
                    <div className={styles.heading}>
                        <h2 className={styles.title} id="secure-lottery-title">
                            <span>Trusted by</span>{" "}
                            <span>Participants, <em>Powered</em></span>{" "}
                            <span><em>by Secure Technology</em></span>
                        </h2>
                    </div>
                    <div className={styles.seal}>
                        <Image src={seal} alt="" sizes="(min-width: 1350px) 130px, 80px" />
                        <span><strong>100%</strong> Fair &amp;<br /> Transparent</span>
                    </div>
                    <p className={styles.intro}>Browse upcoming lottery draws, check published results, and manage your tickets in one place.</p>
                    <ul className={styles.features}>
                        {features.map(([icon, title, description]) => (
                            <li key={title} className={boardStyles.animatedRimCard}>
                                <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />
                                <span className={styles.icon}><i className={`fa-solid ${icon}`} aria-hidden="true" /></span>
                                <div>
                                    <h3>{title}</h3>
                                    <p>{description}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                    <div className={`${styles.highlightsFrame} ${boardStyles.animatedRimCard}`}>
                        <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />
                        <ul className={styles.highlights}>
                            {highlights.map(([icon, title, subtitle]) => (
                                <li key={title}>
                                    <i className={`fa-solid ${icon}`} aria-hidden="true" />
                                    <span><strong>{title}</strong><small>{subtitle}</small></span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className={styles.actions}>
                        <Link href="/lottery" className={styles.primary}>Play Lottery <i className="ti ti-arrow-right" aria-hidden="true" /></Link>
                        <Link href="#how-it-works" className={styles.secondary}><i className="fa-solid fa-circle-play" aria-hidden="true" /> How It Works</Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
