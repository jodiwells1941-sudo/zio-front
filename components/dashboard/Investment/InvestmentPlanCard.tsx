'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useId, type CSSProperties } from 'react';
import { Laurels } from '@/components/containers/lottery/WinnerShield';
import boardStyles from '@/components/containers/lottery/LotteryBoard.module.css';
import styles from '@/app/dashboard/investment/investment.module.css';

export type InvestmentPlan = {
  id: number;
  name: string;
  short_description?: string | null;
  icon_key?: string | null;
  icon_image_url?: string | null;
  card_image_url?: string | null;
  theme_color?: string | null;
  theme_opacity?: number | null;
  duration: number;
  investment_amount: number | string;
  return_amount: number | string;
  payout_frequency?: string;
  profit_rate?: number | string | null;
  min_amount?: number | string | null;
  max_amount?: number | string | null;
  duration_options?: number[] | null;
  duration_rates?: { duration_days: number; total_profit_rate: number | string }[] | null;
};

const money = (value: number | string | null | undefined) => `$${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const periodDays = (frequency?: string) => ({ daily: 1, weekly: 7, monthly: 30 }[frequency || ''] || 0);
const periodName = (frequency?: string) => ({ daily: 'day', weekly: 'week', monthly: 'month' }[frequency || ''] || 'term');
const payoutLabel = (frequency?: string) => ({ daily: 'Every day', weekly: 'Every 7 days', monthly: 'Every 30 days' }[frequency || ''] || 'At maturity');
const yearlyPeriods: Record<string, number> = { daily: 365, weekly: 52, monthly: 12 };
const planIcons: Record<string, string> = {
  crown: 'fa-crown',
  daily: 'fa-calendar-day',
  weekly: 'fa-calendar-week',
  monthly: 'fa-calendar-days',
  coins: 'fa-coins',
  growth: 'fa-chart-line',
  shield: 'fa-shield-halved',
  gem: 'fa-gem',
};
const planDays = (plan: InvestmentPlan) => plan.duration_rates?.length ? plan.duration_rates.map(row => Number(row.duration_days)) : plan.profit_rate != null && plan.duration_options?.length ? plan.duration_options.map(Number) : [Number(plan.duration)];
const totalRate = (plan: InvestmentPlan) => {
  if (plan.duration_rates?.length) return Math.max(...plan.duration_rates.map(row => Number(row.total_profit_rate)));
  if (plan.profit_rate != null) {
    const period = periodDays(plan.payout_frequency);
    return Number(plan.profit_rate) * (period ? Math.ceil(Math.max(...planDays(plan)) / period) : 1);
  }
  const principal = Number(plan.investment_amount);
  return principal > 0 ? (Number(plan.return_amount) - principal) / principal * 100 : 0;
};
const paymentRate = (plan: InvestmentPlan) => {
  const period = periodDays(plan.payout_frequency);
  if (!period) return totalRate(plan);
  if (plan.duration_rates?.length) {
    const best = plan.duration_rates.reduce((current, row) => Number(row.total_profit_rate) > Number(current.total_profit_rate) ? row : current);
    return Number(best.total_profit_rate) / Math.ceil(Number(best.duration_days) / period);
  }
  if (plan.profit_rate != null) return Number(plan.profit_rate);
  return totalRate(plan) / Math.ceil(Number(plan.duration) / period);
};

type Props = {
  plan: InvestmentPlan;
  selected?: boolean;
  onSelect?: () => void;
  href?: string;
  compact?: boolean;
  animatedRim?: boolean;
};

export default function InvestmentPlanCard({ plan, selected = false, onSelect, href, compact = false, animatedRim = false }: Props) {
  const ribbonGradient = useId();
  const frequency = plan.payout_frequency || 'fixed';
  const rate = totalRate(plan);
  const perPaymentRate = paymentRate(plan);
  const annualRate = yearlyPeriods[frequency] ? perPaymentRate * yearlyPeriods[frequency] : null;
  const availableDays = planDays(plan).filter(Number.isFinite).sort((a, b) => a - b);
  const action = <>{selected ? 'Selected plan' : 'Invest Now'} <i className={`fa-solid ${selected ? 'fa-check' : 'fa-arrow-right'}`} aria-hidden="true" /></>;

  const color = plan.theme_color;
  const opacity = Math.min(100, Math.max(0, plan.theme_opacity ?? 100)) / 100;
  const theme = {
    '--plan-opacity': opacity,
    '--animated-rim-color': 'var(--plan-accent)',
    ...(color && /^#[0-9a-f]{6}$/i.test(color) ? {
    '--plan-accent': color,
    '--plan-line': `color-mix(in srgb, ${color} 55%, #24303a)`,
    '--plan-tint': `color-mix(in srgb, ${color} 22%, transparent)`,
    } : {}),
  } as CSSProperties;

  return <article style={theme} className={`${styles.plan} ${styles[`plan_${frequency}`] || ''} ${selected ? styles.selectedPlan : ''} ${compact ? styles.planCompact : ''} ${animatedRim ? `${styles.rimOnly} ${boardStyles.animatedRimCard}` : ''}`}>
    {animatedRim && <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />}
    <div className={styles.planCardKicker}><span>Investment Plan</span></div>
    {(frequency === 'fixed' || frequency === 'daily') && (
      <span className={styles.planRibbon}>
        <svg viewBox="0 0 160 85" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id={ribbonGradient} x2=".25" y2="1">
              <stop stopColor="#fff8b8" />
              <stop offset=".48" stopColor="#ffce42" />
              <stop offset="1" stopColor="#d98a0b" />
            </linearGradient>
          </defs>
          <path d="M139 3Q151 0 158 10L144 11Z" fill="#9a5c0d" />
          <path d="M5 83Q3 52 12 40Q23 26 60 18L135 2Q148 0 154 8Q145 8 141 23Q139 35 127 38L51 54Q18 63 5 83Z"
            fill={`url(#${ribbonGradient})`} stroke="#ffe9a0" strokeWidth="1.2" />
        </svg>
        <span><i className="fa-solid fa-star" aria-hidden="true" />
          {frequency === 'fixed' ? 'Most Stable' : 'Popular'}
        </span>
      </span>
    )}
    <span className={styles.planIcon}>
      <svg className={styles.planIconFrame} viewBox="0 0 68 62" aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id={`${ribbonGradient}-badge`} cx=".46" cy=".16" r=".83">
            <stop stopColor="var(--badge-fill)" />
            <stop offset=".54" stopColor="var(--badge-base)" />
            <stop offset="1" stopColor="var(--badge-base)" />
          </radialGradient>
        </defs>
        <path
          d="M29 4Q34 1 39 4L59 16Q64 19 64 25V39Q64 45 59 48L39 59Q34 62 29 59L9 48Q4 45 4 39V25Q4 19 9 16Z"
          fill={`url(#${ribbonGradient}-badge)`}
          stroke="var(--badge-rim)"
          strokeWidth="2"
        />
      </svg>
      {plan.icon_image_url ? (
        <Image src={plan.icon_image_url} alt="" width={43} height={40} unoptimized />
      ) : (
        <>
        <i className={`fa-solid ${planIcons[plan.icon_key || ''] || (frequency === 'fixed' ? 'fa-crown' : 'fa-calendar-days')}`} aria-hidden="true" />
          {(planIcons[plan.icon_key || ''] || '').startsWith('fa-calendar') && (
            <i className={`fa-solid fa-coins ${styles.badgeCoins}`} aria-hidden="true" />
          )}
        </>
      )}
    </span>
    <h3>{plan.name}</h3>
    <p className={styles.planDescription}>{plan.short_description || (frequency === 'fixed' ? 'One Time Return' : `Profit ${payoutLabel(frequency).toLowerCase()}`)}</p>
    {plan.card_image_url && (
      <div className={styles.planArt} aria-hidden="true">
        <Image src={plan.card_image_url} alt="" width={180} height={92} unoptimized />
      </div>
    )}
    <div className={styles.planRate}><Laurels /><small>Up to</small> <strong>{Number.isFinite(rate) ? `${rate.toFixed(2)}%` : '—'}</strong> <span>Profit</span><Laurels right /></div>
    
    <div className={`${styles.planHighlights} gap-2 mt-2`}>
      <div className={styles.planHighlightRow}><span className={styles.planHighlightIcon}><i className="fa-solid fa-chart-simple" aria-hidden="true" /></span><span className={styles.planHighlightLabel}>Profit Rate</span><strong className={styles.planHighlightValue}>{Number.isFinite(perPaymentRate) ? `${perPaymentRate.toFixed(2)}% / ${frequency === 'fixed' ? 'One Time' : periodName(frequency)}` : '—'}</strong></div>
      {annualRate !== null && Number.isFinite(annualRate) && <div className={`${styles.planHighlightRow} ${styles.planAnnual}`}><span className={styles.planHighlightIcon}><i className="fa-solid fa-coins" aria-hidden="true" /></span><span className={styles.planHighlightLabel}>Estimated Yearly Profit</span><strong className={styles.planHighlightValue}>≈ {annualRate.toFixed(2)}%</strong></div>}
      <div className={styles.planHighlightRow}><span className={styles.planHighlightIcon}><i className="fa-regular fa-calendar-days" aria-hidden="true" /></span><span className={styles.planHighlightLabel}>Duration</span><strong className={styles.planHighlightValue}>{availableDays.length ? `${availableDays[0]}${availableDays.length > 1 ? ` – ${availableDays[availableDays.length - 1]}` : ''} Days` : '—'}</strong></div>
      <div className={styles.planHighlightRow}><span className={styles.planHighlightIcon}><i className="fa-solid fa-wallet" aria-hidden="true" /></span><span className={styles.planHighlightLabel}>Payout</span><strong className={styles.planHighlightValue}>{frequency === 'fixed' ? 'One Time' : payoutLabel(frequency)}</strong></div>
      <div className={styles.planHighlightRow}><span className={styles.planHighlightIcon}><i className="fa-solid fa-arrows-rotate" aria-hidden="true" /></span><span className={styles.planHighlightLabel}>{frequency === 'fixed' ? 'Total Payment' : 'Total Payment (Yearly)'}</span><strong className={styles.planHighlightValue}>{yearlyPeriods[frequency] ? `${yearlyPeriods[frequency]} Times` : '1 Time'}</strong></div>
      <div className={styles.planHighlightRow}><span className={styles.planHighlightIcon}><i className="fa-solid fa-layer-group" aria-hidden="true" /></span><span className={styles.planHighlightLabel}>Capital Return</span><strong className={styles.planHighlightValue}>100% Return</strong></div>
      <div className={`${styles.planHighlightRow} ${styles.planRange}`}><span className={styles.planHighlightIcon}><i className="fa-solid fa-shield-halved" aria-hidden="true" /></span><span className={styles.planHighlightLabel}>Investment</span><strong className={`${styles.planHighlightValue} ${styles.planRangeAmounts}`}><span className={styles.planRangeMin}>Min: <b>{money(plan.min_amount ?? plan.investment_amount)}</b></span><span className={styles.planRangeMax}>Max: <b>{money(plan.max_amount ?? plan.investment_amount)}</b></span></strong></div>
    </div>
    {href ? <Link className={styles.planSelect} href={href} aria-label={`Select ${plan.name} investment plan`}>{action}</Link> : <button type="button" className={styles.planSelect} onClick={onSelect} aria-label={selected ? `${plan.name} selected` : `Select ${plan.name} investment plan`}>{action}</button>}
  </article>;
}
