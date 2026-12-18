import Link from "next/link";
import styles from "./dashboard.module.css";

export default function ReferEarnMobileCard({ bgImageUrl = "/images/new/refer-bg.png" }: { bgImageUrl?: string }) {
  return (
    <section className={styles.referWrap}>
      <Link className={styles.mobileReferBanner} href="/dashboard/affiliate/" style={{ backgroundImage: `url("${bgImageUrl}")` }}>
        <div>
          <span className={styles.mobileReferLabel}><i className="fa-solid fa-gift" aria-hidden="true" /> Referral rewards</span>
          <h3>Refer &amp; earn bonus tickets</h3>
          <p>Earn one free ticket for every friend who completes signup.</p>
        </div>
        <span className={styles.mobileReferArrow}><i className="fa-solid fa-arrow-right" aria-hidden="true" /></span>
      </Link>
    </section>
  );
}
