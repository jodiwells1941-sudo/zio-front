import OrderChatLink from "@/components/dashboard/p2p/OrderChatLink";
import styles from "./AppealedOrderNotice.module.css";

type Props = {
  tradeId: number;
  orderId: string;
  side: "buy" | "sell";
  submittedAt?: string | null;
  appeals?: readonly { created_at?: string | null }[] | null;
  note?: string | null;
};

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

export default function AppealedOrderNotice({ tradeId, orderId, side, submittedAt, appeals, note }: Props) {
  const isBuy = side === "buy";
  const recordedTime = Date.parse(submittedAt ?? "");
  const latestAppealTime = appeals?.reduce((latest, appeal) => {
    const created = Date.parse(appeal.created_at ?? "");
    return Number.isFinite(created) ? Math.max(latest, created) : latest;
  }, -Infinity);
  const submissionTime = Number.isFinite(recordedTime) ? recordedTime : latestAppealTime;
  const submitted = submissionTime !== undefined && Number.isFinite(submissionTime) ? new Date(submissionTime) : null;

  return (
    <section className={`bg-dark ${styles.notice} ${isBuy ? styles.buy : styles.sell}`} aria-label="Order appeal">
      <header className={styles.header}>
        <span className={styles.order}><i className="fa-solid fa-file-lines" aria-hidden="true" /> Order {orderId || `#${tradeId}`}</span>
        <span className={styles.side}><i className={`fa-solid ${isBuy ? "fa-cart-shopping" : "fa-coins"}`} aria-hidden="true" /> {isBuy ? "Buy" : "Sell"}</span>
        <span className={styles.review}><i className="fa-regular fa-clock" aria-hidden="true" /> In review</span>
        <OrderChatLink tradeId={tradeId} />
      </header>

      <div className={styles.hero} role="status">
        <span className={styles.icon}><i className="fa-solid fa-file-circle-check" aria-hidden="true" /></span>
        <div>
          <h2 className={styles.title}>Appeal Submitted <i className="fa-solid fa-circle-check" aria-hidden="true" /></h2>
          <p className={styles.subtitle}>The support team is reviewing this order.</p>
        </div>
      </div>

      <dl className={styles.details}>
        <div><i className="fa-solid fa-scale-balanced" aria-hidden="true" /><div><dt>Current status</dt><dd>Appealed</dd></div></div>
        <div>
          <i className="fa-regular fa-calendar" aria-hidden="true" />
          <div>
            <dt>Submitted</dt>
            <dd>{submitted ? <time dateTime={submitted.toISOString()}>{dateFormat.format(submitted)}</time> : "Unavailable"}</dd>
          </div>
        </div>
        <div><i className="fa-regular fa-clock" aria-hidden="true" /><div><dt>Expected resolution</dt><dd>Within 24 Hours</dd></div></div>
      </dl>

      <div className={styles.warning}>
        <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
        <div>
          <strong>Payment hold</strong>
          <p>Wait for admin instructions before sending money or releasing funds. Keep payment evidence in the order chat.</p>
        </div>
      </div>
      {note?.trim() && <p className={styles.note}>{note}</p>}
    </section>
  );
}
