import Image from "next/image";
import Link from "next/link";
import lotteryArtwork from "@/public/images/banner/trending-lottery-artwork.webp";
import LotterySection from "./LotterySection";
import styles from "./LotteryTypes.module.css";

const highlights = [
    { icon: "ti-shield-check", label: "Verified", detail: "Lotteries" },
    { icon: "ti-bolt", label: "Instant", detail: "Purchase" },
    { icon: "ti-lock", label: "Secure", detail: "Payment" },
    { icon: "ti-headset", label: "24/7", detail: "Support" },
];

const LotteryTypesServer = () => {
    return (
        <section className={`compact-lottery-board ${styles.section}`} aria-labelledby="trending-lotteries-title">
            <header className={styles.banner}>
                <div className={`container ${styles.bannerContent}`}>
                    <div className={styles.titleGroup}>
                        <span className={styles.badge}>
                            <strong><i className="ti ti-flame" aria-hidden="true" /> Top</strong>
                            Lottery Picks
                        </span>
                        <h2 id="trending-lotteries-title" className={styles.title}>
                            Trending Lotteries With
                            <span className={styles.payout}>Big <em>Payout</em></span>
                        </h2>
                    </div>
                    <div className={styles.description}>
                        <p>Experience the excitement of playing the most popular lotteries worldwide, all in one place.</p>
                        <ul className={styles.highlights}>
                            {highlights.map(({ icon, label, detail }) => (
                                <li key={label}>
                                    <i className={`ti ${icon}`} aria-hidden="true" />
                                    <span>{label}<br />{detail}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <Image
                        src={lotteryArtwork}
                        alt=""
                        className={styles.artwork} data-home-float
                        sizes="(max-width: 575px) 240px, (max-width: 991px) 30vw, 26vw"
                    />
                </div>
            </header>
            <div className="container">
                <div className={styles.actions}>
                    <Link href="/lottery" className={styles.explore}>
                        Explore All <i className="ti ti-arrow-narrow-right" aria-hidden="true" />
                    </Link>
                </div>
                <LotterySection roundShow={4} embedded />
            </div>
        </section>
    );
};

export default LotteryTypesServer;
