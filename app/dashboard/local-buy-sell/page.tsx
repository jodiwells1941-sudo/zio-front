'use client';
import RiskNoticeDialog from "@/components/dashboard/p2p/RiskNoticeDialog";
import closeStyles from "@/components/dashboard/LocalDialogClose.module.css";
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import countryList from 'react-select-country-list';
import { toast } from 'react-toastify';
import { getLocalAds, getLocalCurrencyRates, LocalAdsParams, P2pAdsData } from '@/app/api/p2padsapi';
import { currencyOptions as getPaymentCurrencies, sellMethodsByCurrency } from '@/app/api/common';
import { getLocalBonusFeesSettings as getBonusFeesSettings } from '@/app/api/localBonusFees';
import { calculateLocalBuyBonus, type LocalBonusTier } from '@/app/api/localBonusFees';
import { CurrencyOption, SellMethodOption } from '@/types/P2PProfileTypes';
import LocalBuyModal from './localBuyModal';
import LocalSellModal from './localSellModal';
import RecentRequestsCard from './RecentRequestsCard';
import RequestHistoryCard from './RequestHistoryCard';
import './localBuySell.css';
// import Link from 'next/link';
import QuickBuyModal from './create-ad/QuickBuyModal';
import QuickSellModal from './create-ad/QuickSellModal';
import PaymentMethodIcon from './PaymentMethodIcon';
import CurrencyMark from './CurrencyMark';
import { getTradeEcho } from '@/utils/tradeEcho';
import { useLocalMarketplacePresence } from '@/components/dashboard/LocalMarketplacePresence';

/* ───────────────── Static data ───────────────── */
const CURRENCIES = [
  { code: 'USD', name: 'US Dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'BDT', name: 'Bangladeshi Taka' },
  { code: 'INR', name: 'Indian Rupee' },
  { code: 'PKR', name: 'Pakistani Rupee' },
  { code: 'AUD', name: 'Australian Dollar' },
  { code: 'CAD', name: 'Canadian Dollar' },
  { code: 'JPY', name: 'Japanese Yen' },
  { code: 'CNY', name: 'Chinese Yuan' },
  { code: 'CHF', name: 'Swiss Franc' },
];

const COUNTRY_CUR: Record<string, string> = {
  BD: 'BDT', IN: 'INR', PK: 'PKR', US: 'USD', GB: 'GBP', AU: 'AUD', CA: 'CAD', JP: 'JPY', CN: 'CNY', CH: 'CHF',
  ...Object.fromEntries(
    ['AT','BE','CY','EE','FI','FR','DE','GR','IE','IT','LV','LT','LU','MT','NL','PT','SK','SI','ES','HR'].map(c => [c, 'EUR'])
  ),
};
const CUR_HOME: Record<string, string> = { BDT: 'BD', INR: 'IN', PKR: 'PK', USD: 'US', GBP: 'GB', AUD: 'AU', CAD: 'CA', JPY: 'JP', CNY: 'CN', CHF: 'CH', EUR: '' };

/* ── localStorage keys ── */
const LS_FIAT_KEY    = 'lbs_filter_fiat';
const LS_COUNTRY_KEY = 'lbs_filter_country';

type Option = { label: string; value: string };
type Kind = 'buy' | 'sell';
type OfferView = Kind | 'all';
type MobileFilterSection = 'amount' | 'payment';
const API_TYPE: Record<Kind, 'buy' | 'sell'> = { buy: 'buy', sell: 'sell' };

type Bucket = {
  items: P2pAdsData[];
  page: number;
  last: number;
  total: number;
  from: number;
  to: number;
  loading: boolean;
  updated: string;
};
const EMPTY: Bucket = { items: [], page: 1, last: 1, total: 0, from: 0, to: 0, loading: false, updated: '' };

const n2 = (v: number | string, d = 2) => {
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '-';
};
const apiMsg = (e: any, fb: string) => e?.response?.data?.message ?? e?.message ?? fb;
const clock = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function useDebounced<T>(value: T, ms: number): [T, () => void] {
  const [v, setV] = useState(value);
  const key = JSON.stringify(value);
  const latest = useRef(value);
  latest.current = value;
  useEffect(() => {
    const t = setTimeout(() => setV(latest.current), ms);
    return () => clearTimeout(t);
  }, [key, ms]);
  return [v, () => setV(latest.current)];
}

/* ───────────────── Icons ───────────────── */
const Flag = ({ cc, size = 20 }: { cc: string; size?: number }) => (
  <img className="lbs-flag" src={`https://flagcdn.com/w40/${cc.toLowerCase()}.png`} srcSet={`https://flagcdn.com/w80/${cc.toLowerCase()}.png 2x`} width={size} height={size} alt="" loading="lazy" />
);
const Chevron = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="#ffffff" xmlns="http://www.w3.org/2000/svg">
  <path d="M6 9h12l-6 7z" />
</svg>
);
const CartIcon = ({ size = 22 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6" /></svg>
);
const DownloadIcon = ({ size = 22 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
);
const SearchIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.5" y2="16.5" /></svg>
);
const RefreshIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7" /><polyline points="21 3 21 9 15 9" /></svg>
);

