import Image from "next/image";
import Link from "next/link";
import artwork from "@/public/images/banner/home-top-rated-artwork.webp";
import styles from "./HomeAboutSection.module.css";

const benefits = [
    {
        icon: "ti-device-gamepad-2",
        title: "Guaranteed Fair Play",
        description: "We prioritize fair gameplay with verified lottery draws.",
    },
    {
        icon: "ti-shield-check",
        title: "Instant Secure Payouts",
        description: "Enjoy quick, secure payouts with peace of mind.",
    },
];

const checklist = [
    "Risk Management Consulting",
    "Customer Relationship",
    "Leadership Development",
    "Supply Chain Optimization",
];

export default function HomeAboutSection() {
    return (
        <section className={styles.section} aria-labelledby="home-top-rated-title">
            <div className={`container ${styles.layout}`}>
                <div className={styles.copy}>
                    <p className={styles.badge}>
                        <i className="ti ti-shield-check" aria-hidden="true" />
                        <strong>Trusted,</strong> by Thousands of Winners
                    </p>
                    <h2 className={styles.title} id="home-top-rated-title">
                        Join the Top-rated Lottery, <em>Play Here</em>
                    </h2>
                    <p className={styles.intro}>
                        We go beyond simply offering lottery games. We provide a trusted, secure
                        environment where millions of players come to enjoy.
                    </p>
                    <ul className={styles.benefits}>
                        {benefits.map(({ icon, title, description }) => (
                            <li key={title}>
                                <span className={styles.icon}><i className={`ti ${icon}`} aria-hidden="true" /></span>
                                <div>
                                    <h3>{title}</h3>
                                    <p>{description}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                    <ul className={styles.checklist}>
                        {checklist.map((item) => (
                            <li key={item}><i className="ti ti-check" aria-hidden="true" />{item}</li>
                        ))}
                    </ul>
                    <div className={styles.actions}>
                        <Link href="/lottery" className={styles.primary}>
                            Play Lottery <i className="ti ti-arrow-right" aria-hidden="true" />
                        </Link>
                        <Link href="#how-it-works" className={styles.secondary}>
                            <i className="ti ti-player-play" aria-hidden="true" /> How It Works
                        </Link>
                    </div>
                </div>
                <Image className={styles.artwork} data-home-float src={artwork} alt="" sizes="(max-width: 767px) 92vw, (max-width: 1399px) 48vw, 680px" />
            </div>
        </section>
    );
}
