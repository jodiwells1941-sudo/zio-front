import Image from "next/image";
import Link from "next/link";
import artwork from "@/public/images/banner/discover-lottery-mascot.webp";
import styles from "./Discover.module.css";

const features = [
    {
        icon: "ti-device-gamepad-2",
        title: "Online Lottery Platform",
        description: "Play online with a platform designed for fair, transparent, and reliable lottery draws.",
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
                    <Image
                        className={styles.artwork} data-home-float
                        src={artwork}
                        alt=""
                        sizes="(max-width: 767px) 86vw, (max-width: 1399px) 45vw, 620px"
                    />
                    <div className={styles.copy}>
                        <div className={styles.kicker}>
                            <span><i className="ti ti-star-filled" aria-hidden="true" /> Why Choose Us?</span>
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
                                    <Link className={styles.feature} href={href}>
                                        <span className={styles.featureIcon}><i className={`ti ${icon}`} aria-hidden="true" /></span>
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
                <ul className={styles.benefits}>
                    {benefits.map(([icon, label]) => (
                        <li key={label}><i className={`ti ${icon}`} aria-hidden="true" /><span>{label}</span></li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