/* ───────────────── Row ───────────────── */
function Row({
  ad,
  kind,
  currency,
  bonusTiers,
  feePercent,
  onTrade,
  onlineUserIds,
}: {
  ad: P2pAdsData;
  kind: Kind;
  currency: string;
  bonusTiers: LocalBonusTier[];
  feePercent: number;
  onTrade: (ad: P2pAdsData, kind: Kind) => void;
  onlineUserIds: ReadonlySet<number>;
}) {
  const method = ad.payment_method?.sell_method?.name ?? '—';

  const marketPrice = Number(ad.market_price);
  const advertisedFiatAmount = Number(ad.advertised_fiat_amount ?? (Number(ad.total_amount) * Number(ad.fixed_price)));
  const visitorUsdAmount = marketPrice > 0 ? advertisedFiatAmount / marketPrice : 0;
  const isBuy = kind === 'buy';
  const bonus = calculateLocalBuyBonus(Math.round(visitorUsdAmount * 10000) / 10000, bonusTiers);
  const bonusFee = isBuy ? bonus.amount : visitorUsdAmount * feePercent / 100;
  const iconImage = ad.payment_method?.sell_method?.icon_url ?? ad.payment_method?.sell_method?.icon_image;
  // When the presence channel is ready, its membership is authoritative and
  // lets an advertiser disappear immediately on a `leaving` event. If the
  // websocket is unavailable, fall back to the REST snapshot from allAds.
  const isOnline = onlineUserIds.size > 0
    ? onlineUserIds.has(Number(ad.user_id))
    : ad.is_online === true;

  return (
    <>
      <div className="lbs-row bg-navy-blue border-warning rounded-3 mx-1 lbs-desktop-offer-row buy-sell-row">
        <div className="lbs-cell lbs-cell--amount" data-label={`Amount ${currency}`}>
          <span className={`lbs-pill lbs-pill--${kind}`}>
            <div className="text-dark-icon-color">
              <CurrencyMark currency={currency} />
            </div>
            {n2(advertisedFiatAmount, 0)}
          </span>
        </div>
        <div className="lbs-cell lbs-cell--price" data-label={`${ad.market_price_label ?? 'Market Price'} ${currency}`}>
          <CurrencyMark currency={currency} />
          {n2(marketPrice)}
        </div>
        <div className="lbs-cell lbs-cell--avail" data-label="USD Amount">
          <CurrencyMark currency="USD" />
          <b>{n2(visitorUsdAmount)}</b>
        </div>
        <div className="lbs-cell lbs-cell--bonus" data-label={`${isBuy ? 'Bonus' : 'Fee'} (USD)`}>
          <span className={`lbs-bonus-value ${isBuy ? 'lbs-bonus-pos' : 'lbs-bonus-neg'}`}>
            <span className={`${isBuy ? 'lbs-bonus-pos' : 'lbs-bonus-neg'}`}>
              {isBuy ? '+' : '-'} <span className={`${isBuy ? 'text-success' : 'text-danger'} fs-12 fw-bold`}>$</span>{n2(Math.abs(bonusFee), 2)} {(isBuy ? bonus.percent != null : feePercent > 0) && <small className="lbs-bonus-pct">({Number(isBuy ? bonus.percent : feePercent).toLocaleString('en-US', { maximumFractionDigits: 2 })}%)</small>}
            </span>
          </span>
        </div>
        <div className="lbs-cell lbs-cell--time text-white fw-bold text-lowercase" data-label="Tibe185dme (Min)">{ad.payment_time_limit}{'m'}</div>
        <div className="lbs-cell lbs-cell--methods mx-auto" data-label="Payment Method">
          <PaymentMethodIcon methodName={method} iconImage={iconImage} size={30} className="lbs-mico" />
        </div>
        <div className="lbs-cell lbs-cell--action w-100" data-label="Action">
          <button
              type="button"
              className={`lbs-trade-btn animate-ping-button w-100 lbs-trade-btn--${kind}`}
              onClick={() => onTrade(ad, kind)}
          >
              <span className='ps-1 fw-bold'>{kind === 'buy' ? 'Buy' : 'Sell'}</span>
              <span
                className={`ping-indicator ${isOnline ? 'is-online' : 'is-offline'}`}
                title={isOnline ? 'Advertiser is online' : 'Advertiser is offline'}
                aria-label={isOnline ? 'Advertiser is online' : 'Advertiser is offline'}
              >
                {isOnline && <span className="ping-ring"></span>}
                <span className="ping-dot"></span>
              </span>
          </button>
      </div>
      </div>
      <article className={`bg-navy-blue lbs-mobile-offer lbs-mobile-offer--${kind}`}>
        <header className="lbs-mobile-offer-head">
          <span className="lbs-mobile-avatar" aria-hidden="true">
            <i className={`fa-solid ${isBuy ? 'fa-user' : 'fa-user-tag'}`} />
          </span>
          <div className="lbs-mobile-creator" aria-label="Demo profile details">
            <div>
              <h2 className='fs-4'>
                <strong>
                  <CurrencyMark currency={currency} />
                  {n2(advertisedFiatAmount, 0)}
                </strong>
              </h2>
              <span className="lbs-mobile-rating">
                <i className="fa-solid fa-star" aria-hidden="true" />
                4.9 <small>(320)</small>
              </span>
            </div>

            <div>
              <span className={`lbs-mobile-online me-1 ${isOnline ? 'is-online' : 'is-offline'}`}>
                <i aria-hidden="true" />
                {isOnline ? 'Online' : 'Offline'}
              </span>
              <span className="lbs-panel-benefit lbs-panel-benefit--blue rounded-5 py-1"><i className="fa-solid fa-shield-halved" aria-hidden="true" />Verified</span>
            </div>
          </div>
        </header>
        <div className="lbs-mobile-offer-stats">
          <div className="lbs-mobile-stat">
            <span>Amount ({currency})</span>
            <strong className={`lbs-mobile-amount lbs-mobile-amount--${kind}`}>
              <span className='text-dark-icon-color'><CurrencyMark currency={currency} /></span>
              {n2(advertisedFiatAmount, 0)}
            </strong>
          </div>
          <div className="lbs-mobile-stat">
            <span>{ad.market_price_label ?? 'Market Price'} ({currency})</span>
            <strong><CurrencyMark currency={currency} />{n2(marketPrice)}</strong>
          </div>
          <div className="lbs-mobile-stat">
            <span>{isBuy ? 'You Get (USD)' : 'USD Amount'}</span>
            <strong><CurrencyMark currency="USD" />{n2(visitorUsdAmount)}</strong>
          </div>
          <div className="lbs-mobile-stat">
            <span className={isBuy ? 'lbs-bonus-label--buy' : 'lbs-bonus-label--sell'}>{isBuy ? 'Bonus' : 'Fee'}</span>
            <strong className={isBuy ? 'lbs-bonus-pos' : 'lbs-bonus-neg'}>
              <CurrencyMark currency="USD" />{isBuy ? '+' : '-'}{n2(Math.abs(bonusFee), 2)}
            </strong>
          </div>
        </div>
        <footer className="lbs-mobile-offer-footer">
          <div className="lbs-mobile-method" aria-label={`Payment method: ${method}`}>
            <PaymentMethodIcon methodName={method} iconImage={iconImage} size={28} className="lbs-mico" />
            <span>{method}</span>
          </div>
          <span className={`lbs-mobile-time lbs-mobile-time--${kind}`}>
            <i className="fa-regular fa-clock" aria-hidden="true" />
            {ad.payment_time_limit} min
          </span>
          <button type="button" className={`lbs-mobile-trade lbs-mobile-trade--${kind}`} onClick={() => onTrade(ad, kind)}>
            {kind === 'buy' ? <CartIcon size={16} /> : <DownloadIcon size={16} />}
            {kind === 'buy' ? 'Buy Now' : 'Sell Now'}
          </button>
        </footer>
      </article>
    </>
  );
}

