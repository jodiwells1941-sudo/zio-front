import Image from "next/image";
import Link from "next/link";
import artwork from "@/public/images/banner/secure-lottery-artwork.webp";
import seal from "@/public/images/banner/fair-transparent-seal.webp";
import { Laurels } from "../lottery/WinnerShield";
import styles from "./AboutTwoSection.module.css";

const features = [
    ["ti-scale", "Fair Draws", "Browse published draw results and winning numbers."],
    ["ti-bolt", "Prize Payouts", "Manage your lottery winnings through your account wallet."],
    ["ti-lock", "Secure Data", "Manage your account and wallet from your dashboard."],
    ["ti-users", "Accessibility", "Explore lottery draws and results on desktop or mobile."],
];

const highlights = [
    ["ti-shield-check", "SSL", "Encrypted"],
    ["ti-award", "Provably", "Fair"],
    ["ti-headset", "24/7", "Support"],
    ["ti-users", "1M+", "Happy Players"],
];

export default function AboutTwoSection() {
    return (
        <section className={styles.section} aria-labelledby="secure-lottery-title">
            <div className={`container ${styles.layout}`}>
                <Image className={styles.artwork} src={artwork} alt="" sizes="(max-width: 767px) 90vw, (max-width: 1399px) 46vw, 740px" />
                <div className={styles.copy}>
                    <span className={styles.badge}><strong>Join</strong> Smart. Win Amazing Prizes.</span>
                    <div className={styles.heading}>
                        <Laurels />
                        <h2 className={styles.title} id="secure-lottery-title">
                            <span>Trusted by</span>{" "}
                            <span>Participants, <em>Powered</em></span>{" "}
                            <em>by Secure Technology</em>
                        </h2>
                        <Laurels right />
                    </div>
                    <div className={styles.seal}>
                        <Image src={seal} alt="" sizes="(min-width: 1350px) 130px, 80px" />
                        <span><strong>100%</strong> Fair &amp;<br /> Transparent</span>
                    </div>
                    <p className={styles.intro}>Browse upcoming lottery draws, check published results, and manage your tickets in one place.</p>
                    <ul className={styles.features}>
                        {features.map(([icon, title, description]) => (
                            <li key={title}>
                                <span className={styles.icon}><i className={`ti ${icon}`} aria-hidden="true" /></span>
                                <div>
                                    <h3>{title}</h3>
                                    <p>{description}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                    <ul className={styles.highlights}>
                        {highlights.map(([icon, title, subtitle]) => (
                            <li key={title}>
                                <i className={`ti ${icon}`} aria-hidden="true" />
                                <span><strong>{title}</strong><small>{subtitle}</small></span>
                            </li>
                        ))}
                    </ul>
                    <div className={styles.actions}>
                        <Link href="/lottery" className={styles.primary}>Play Lottery <i className="ti ti-arrow-right" aria-hidden="true" /></Link>
                        <Link href="#how-it-works" className={styles.secondary}><i className="ti ti-player-play" aria-hidden="true" /> How It Works</Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
