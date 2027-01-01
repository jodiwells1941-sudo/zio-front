import styles from '@/app/dashboard/investment/investment.module.css';

const benefits = [
  ['fa-shield-halved', '100% Capital Return'],
  ['fa-infinity', 'Flexible Durations'],
  ['fa-coins', 'Multiple Payout Options'],
  ['fa-chart-simple', 'Stable & High Return'],
  ['fa-lock', 'Secure Investment'],
];

export default function InvestmentBenefits() {
  return (
    <ul className={styles.investmentBenefits} aria-label="Investment package benefits">
      {benefits.map(([icon, label]) => (
        <li key={label}>
          <i className={`fa-solid ${icon} ${styles.benefitIcon}`} aria-hidden="true" />
          <span>{label}</span>
        </li>
      ))}
    </ul>
  );
}