/* ───────────────── Panel ───────────────── */
function Panel({
  kind,
  b,
  cur,
  bonusTiers,
  feePercent,
  onRefresh,
  onTrade,
  onlineUserIds,
  onOpenFilters,
  filtersOpen,
  hasActiveFilters,
  sentinelRef,
  mobileActive,
  offerTotals,
  onCurrencyChange,
  onSelectKind,
  amountFilterValue,
  paymentFilterValue,
}: {
  kind: Kind;
  b: Bucket;
  cur: string;
  bonusTiers: LocalBonusTier[];
  feePercent: number;
  onRefresh: () => void;
  onTrade: (ad: P2pAdsData, kind: Kind) => void;
  onlineUserIds: ReadonlySet<number>;
  onOpenFilters: (section: MobileFilterSection) => void;
  filtersOpen: boolean;
  hasActiveFilters: boolean;
  sentinelRef?: (el: HTMLDivElement | null) => void;
  mobileActive: boolean;
  offerTotals: Record<Kind, number>;
  onCurrencyChange: (currency: string) => void;
  onSelectKind: (kind: Kind) => void;
  amountFilterValue: string;
  paymentFilterValue: string;
}) {
  const buy = kind === 'buy';

  return (
    <section id={`lbs-panel-${kind}`} className={`lbs-panel lbs-panel--${kind}${mobileActive ? ' is-mobile-active' : ''}`}>
      <header className="lbs-panel-head">
        <div className="lbs-panel-copy">
          <div className="lbs-panel-title">
            <h3>{buy ? 'Buy' : 'Sell'} <span>USD</span></h3>
            <p>{buy ? 'Safe · Fast · Trusted Sellers' : 'Fast · Secure · Best Buyers'}</p>
          </div>
          <div className="lbs-panel-benefits" aria-label={buy ? 'Buy offer benefits' : 'Sell offer benefits'}>
            {buy ? (
              <span className="lbs-panel-benefit lbs-panel-benefit--gold"><i className="fa-solid fa-crown" aria-hidden="true" />Best Rate</span>
            ) : (
              <span className="lbs-panel-benefit lbs-panel-benefit--red"><i className="fa-solid fa-fire" aria-hidden="true" />High Demand</span>
            )}
            <span className="lbs-panel-benefit lbs-panel-benefit--gold"><i className="fa-solid fa-bolt" aria-hidden="true" />Instant</span>
            <span className="lbs-panel-benefit lbs-panel-benefit--blue"><i className="fa-solid fa-shield-halved" aria-hidden="true" />Verified</span>
            <span className="lbs-panel-benefit lbs-panel-benefit--blue"><i className="fa-solid fa-users" aria-hidden="true" /><span className='text-warning fs-10 mt-1'>{b.total}</span> Offers</span>
          </div>
        </div>
        <div className="lbs-panel-art" aria-hidden="true">
          <span className={`lbs-panel-art-coin lbs-panel-art-coin--${buy ? 'buy' : 'sell'}`}>$</span>
          <span className={`lbs-panel-art-token lbs-panel-art-token--${buy ? 'buy' : 'sell'}`}>$</span>
          <span className="lbs-panel-art-action">
            {buy ? <CartIcon size={29} /> : <svg viewBox="0 0 32 32" width="31" height="31" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 25 14 16l6 5L28 9" /><path d="M19 9h9v9" /></svg>}
          </span>
          <span className="lbs-panel-art-spark">✦</span>
        </div>
        <div className="lbs-panel-meta">
          <span className="lbs-panel-benefit lbs-panel-benefit--green d-md-none"><i className="fa-solid fa-users" aria-hidden="true" /><span className='text-warning'>{b.total}</span> Offers</span>

          <b>Refresh</b>
          <button
            type="button"
            className={`lbs-refresh ${b.loading ? 'is-spinning' : ''}`}
            onClick={onRefresh}
            disabled={b.loading}
            aria-label={`Refresh ${buy ? 'buy' : 'sell'} offers`}
          >
            <RefreshIcon />
          </button>
        </div>
      </header>

      <div className="lbs-mobile-market-controls mb-0 mt-2">
        <div
          className={`lbs-mobile-list-tabs${mobileActive ? ' is-buy-active' : ' is-sell-active'}`}
          role="tablist"
          aria-label="Buy and sell offers"
        >
          {(['buy', 'sell'] as const).map(listKind => {
            const isSelected = mobileActive === (kind === listKind);
            return (
              <button
                key={listKind}
                type="button"
                role="tab"
                id={`lbs-mobile-tab-${listKind}`}
                aria-selected={isSelected}
                aria-controls={`lbs-panel-${listKind}`}
                className={`lbs-mobile-list-tab lbs-mobile-list-tab--${listKind}${isSelected ? ' is-active' : ''}`}
                onClick={() => onSelectKind(listKind)}
              >
                {listKind === 'buy' ? <CartIcon size={16} /> : <DownloadIcon size={16} />}
                <span className="lbs-mobile-tab-label">{listKind === 'buy' ? 'Buy List' : 'Sell List'}</span>
                <span className="lbs-mobile-tab-count">{offerTotals[listKind]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="lbs-mobile-filter-bar" aria-label="Offer filters">
        <div className="lbs-topbar-select lbs-mobile-currency-select bg-transparent border-0">
          <span className="lbs-topbar-icon lbs-topbar-icon--usdt">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="#fff" aria-hidden="true">
              <path d="M12 2 2 12l10 10 10-10L12 2zm-1.5 6.5h-3V7h7.5v1.5h-3V15h-1.5V8.5z" />
            </svg>
          </span>
          <select
            className="lbs-topbar-select-input bg-transparent w-0"
            value={cur}
            onChange={event => onCurrencyChange(event.target.value)}
            aria-label="Select currency"
          >
            <option value="">Currency</option>
            {CURRENCIES.map(currency => (
              <option key={currency.code} value={currency.code}>{currency.code}</option>
            ))}
          </select>
          <span className="lbs-topbar-chev"><Chevron /></span>
        </div>
        <button
          type="button"
          className={`bg-transparent border-0 fw-bold lbs-mobile-filter-value${amountFilterValue ? ' has-value' : ''}`}
          aria-haspopup="dialog"
          aria-expanded={filtersOpen}
          aria-controls="lbs-filter-controls"
          onClick={() => onOpenFilters('amount')}
        >
          <span>{amountFilterValue || 'Amount'}</span>
          <span className='fs-6'><Chevron /></span>
        </button>
        <button
          type="button"
          className={`bg-transparent border-0 fw-bold lbs-mobile-filter-value${paymentFilterValue ? ' has-value' : ''}`}
          aria-haspopup="dialog"
          aria-expanded={filtersOpen}
          aria-controls="lbs-filter-controls"
          onClick={() => onOpenFilters('payment')}
        >
          <span>{paymentFilterValue || 'Payment'}</span>
          <span className='fs-6'><Chevron /></span>
        </button>
      </div>
      <span className='border-span'></span>

      <div className="lbs-scroll">
        <div className="lbs-table bg-dark">
          <div className="lbs-row lbs-row--head bg-dark">
            <div className="lbs-cell">Amount {cur}</div>
            <div className="lbs-cell">Price {cur}</div>
            <div className="lbs-cell">USD</div>
            <div className={`lbs-cell ${buy ? 'lbs-bonus-label--buy' : 'lbs-bonus-label--sell'}`}>{buy ? 'Bonus' : 'Fee'}</div>
            <div className="lbs-cell">Time</div>
            <div className="lbs-cell">Methods</div>
            <div className="lbs-cell">Action</div>
          </div>

          {b.loading && b.items.length === 0 &&
            [0, 1, 2, 3, 4, 5].map(i => (
              <div key={i} className="lbs-row lbs-row--skel">
                {Array.from({ length: 7 }).map((_, j) => <span key={j} />)}
              </div>
            ))}

          {!b.loading && b.items.length === 0 && (
            <div className="lbs-empty">No offers match these filters.</div>
          )}

          <div className={`lbs-offer-cards${b.loading && b.items.length > 0 ? ' lbs-fading' : ''}`}>
            {b.items.map((ad, i) => (
              <Row
                key={`${kind}-${ad.id ?? i}`}
                ad={ad}
                kind={kind}
                currency={cur}
                bonusTiers={bonusTiers}
                feePercent={feePercent}
                onTrade={onTrade}
                onlineUserIds={onlineUserIds}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Infinite scroll sentinel + status */}
      <div ref={sentinelRef} className="lbs-sentinel" aria-hidden="true">
        {b.loading && b.items.length > 0 && (
          <div className="lbs-loadmore bg-dark">
            <span className="lbs-loadmore-spinner" />
            Loading more…
          </div>
        )}
        {!b.loading && b.items.length > 0 && b.page >= b.last && (
          <div className="lbs-loadmore lbs-loadmore--end bg-dark">
            You’ve reached the end — {b.total} offer{b.total === 1 ? '' : 's'} total
          </div>
        )}
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Page
   ═══════════════════════════════════════════════════════════════ */
export default function Page() {
  /* ── Filter state ── */
  const [country, setCountry] = useState('');
  const [filterFiat, setFilterFiat] = useState('');
  const [createRates, setCreateRates] = useState<{ buy: number | null; sell: number | null }>({ buy: null, sell: null });
  const [currencyPromptOpen, setCurrencyPromptOpen] = useState(false);
  const [currencyPromptSelection, setCurrencyPromptSelection] = useState('');
  const riskNoticeDialog = useRef<HTMLDialogElement>(null);
  const [filterMethods, setFilterMethods] = useState<string[]>([]);
  const [amt, setAmt] = useState({ min: '', max: '' });
  const [sortBy, setSortBy] = useState<OfferView>('all');
  const [mobileActiveKind, setMobileActiveKind] = useState<Kind>('buy');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [mobileFilterSection, setMobileFilterSection] = useState<MobileFilterSection>('amount');
  const [paymentMethodSearch, setPaymentMethodSearch] = useState('');
  const [tradeModal, setTradeModal] = useState<{ ad: P2pAdsData; kind: Kind } | null>(null);

  /* ── Bonus / Fee settings ── */
  const [bonusTiers, setBonusTiers] = useState<LocalBonusTier[]>([]);
  const [feePercent, setFeePercent] = useState(0);

  /* ── Data ── */
  const [data, setData] = useState<Record<Kind, Bucket>>({ buy: EMPTY, sell: EMPTY });
  const onlineUserIds = useLocalMarketplacePresence();
  const [paymentCurrencies, setPaymentCurrencies] = useState<CurrencyOption[]>([]);
  const [currencyMethods, setCurrencyMethods] = useState<SellMethodOption[]>([]);
  const [paymentMethodsLoading, setPaymentMethodsLoading] = useState(false);
  const [paymentMethodsError, setPaymentMethodsError] = useState(false);
  const [tick, setTick] = useState(0);
  const reqId = useRef<Record<Kind, number>>({ buy: 0, sell: 0 });
  const createRateReqId = useRef(0);

  useEffect(() => {
    const requestId = ++createRateReqId.current;
    if (!filterFiat) {
      setCreateRates({ buy: null, sell: null });
      return;
    }

    setCreateRates({ buy: null, sell: null });
    const loadCreateRates = async () => {
      try {
        const [buyResponse, sellResponse] = await Promise.all([
          getLocalCurrencyRates({ currency_code: filterFiat, order_type: 'buy' }),
          getLocalCurrencyRates({ currency_code: filterFiat, order_type: 'sell' }),
        ]);
        if (requestId !== createRateReqId.current) return;

        const buyRate = buyResponse?.data?.is_active ? Number(buyResponse?.data?.effective_rate) : NaN;
        const sellRate = sellResponse?.data?.is_active ? Number(sellResponse?.data?.effective_rate) : NaN;
        setCreateRates({
          buy: Number.isFinite(buyRate) && buyRate > 0 ? buyRate : null,
          sell: Number.isFinite(sellRate) && sellRate > 0 ? sellRate : null,
        });
      } catch (error) {
        if (requestId !== createRateReqId.current) return;
        console.error(`Failed to load ${filterFiat} create rates:`, error);
        setCreateRates({ buy: null, sell: null });
      }
    };

    void loadCreateRates();
    return () => {
      if (createRateReqId.current === requestId) createRateReqId.current += 1;
    };
  }, [filterFiat]);

  /* ── Modals ── */
  const [quickBuyOpen, setQuickBuyOpen] = useState(false);
  const [quickSellOpen, setQuickSellOpen] = useState(false);
  const [activityTab, setActivityTab] = useState<'orders' | 'requests'>('orders');
  const [requestHistoryVersion, setRequestHistoryVersion] = useState(0);
  const [activeRequestKind, setActiveRequestKind] = useState<Kind>('buy');

  const countryOptions = useMemo(() => countryList().getData() as Option[], []);

  const [filters, flushFilters] = useDebounced(
    { fiat: filterFiat, method: filterMethods.join(','), amtMin: amt.min, amtMax: amt.max },
    400
  );

  useEffect(() => {
    if (sortBy !== 'all') setMobileActiveKind(sortBy);
  }, [sortBy]);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileFiltersOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [mobileFiltersOpen]);

  /* ── Infinite scroll refs ── */
  const sentinelRef = useRef<Record<Kind, HTMLDivElement | null>>({ buy: null, sell: null });
  const observerRef = useRef<Record<Kind, IntersectionObserver | null>>({ buy: null, sell: null });

  /* ─────────────────────────────────────────────────────────────
     localStorage: hydrate on mount (once)
     ───────────────────────────────────────────────────────────── */
  const [hasHydrated, setHasHydrated] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const savedFiat = window.localStorage.getItem(LS_FIAT_KEY) ?? '';
      const savedCountry = window.localStorage.getItem(LS_COUNTRY_KEY) ?? '';

      // Only accept values that exist in our known lists
      const validFiat = CURRENCIES.some(c => c.code === savedFiat) ? savedFiat : '';
      const validCountry = countryOptions.some(o => o.value === savedCountry) ? savedCountry : '';

      // Prefer stored values; if fiat stored but no country, infer country from map
      const inferredCountry = validCountry || (validFiat && CUR_HOME[validFiat]) || '';

      if (validFiat) setFilterFiat(validFiat);
      else {
        setCurrencyPromptOpen(true);
      }
      if (inferredCountry) setCountry(inferredCountry);
    } catch (e) {
      console.warn('Failed to read filter from localStorage:', e);
      setCurrencyPromptOpen(true);
    } finally {
      setHasHydrated(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ─────────────────────────────────────────────────────────────
     localStorage: persist on change (only after hydration)
     ───────────────────────────────────────────────────────────── */
  useEffect(() => {
    if (!hasHydrated) return;
    if (typeof window === 'undefined') return;
    try {
      if (filterFiat) window.localStorage.setItem(LS_FIAT_KEY, filterFiat);
      else            window.localStorage.removeItem(LS_FIAT_KEY);
    } catch (e) {
      console.warn('Failed to persist fiat to localStorage:', e);
    }
  }, [filterFiat, hasHydrated]);

  useEffect(() => {
    if (!hasHydrated) return;
    if (typeof window === 'undefined') return;
    try {
      if (country) window.localStorage.setItem(LS_COUNTRY_KEY, country);
      else         window.localStorage.removeItem(LS_COUNTRY_KEY);
    } catch (e) {
      console.warn('Failed to persist country to localStorage:', e);
    }
  }, [country, hasHydrated]);

  /* ── Load Bonus & Fee settings once ── */
  useEffect(() => {
    let mounted = true;
    const loadSettings = async () => {
      try {
        const res = await getBonusFeesSettings();
        const settings = res?.data ?? {};
        if (!mounted) return;
        setBonusTiers(Array.isArray(settings?.buy_ad_bonus_tiers) ? settings.buy_ad_bonus_tiers : []);
        setFeePercent(Number(settings?.user_sell_charge ?? 0));
      } catch (error) {
        console.error('Failed to load bonus & fees settings:', error);
        if (mounted) {
          setBonusTiers([]);
          setFeePercent(0);
        }
      }
    };
    void loadSettings();
    return () => { mounted = false; };
  }, []);

  /* ── Payment currencies ── */
  useEffect(() => {
    let cancelled = false;
    getPaymentCurrencies()
      .then(res => {
        if (!cancelled) setPaymentCurrencies(res?.data ?? []);
      })
      .catch(error => {
        console.error('Failed to load payment currencies:', error);
        if (!cancelled) toast.error('Failed to load payment currencies.');
      });
    return () => { cancelled = true; };
  }, []);

  const paymentCurrency = paymentCurrencies.find(
    currency => currency.label.trim().toUpperCase() === filterFiat
  );

  useEffect(() => {
    if (!paymentCurrency) {
      setCurrencyMethods([]);
      setPaymentMethodsLoading(false);
      setPaymentMethodsError(false);
      return;
    }

    let cancelled = false;
    setCurrencyMethods([]);
    setPaymentMethodsLoading(true);
    setPaymentMethodsError(false);

    sellMethodsByCurrency(paymentCurrency.value)
      .then(res => {
        if (!cancelled) setCurrencyMethods(res?.data ?? []);
      })
      .catch(error => {
        console.error(`Failed to load payment methods for ${filterFiat}:`, error);
        if (!cancelled) setPaymentMethodsError(true);
      })
      .finally(() => {
        if (!cancelled) setPaymentMethodsLoading(false);
      });

    return () => { cancelled = true; };
  }, [paymentCurrency, filterFiat]);

  /* ── Fetch first page ── */
  const fetchBucket = useCallback(async (kind: Kind, page = 1) => {
    if (!filters.fiat) {
      setData(previous => ({
        ...previous,
        [kind]: { ...EMPTY, loading: false },
      }));
      return;
    }

    const id = ++reqId.current[kind];
    setData(p => ({ ...p, [kind]: { ...p[kind], loading: true } }));

    try {
      const params: LocalAdsParams = {
        type: API_TYPE[kind],
        page,
        with_fiat: filters.fiat,
        payment_method: filters.method || undefined,
        amount_min: filters.amtMin || undefined,
        amount_max: filters.amtMax || undefined,
      };
      const res = await getLocalAds(params);
      if (id !== reqId.current[kind]) return;
      if (res?.error) throw new Error(res.message);

      const d = res?.data;
      const items: P2pAdsData[] = Array.isArray(d) ? d : d?.data ?? [];

      setData(p => ({
        ...p,
        [kind]: {
          items,
          page: d?.current_page ?? page,
          last: d?.last_page ?? 1,
          total: d?.total ?? items.length,
          from: d?.from ?? (items.length ? 1 : 0),
          to: d?.to ?? items.length,
          loading: false,
          updated: clock(),
        },
      }));
    } catch (e: any) {
      if (id !== reqId.current[kind]) return;
      toast.error(apiMsg(e, 'Failed to load offers.'));
      setData(p => ({ ...p, [kind]: { ...p[kind], loading: false } }));
    }
  }, [filters]);

  /* ── Load next page (append) ── */
  const loadMore = useCallback(async (kind: Kind) => {
    const current = data[kind];
    if (current.loading) return;
    if (current.page >= current.last) return;
    if (!filters.fiat) return;

    const nextPage = current.page + 1;
    const id = ++reqId.current[kind];
    setData(p => ({ ...p, [kind]: { ...p[kind], loading: true } }));

    try {
      const params: LocalAdsParams = {
        type: API_TYPE[kind],
        page: nextPage,
        with_fiat: filters.fiat,
        payment_method: filters.method || undefined,
        amount_min: filters.amtMin || undefined,
        amount_max: filters.amtMax || undefined,
      };
      const res = await getLocalAds(params);
      if (id !== reqId.current[kind]) return;
      if (res?.error) throw new Error(res.message);

      const d = res?.data;
      const items: P2pAdsData[] = Array.isArray(d) ? d : d?.data ?? [];

      setData(p => ({
        ...p,
        [kind]: {
          ...p[kind],
          items: [...p[kind].items, ...items],
          page: d?.current_page ?? nextPage,
          last: d?.last_page ?? 1,
          total: d?.total ?? p[kind].total,
          to: d?.to ?? p[kind].items.length + items.length,
          loading: false,
          updated: clock(),
        },
      }));
    } catch (e: any) {
      if (id !== reqId.current[kind]) return;
      toast.error(apiMsg(e, 'Failed to load more offers.'));
      setData(p => ({ ...p, [kind]: { ...p[kind], loading: false } }));
    }
  }, [data, filters]);

  /* ── Initial fetch & refetch on filter change ── */
  useEffect(() => {
    if (!filters.fiat) {
      reqId.current.buy += 1;
      reqId.current.sell += 1;
      setData({ buy: { ...EMPTY }, sell: { ...EMPTY } });
      return;
    }
    fetchBucket('buy', 1);
    fetchBucket('sell', 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchBucket, filters.fiat, tick]);

  // Any local ad/order mutation invalidates the marketplace snapshot. The
  // event intentionally triggers the existing filtered REST query so every
  // client sees the correct pagination and availability rules.
  useEffect(() => {
    const echo = getTradeEcho();
    if (!echo) return;

    const channelName = 'local-marketplace';
    const channel = echo.private(channelName);
    const onMarketplaceUpdate = () => setTick(current => current + 1);
    channel.listen('.p2p-local-marketplace.updated', onMarketplaceUpdate);

    return () => {
      channel.stopListening('.p2p-local-marketplace.updated', onMarketplaceUpdate);
      echo.leave(channelName);
    };
  }, []);

  // Presence heartbeats expire quickly. Re-fetch the filtered marketplace so
  // an advertiser's ads disappear shortly after they go offline, even if no
  // ad/order mutation event was emitted.
  useEffect(() => {
    const timer = window.setInterval(() => setTick(current => current + 1), 15000);
    return () => window.clearInterval(timer);
  }, []);

  /* ── Infinite scroll observers ── */
  useEffect(() => {
    if (!filterFiat) return;

    (['buy', 'sell'] as const).forEach(kind => {
      observerRef.current[kind]?.disconnect();

      const el = sentinelRef.current[kind];
      if (!el) return;

      const observer = new IntersectionObserver(
        entries => {
          const entry = entries[0];
          if (!entry?.isIntersecting) return;
          const b = data[kind];
          if (!b.loading && b.items.length > 0 && b.page < b.last) {
            void loadMore(kind);
          }
        },
        { rootMargin: '120px 0px' }
      );

      observer.observe(el);
      observerRef.current[kind] = observer;
    });

    return () => {
      observerRef.current.buy?.disconnect();
      observerRef.current.sell?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterFiat, data.buy.page, data.sell.page, data.buy.last, data.sell.last]);

  /* ── Handlers ── */
  const handleTrade = (ad: P2pAdsData, kind: Kind) => {
    const isOnline = onlineUserIds.size > 0
      ? onlineUserIds.has(Number(ad.user_id))
      : ad.is_online === true;
    if (!isOnline) {
      toast.error('This advertiser is currently offline. Please choose another ad.');
      setTick(current => current + 1);
      return;
    }

    setTradeModal({ ad, kind });
  };

  const handleCountry = (opt: Option | null) => {
    const cc = opt?.value ?? '';
    setCountry(cc);
    if (cc) {
      const cur = COUNTRY_CUR[cc] ?? '';
      if (cur !== filterFiat) {
        setFilterMethods([]);
        reqId.current.buy += 1;
        reqId.current.sell += 1;
        setData({ buy: { ...EMPTY }, sell: { ...EMPTY } });
      }
      setFilterFiat(cur);
    }
  };

  const handleChange = (cur: string) => {
    if (cur !== filterFiat) {
      reqId.current.buy += 1;
      reqId.current.sell += 1;
      setData({ buy: { ...EMPTY }, sell: { ...EMPTY } });
    }
    setFilterFiat(cur);
    setFilterMethods([]);
    setCountry(cur && cur in CUR_HOME ? CUR_HOME[cur] : '');
  };

  const handleCurrencyPromptContinue = () => {
    if (!CURRENCIES.some(currency => currency.code === currencyPromptSelection)) return;
    try {
      window.localStorage.setItem(LS_FIAT_KEY, currencyPromptSelection);
    } catch (error) {
      console.error('Failed to save selected marketplace currency:', error);
      toast.error('Could not save your currency selection. Please try again.');
      return;
    }
    handleChange(currencyPromptSelection);
    setCurrencyPromptOpen(false);
    riskNoticeDialog.current?.showModal();
  };

  const handleSearch = () => {
    flushFilters();
    setTick(t => t + 1);
    setMobileFiltersOpen(false);
  };

  const openMobileFilter = (section: MobileFilterSection) => {
    setMobileFilterSection(section);
    setPaymentMethodSearch('');
    setMobileFiltersOpen(true);
  };

  const resetMobileFilter = () => {
    if (mobileFilterSection === 'amount') {
      setAmt({ min: '', max: '' });
    } else {
      setFilterMethods([]);
    }
  };

  const togglePaymentMethod = (method: string) => {
    setFilterMethods(current =>
      method === ''
        ? []
        : current.includes(method)
          ? current.filter(selected => selected !== method)
          : [...current, method]
    );
  };

  const handleRefresh = () => {
    if (!filterFiat) return;
    reqId.current.buy += 1;
    reqId.current.sell += 1;
    setData({ buy: { ...EMPTY, loading: true }, sell: { ...EMPTY, loading: true } });
    fetchBucket('buy', 1);
    fetchBucket('sell', 1);
  };

  const num = (v: string) => v.replace(/[^\d.]/g, '');

  /* ───────────────── Render ───────────────── */
  return (
    <main className="lbs bg-navy-blue rounded">
      <RiskNoticeDialog noticeDialog={riskNoticeDialog} />
      {currencyPromptOpen && (
        <div className="lbs-currency-prompt-overlay">
          <section
            className="lbs-currency-prompt"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lbs-currency-prompt-title"
            aria-describedby="lbs-currency-prompt-description"
          >
            <button type="button" className={closeStyles.button} aria-label="Close currency selection" onClick={() => setCurrencyPromptOpen(false)}>
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
            <span className="lbs-currency-prompt-icon" aria-hidden="true">
              <i className="fa-solid fa-globe" />
            </span>
            <h2 id="lbs-currency-prompt-title">Choose your currency</h2>
            <p id="lbs-currency-prompt-description">
              Select the local currency you want to use in the marketplace.
            </p>
            <label className="lbs-currency-prompt-label" htmlFor="lbs-first-currency">
              Currency
            </label>
            <select
              id="lbs-first-currency"
              className="lbs-currency-prompt-select"
              value={currencyPromptSelection}
              onChange={event => setCurrencyPromptSelection(event.target.value)}
              autoFocus
            >
              <option value="">Select currency</option>
              {CURRENCIES.map(currency => (
                <option key={currency.code} value={currency.code}>
                  {currency.code} — {currency.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="lbs-currency-prompt-continue d-flex justify-content-center text-bg-warning"
              onClick={handleCurrencyPromptContinue}
              disabled={!currencyPromptSelection}
            >
              Continue
            </button>
          </section>
        </div>
      )}
      {/* ═════════ HERO / HEADER BANNER ═════════ */}
      <section className="lbs-hero bg-dark d-none d-md-flex">
        <div className="lbs-hero-left">
          <span className="lbs-hero-icon"><CartIcon size={26} /></span>
          <div>
            <h1 className="lbs-hero-title">Local Buy &amp; Sell Marketplace</h1>
            <p className="lbs-hero-sub">
              Buy and sell USD locally with verified users. Fast, secure and hassle-free transactions.
            </p>
          </div>
        </div>

        <div className="lbs-hero-stats">
          <div className="lbs-stat">
            <span className="lbs-stat-icon lbs-stat-icon--blue">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2c-3.33 0-10 1.67-10 5v3h20v-3c0-3.33-6.67-5-10-5z" />
              </svg>
            </span>
            <div>
              <b>{data.buy.total + data.sell.total + 1284}</b>
              <small>Online Users</small>
            </div>
          </div>
          <div className="lbs-stat">
            <span className="lbs-stat-icon lbs-stat-icon--amber">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d="M16 11c1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 3-1.34 3-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5C15 14.17 10.33 13 8 13zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
              </svg>
            </span>
            <div>
              <b>12,540</b>
              <small>Total Traders</small>
            </div>
          </div>
          <div className="lbs-stat">
            <span className="lbs-stat-icon lbs-stat-icon--green">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d="M5 9h3v11H5zM10.5 5h3v15h-3zM16 12h3v8h-3z" />
              </svg>
            </span>
            <div>
              <b>325,420 USD</b>
              <small>24h Volume</small>
            </div>
          </div>
        </div>
      </section>

      {/* ═════════ TOP BAR ═════════ */}
      <section className="lbs-topbar">
        <div className="lbs-topbar-tabs">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => {
              setActiveRequestKind('buy');
              setQuickBuyOpen(true);
            }}
            className={`lbs-topbar-tab lbs-topbar-tab--buy${activeRequestKind === 'buy' ? ' is-active' : ''}`}
          >
            <span className="lbs-request-button-icon" aria-hidden="true"><CartIcon size={30} /></span>
            <span className="lbs-request-button-copy">
              <strong>Create Buy Request</strong>
              <small className="buy">1 USD = {createRates.buy !== null ? `${n2(createRates.buy)} ${filterFiat}` : filterFiat ? 'Rate unavailable' : 'Select currency'}</small>
            </span>
          </button>
          <button
            type="button"
            aria-haspopup="dialog"
            className={`lbs-topbar-tab lbs-topbar-tab--sell${activeRequestKind === 'sell' ? ' is-active' : ''}`}
            onClick={() => {
              setActiveRequestKind('sell');
              setQuickSellOpen(true);
            }}
          >
            <span className="lbs-request-button-icon" aria-hidden="true"><DownloadIcon size={30} /></span>
            <span className="lbs-request-button-copy">
              <strong>Create Sell Request</strong>
              <small className="sell">1 USD = {createRates.sell !== null ? `${n2(createRates.sell)} ${filterFiat}` : filterFiat ? 'Rate unavailable' : 'Select currency'}</small>
            </span>
          </button>
        </div>

        <div className="lbs-topbar-right lbs-topbar-hide-mobile">
          <div className="lbs-topbar-select bg-dark">
            <span className="lbs-topbar-icon lbs-topbar-icon--usdt">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="#fff">
                <path d="M12 2 2 12l10 10 10-10L12 2zm-1.5 6.5h-3v-1.5h7.5v1.5h-3v6.5h-1.5V8.5z" />
              </svg>
            </span>
            <select
              className="lbs-topbar-select-input"
              value={filterFiat}
              onChange={e => handleChange(e.target.value)}
            >
              <option value="">Select currency *</option>
              {CURRENCIES.map(c => (
                <option key={c.code} value={c.code}>{c.code}</option>
              ))}
            </select>
            <span className="lbs-topbar-chev"><Chevron /></span>
          </div>

          {/* <div className="lbs-topbar-select">
            <span className="lbs-topbar-flag">
              <Flag cc={country || 'BD'} size={18} />
            </span>
            <select
              className="lbs-topbar-select-input"
              value={country}
              onChange={e => handleCountry({ label: '', value: e.target.value })}
            >
              <option value="">Select country (optional)</option>
              {countryOptions.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <span className="lbs-topbar-chev"><Chevron /></span>
          </div> */}

          <button type="button" className="lbs-topbar-refresh bg-dark" onClick={handleRefresh}>
            <RefreshIcon />
            <span>Refresh</span>
          </button>
        </div>
      </section>

      {/* ═════════ FILTER ROW ═════════ */}
      {mobileFiltersOpen && (
        <button
          type="button"
          className="lbs-filter-backdrop"
          onClick={() => setMobileFiltersOpen(false)}
          aria-label="Close filters"
        />
      )}
      <section
        className={`lbs-filters bg-dark lbs-mobile-filter-sheet--${mobileFilterSection}${mobileFiltersOpen ? ' is-mobile-open' : ''}`}
        role={mobileFiltersOpen ? 'dialog' : undefined}
        aria-modal={mobileFiltersOpen || undefined}
        aria-labelledby="lbs-filter-sheet-title"
      >
        <div className="lbs-filter-sheet-head">
          <span className="lbs-filter-sheet-grip" aria-hidden="true" />
          <strong id="lbs-filter-sheet-title">
            {mobileFilterSection === 'amount'
              ? `I Want to ${mobileActiveKind === 'buy' ? 'Buy' : 'Sell'}`
              : 'Pay With'}
          </strong>
          <button type="button" onClick={() => setMobileFiltersOpen(false)} aria-label="Close filters">
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>
        <div id="lbs-filter-controls" className="lbs-filter-controls">
        <div className="lbs-mobile-filter-content">
          {mobileFilterSection === 'amount' ? (
            <>
              <label className="lbs-mobile-amount-entry">
                <span className="visually-hidden">Enter total amount</span>
                <input
                  inputMode="decimal"
                  placeholder="Enter total amount"
                  value={amt.min}
                  onChange={event => setAmt({ ...amt, min: num(event.target.value) })}
                />
                <span>{filterFiat || 'BDT'}</span>
              </label>
              <span className="lbs-mobile-suggestions-label">Suggested amounts</span>
              <div className="lbs-mobile-amount-presets" aria-label="Suggested amounts">
                {[2000, 4000, 5000, 30000].map(amount => {
                  const label = amount.toLocaleString('en-US');
                  return (
                    <button
                      key={amount}
                      type="button"
                      className={amt.min === String(amount) ? 'is-selected' : ''}
                      aria-pressed={amt.min === String(amount)}
                      onClick={() => setAmt({ ...amt, min: String(amount) })}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <label className="lbs-mobile-payment-search">
                <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                <span className="visually-hidden">Search payment methods</span>
                <input
                  type="search"
                  placeholder="Search"
                  value={paymentMethodSearch}
                  onChange={event => setPaymentMethodSearch(event.target.value)}
                />
              </label>
              <small className="lbs-mobile-payment-hint">Select one or more methods</small>
              {paymentMethodsLoading && (
                <small className="lbs-filter-message">Loading methods for {filterFiat || 'selected currency'}…</small>
              )}
              {paymentMethodsError && (
                <small className="lbs-filter-message lbs-filter-message--error">Could not load payment methods for {filterFiat}.</small>
              )}
              {!paymentMethodsLoading && !paymentMethodsError && !filterFiat && (
                <small className="lbs-filter-message">Select a currency to view payment methods.</small>
              )}
              {!paymentMethodsLoading && !paymentMethodsError && filterFiat && (
                <div className="lbs-mobile-payment-options" role="group" aria-label="Payment methods">
                  {[
                    { value: '', label: 'All', iconImage: null },
                    ...currencyMethods.map(method => ({
                      value: method.label,
                      label: method.label,
                      iconImage: method.icon_url ?? method.icon_image ?? method.icon ?? null,
                    })),
                  ]
                    .filter(method => method.label.toLowerCase().includes(paymentMethodSearch.trim().toLowerCase()))
                    .map(method => (
                      <button
                        key={method.value || 'all'}
                        type="button"
                        className={(method.value ? filterMethods.includes(method.value) : filterMethods.length === 0) ? 'is-selected' : ''}
                        aria-pressed={method.value ? filterMethods.includes(method.value) : filterMethods.length === 0}
                        onClick={() => togglePaymentMethod(method.value)}
                      >
                        {method.value && (
                          <PaymentMethodIcon
                            methodName={method.label}
                            iconImage={method.iconImage}
                            size={22}
                            className="lbs-mobile-payment-option-icon"
                          />
                        )}
                        <span>{method.label}</span>
                      </button>
                    ))}
                </div>
              )}
              {!paymentMethodsLoading && !paymentMethodsError && filterFiat && currencyMethods.length === 0 && (
                <small className="lbs-filter-message">No payment methods available for {filterFiat}.</small>
              )}
            </>
          )}
          <div className="lbs-mobile-filter-actions">
            <button type="button" className="lbs-mobile-filter-reset d-flex justify-content-center" onClick={resetMobileFilter}>Reset</button>
            <button type="button" className="lbs-mobile-filter-confirm d-flex justify-content-center" onClick={handleSearch}>Confirm</button>
          </div>
        </div>
        <div className="lbs-field lbs-field--desktop">
          <label className="lbs-label">Search Amount ({filterFiat || 'BDT'})</label>
          <div className="lbs-range">
            <input
              className="lbs-input"
              inputMode="decimal"
              placeholder="0.00"
              value={amt.min}
              onChange={e => setAmt({ ...amt, min: num(e.target.value) })}
            />
            {/* <span className="lbs-range-sep">–</span>
            <input
              className="lbs-input"
              inputMode="decimal"
              placeholder="Max"
              value={amt.max}
              onChange={e => setAmt({ ...amt, max: num(e.target.value) })}
            /> */}
          </div>
        </div>

        <div className="lbs-field lbs-field--desktop">
          <label className="lbs-label">Payment Method</label>
          <div className="lbs-selwrap">
            <span className="lbs-sel-icon lbs-sel-icon--bank">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="#000">
                <path d="M12 2 2 8v2h20V8L12 2zM4 12v6h3v-6H4zm6 0v6h4v-6h-4zm7 0v6h3v-6h-3zM2 20h20v2H2v-2z" />
              </svg>
            </span>
            <select
              className="lbs-input lbs-select"
              value={filterMethods.length === 1 ? filterMethods[0] : ''}
              disabled={!filterFiat || paymentMethodsLoading || paymentMethodsError}
              onChange={e => setFilterMethods(e.target.value ? [e.target.value] : [])}
            >
              <option value="">All Payment Methods</option>
              {currencyMethods.map(method => (
                <option key={method.value} value={method.label}>{method.label}</option>
              ))}
            </select>
            <span className="lbs-sel-chevron"><Chevron /></span>
          </div>
          {paymentMethodsLoading && <small className="lbs-filter-message">Loading methods for {filterFiat}…</small>}
          {paymentMethodsError && <small className="lbs-filter-message lbs-filter-message--error">Could not load methods for {filterFiat}.</small>}
          {!paymentMethodsLoading && !paymentMethodsError && filterFiat && currencyMethods.length === 0 && (
            <small className="lbs-filter-message">No payment methods available for {filterFiat}.</small>
          )}
        </div>

        <div className="lbs-field lbs-field--sort lbs-field--desktop">
          <label className="lbs-label">Sort By</label>
          <div className="lbs-selwrap">
            <select
              className="lbs-input lbs-select lbs-select--plain"
              value={sortBy}
              onChange={e => setSortBy(e.target.value as OfferView)}
            >
              <option value="all">All</option>
              <option value="buy">Buy</option>
              <option value="sell">Sell</option>
            </select>
            <span className="lbs-sel-chevron"><Chevron /></span>
          </div>
        </div>

        <div className="lbs-field lbs-field--btn lbs-field--desktop mt-4 pt-2">
          <button type="button" className="lbs-search-btn mt-4" onClick={handleSearch}>
            <SearchIcon /> Search Offers
          </button>
        </div>
        </div>
      </section>

      {/* ═════════ TWO PANELS ═════════ */}
      {!filterFiat ? (
        <div className="lbs-empty lbs-currency-required">Select a currency to view offers.</div>
      ) : (
        <>
          <div className="lbs-panels">
            {(['buy', 'sell'] as const)
              .filter(kind => sortBy === 'all' || sortBy === kind)
              .map(kind => (
                <Panel
                  key={kind}
                  kind={kind}
                  b={data[kind]}
                  cur={filterFiat}
                  bonusTiers={bonusTiers}
                  feePercent={feePercent}
                  onRefresh={() => fetchBucket(kind, 1)}
                  onTrade={handleTrade}
                  onlineUserIds={onlineUserIds}
                  onOpenFilters={openMobileFilter}
                  filtersOpen={mobileFiltersOpen}
                  hasActiveFilters={Boolean(filterMethods.length || amt.min)}
                  sentinelRef={el => { sentinelRef.current[kind] = el; }}
                  mobileActive={mobileActiveKind === kind}
                  offerTotals={{ buy: data.buy.total, sell: data.sell.total }}
                  onCurrencyChange={handleChange}
                  onSelectKind={selectedKind => {
                    setSortBy('all');
                    setMobileActiveKind(selectedKind);
                  }}
                  amountFilterValue={amt.min
                    ? `${Number(amt.min).toLocaleString('en-US', { maximumFractionDigits: 2 })} ${filterFiat}`
                    : ''}
                  paymentFilterValue={filterMethods.join(', ')}
                />
              ))}
          </div>
        </>
      )}

      {/* ═════════ QUICK MODALS ═════════ */}
      {quickBuyOpen && (
        <QuickBuyModal
          onClose={() => setQuickBuyOpen(false)}
          onSuccess={() => {
            setRequestHistoryVersion(version => version + 1);
            fetchBucket('buy', 1);
            fetchBucket('sell', 1);
          }}
        />
      )}

      {quickSellOpen && (
        <QuickSellModal
          onClose={() => setQuickSellOpen(false)}
          onSuccess={() => {
            setRequestHistoryVersion(version => version + 1);
            fetchBucket('buy', 1);
            fetchBucket('sell', 1);
          }}
        />
      )}

      {/* ═════════ BOTTOM DASHBOARD ═════════ */}
      <div className="lbs-dashboard">
        <div className="lbs-activity-tabs" role="group" aria-label="Order activity">
          <button type="button" aria-pressed={activityTab === 'orders'} onClick={() => setActivityTab('orders')}>
            <i className="fa-solid fa-clock-rotate-left" aria-hidden="true" /> Recent Orders
          </button>
          <button type="button" aria-pressed={activityTab === 'requests'} onClick={() => setActivityTab('requests')}>
            <i className="fa-solid fa-list-check" aria-hidden="true" /> Request History
          </button>
        </div>
        <div hidden={activityTab !== 'orders'}><RecentRequestsCard /></div>
        {activityTab === 'requests' && <RequestHistoryCard key={requestHistoryVersion} />}
      </div>

      {tradeModal && tradeModal.kind === 'buy' && (
        <LocalBuyModal ad={tradeModal.ad} onClose={() => setTradeModal(null)} />
      )}
      {tradeModal && tradeModal.kind === 'sell' && (
        <LocalSellModal ad={tradeModal.ad} onClose={() => setTradeModal(null)} />
      )}
    </main>
  );
}
