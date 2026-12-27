import Link from "next/link";
import Image from "next/image";
import styles from "./Discover.module.css";
import boardStyles from "@/components/containers/lottery/LotteryBoard.module.css";

const features = [
    {
        icon: "ti-device-gamepad-2",
        title: "Premium Lottery Platform",
        description: "Experience a seamless lottery platform built on fairness, transparency, and reliability.",
        href: "/lottery",
    },
    {
        icon: "ti-shield-check",
        title: "Secure Withdrawals",
        description: "Manage deposits and withdrawals securely through your Zio Lottery wallet.",
        href: "/dashboard/wallet",
    },
];

const benefits = [
    ["ti-scale", "Fair & Transparent Draws"],
    ["ti-shield-check", "Safe & Secure Transactions"],
    ["ti-bolt", "Instant Payouts"],
    ["ti-headset", "24/7 Support"],
    ["ti-device-mobile", "Play Anytime, Anywhere"],
];

export default function Discover() {
    return (
        <section className={styles.section} aria-labelledby="discover-title">
            <div className="container">
                <div className={styles.layout}>
                    <div className={styles.artworkScene} aria-hidden="true">
                        <span className={`${styles.artworkLayer} ${styles.halo}`} />
                        <span className={styles.mascotGroup}>
                            <span className={`${styles.artworkLayer} ${styles.hair}`} />
                            <span className={`${styles.artworkLayer} ${styles.mascot}`} />
                        </span>
                        <span className={styles.phone} />
                        <span className={`${styles.piece} ${styles.ball28}`} />
                        <span className={`${styles.piece} ${styles.ball7}`} />
                        <span className={`${styles.piece} ${styles.topCoin}`} />
                        <span className={`${styles.piece} ${styles.rightCoin}`} />
                        <span className={`${styles.piece} ${styles.lowerCoin}`} />
                        <span className={`${styles.piece} ${styles.leftCoin}`} />
                        <span className={`${styles.piece} ${styles.crown}`} />
                        <span className={`${styles.piece} ${styles.ticket}`} />
                    </div>
                    <div className={styles.copy}>
                        <div className={styles.kicker}>
                            <span className={styles.kickerBadge}>
                                <span className={styles.kickerStar}><i className="ti ti-star-filled" aria-hidden="true" /></span>
                                <span className={styles.kickerText}>Why Choose <span className={styles.kickerLast}>Us?</span></span>
                            </span>
                        </div>
                        <h2 className={styles.title} id="discover-title">
                            Discover Why to Choose <em>Zio Lottery</em> for Online Lottery
                        </h2>
                        <p className={styles.intro}>
                            Our platform uses a transparent system designed to support fairness, security,
                            and reliability for everyone who plays.
                        </p>
                        <ul className={styles.features}>
                            {features.map(({ icon, title, description, href }) => (
                                <li key={title}>
                                    <Link className={`${styles.feature} ${boardStyles.animatedRimCard}`} href={href}>
                                        <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />
                                        <span className={styles.featureIcon}>
                                            {title === "Premium Lottery Platform" ? (
                                                <Image src="/images/discover-premium-lottery-icon.svg" alt="" width={48} height={48} />
                                            ) : title === "Secure Withdrawals" ? (
                                                <Image src="/images/discover-secure-icon.svg" alt="" width={48} height={48} />
                                            ) : (
                                                <i className={`ti ${icon}`} aria-hidden="true" />
                                            )}
                                        </span>
                                        <span className={styles.featureCopy}>
                                            <strong>{title}</strong>
                                            <span>{description}</span>
                                        </span>
                                        <span className={styles.arrow}><i className="ti ti-arrow-right" aria-hidden="true" /></span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                        <Link className={styles.readMore} href="/about-us">
                            Read More <i className="ti ti-arrow-right" aria-hidden="true" />
                        </Link>
                    </div>
                </div>
                <div className={`${styles.benefitsFrame} ${boardStyles.animatedRimCard}`}>
                    <ul className={styles.benefits}>
                        {benefits.map(([icon, label]) => (
                            <li key={label}>
                                {label === "Safe & Secure Transactions" ? (
                                    <Image src="/images/discover-secure-icon.svg" alt="" width={36} height={36} />
                                ) : (
                                    <i className={`ti ${icon}`} aria-hidden="true" />
                                )}
                                <span>{label}</span>
                            </li>
                        ))}
                    </ul>
                    <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />
                </div>
            </div>
        </section>
    );
}
