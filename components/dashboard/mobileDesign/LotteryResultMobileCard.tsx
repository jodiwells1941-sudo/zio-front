import Link from "next/link";
import styles from "./dashboard.module.css";

export default function LotteryResultMobileCard() {
  return (
    <section className={styles.resultSection} aria-label="Lottery results">
      <div className={styles.resultCard}>
        <div className={styles.resultImage} aria-hidden="true">
          <span className={styles.resultBadge}><i className="fa-solid fa-trophy" /> Draw results</span>
        </div>
        <div className={styles.resultBottom}>
          <div className={styles.resultLeft}>
            <h3 className={styles.resultTitle}>Lottery Results</h3>
            <p>Find the winning numbers for recent draws.</p>
          </div>
          <Link className={styles.resultCta} href="/dashboard/lottery-result/">
            Check My Number <i className="fa-solid fa-arrow-right" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
