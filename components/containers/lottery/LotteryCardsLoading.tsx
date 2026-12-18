import styles from './LotteryCardsLoading.module.css';

export default function LotteryCardsLoading({
  label,
  kind,
  gridClassName,
  itemClassName,
}: {
  label: string;
  kind: 'tickets' | 'winners' | 'results';
  gridClassName: string;
  itemClassName?: string;
}) {
  const lines = kind === 'winners' ? 10 : kind === 'results' ? 5 : 4;

  return (
    <div role="status" aria-busy="true">
      <span className="visually-hidden">{label}</span>
      <div className={gridClassName} aria-hidden="true">
        {[0, 1, 2].map((card) => (
          <div key={card} className={itemClassName}>
            <div className={styles.card}>
              <div className={styles.badges}><span /><span /></div>
              <div className={styles.logo} />
              <div className={styles.title} />
              <div className={styles.subtitle} />
              <div className={styles.banner} />
              <div className={styles.rows}>
                {Array.from({ length: lines }, (_, index) => <span key={index} />)}
              </div>
              <div className={styles.timer}>{[0, 1, 2, 3].map((unit) => <span key={unit} />)}</div>
              <div className={styles.action} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
