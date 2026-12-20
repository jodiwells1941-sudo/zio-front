import Link from "next/link";
import { Laurels } from "./lottery/WinnerShield";
import styles from "./WorkSection.module.css";

const steps = [
    { title: "Choose Lottery", description: "Pick your preferred game." },
    { title: "Buy Tickets", description: "Select numbers & purchase" },
    { title: "Win & Get Paid", description: "Check results & receive payout" },
];

const statistics = [
    ["ti-users", "15M+", "Total Players"],
    ["ti-trophy", "20M+", "Total Winners"],
    ["ti-coins", "5K+", "Total Payouts"],
    ["ti-ticket", "25M+", "Tickets Sold"],
    ["ti-calendar", "Live", "Lottery Rounds"],
];

export default function WorkSection() {
    return (
        <section id="how-it-works" className={styles.section} aria-labelledby="how-it-works-title">
            <div className={`container ${styles.content}`}>
                <ul className={styles.statistics} aria-label="Lottery statistics">
                    {statistics.map(([icon, value, label]) => (
                        <li key={label}>
                            <i className={`ti ${icon}`} aria-hidden="true" />
                            <strong>{value}</strong>
                            <span>{label}</span>
                        </li>
                    ))}
                </ul>
                <header className={styles.header}>
                    <span className={styles.badge}>
                        <i className="ti ti-stack-2" aria-hidden="true" /> Step by Step Process
                    </span>
                    <div className={styles.heading}>
                        <Laurels />
                        <h2 id="how-it-works-title">How It <em>Works</em></h2>
                        <Laurels right />
                    </div>
                    <p>Play your favorite lottery in 3 simple steps.</p>
                </header>
                <ol className={styles.steps}>
                    {steps.map(({ title, description }, index) => (
                        <li key={title}>
                            <div className={styles.artwork} aria-hidden="true">
                                <span>{index + 1}</span>
                            </div>
                            <h3>{title}</h3>
                            <p>{description}</p>
                        </li>
                    ))}
                </ol>
                <div className={styles.footer}>
                    <Link href="/dashboard/wallet">
                        <i className="fa-solid fa-wallet" aria-hidden="true" /> Multiple Payment Methods
                    </Link>
                    <ul className={styles.networks} aria-label="Available wallet networks">
                        <li><i className="ti ti-currency-dollar" aria-hidden="true" /> USDT <small>TRC20</small></li>
                        <li><i className="ti ti-currency-dollar" aria-hidden="true" /> USDT <small>ERC20</small></li>
                    </ul>
                    <span className={styles.responsibility}><i className="fa-solid fa-shield" aria-hidden="true" /> Play Responsibly <strong className={styles.ageBadge}>18+</strong></span>
                </div>
            </div>
        </section>
    );
}
