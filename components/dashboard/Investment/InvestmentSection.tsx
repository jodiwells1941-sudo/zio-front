'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { investmentsApi } from '@/app/api/lottery';
import { useAuth } from '@/hooks/useAuth';
import InvestmentPlanCard, { type InvestmentPlan } from './InvestmentPlanCard';
import planStyles from '@/app/dashboard/investment/investment.module.css';
import styles from './InvestmentSection.module.css';
import InvestmentBenefits from './InvestmentBenefits';
import boardStyles from '@/components/containers/lottery/LotteryBoard.module.css';
import firstPortrait from '@/public/images/avatar/three.png';
import secondPortrait from '@/public/images/avatar/one.png';
import thirdPortrait from '@/public/images/avatar/two.png';

const calculatorPath = '/dashboard/investment/?tab=calculator#create-investment';

type SectionProps = {
  bannerSrc?: string;
  title: ReactNode;
  home?: boolean;
  description: string;
  wrapperClassName?: string;
  renderCards?: (cards: ReactNode) => ReactNode;
};

export default function InvestmentSection({ bannerSrc, title, description, home = false, wrapperClassName = 'investment-area', renderCards }: SectionProps) {
  const { isLoggedIn } = useAuth();
  const [plans, setPlans] = useState<InvestmentPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    investmentsApi(1)
      .then(response => {
        if (active) setPlans(response?.data?.data || []);
      })
      .catch(() => {
        if (active) setError('Investment packages are temporarily unavailable.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const payoutOptions = new Set(plans.map((plan) => plan.payout_frequency || 'fixed')).size;
  const calculatorHref = isLoggedIn ? calculatorPath : `/sign-in?redirect=${encodeURIComponent(calculatorPath)}`;

  const cards = (
        <div className={`${planStyles.planGrid} ${styles.grid}`} data-dashboard-card-track="investment">
          {plans.map(plan => {
            const destination = `/dashboard/investment/?plan=${plan.id}`;
            const href = isLoggedIn ? destination : `/sign-in?redirect=${encodeURIComponent(destination)}`;
            return <InvestmentPlanCard key={plan.id} plan={plan} href={href} animatedRim={home} />;
          })}
        </div>
  );

  return <section className={home ? `${styles.section} ${styles.home}` : styles.section}>
    {bannerSrc && <Image src={bannerSrc} alt="" width={1400} height={520} className={styles.banner} />}
    <div className={home ? `container ${wrapperClassName}` : wrapperClassName}>
      <div className={styles.heading}>
        {home && (
          <>
            <span className={styles.headerBadge}><i className="fa-solid fa-shield-halved" aria-hidden="true" /><span>Review<br /> Plan Terms</span></span>
            <span className={`${styles.headerBadge} ${styles.headerBadgeEnd}`}><i className="fa-solid fa-lock" aria-hidden="true" /><span>Account<br /> Access</span></span>
          </>
        )}
        <span className={styles.eyebrow}><i className="fa-solid fa-crown" aria-hidden="true" /> INVESTMENT PLANS</span>
        {home ? (
          <div className={styles.headline}><h2>{title}</h2></div>
        ) : <h2>{title}</h2>}
        <p>{description}</p>
      </div>
      {loading ? <p className={styles.state}>Loading investment packages…</p> : error ? <p className={styles.state} role="alert">{error}</p> : plans.length ? (
        <>
          {home ? (
            <>
              {renderCards ? renderCards(cards) : cards}
              <div className={`${styles.homeBenefits} ${boardStyles.animatedRimCard}`}>
                <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />
                <InvestmentBenefits />
              </div>
              <div className={styles.summaryBar}>
                <ul aria-label="Investment plan overview">
                  <li><span className={styles.planBadges} aria-hidden="true">
                    {[firstPortrait, secondPortrait, thirdPortrait].map((portrait) => (
                      <Image key={portrait.src} src={portrait} alt="" width={46} height={46} />
                    ))}
                  </span><span><strong>{plans.length}</strong><small>Active Plans</small></span></li>
                  <li><i className="fa-solid fa-users" aria-hidden="true" /><span><strong>{payoutOptions}</strong><small>Payout Schedules</small></span></li>
                  <li><i className="fa-solid fa-award" aria-hidden="true" /><span><strong>Plan Terms</strong><small>Review Before Investing</small></span></li>
                  <li><i className="fa-solid fa-headset" aria-hidden="true" /><span><strong>Customer</strong><small>Support</small></span></li>
                </ul>
                <Link className={styles.calculatorLink} href={calculatorHref}>
                  <i className="fa-solid fa-calculator" aria-hidden="true" /> Investment Calculator <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                </Link>
              </div>
            </>
          ) : (
            <>
              {renderCards ? renderCards(cards) : cards}
              <InvestmentBenefits />
            </>
          )}
        </>
      ) : <p className={styles.state}>No investment packages are available right now.</p>}
    </div>
  </section>;
}
