"use client";

import apiClient from "@/utils/apiClient";

import { formatMerchantAdLimits, getAllAds, type P2pAdsData } from '@/app/api/p2padsapi';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { P2PTabKey } from '../types';
import PaymentMethodLabel, { getAdPaymentMethods, paymentMethodMatches } from "@/components/dashboard/ads/PaymentMethodLabel";
import P2PBuyModal from './P2PBuyModal';
import P2PHeaderButton from './P2PHeaderButton';
import RiskNoticeDialog from '../../p2p/RiskNoticeDialog';
import styles from './WalletP2PCurrency.module.css';
import AddSellModel from '../../p2p/AddSellModel';
import { getTradeEcho } from '@/utils/tradeEcho';
import { formatUsdLabel } from '@/utils/formatUsdLabel';

// ─── Types ────────────────────────────────────────────────────────────────────

interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number;
  to: number;
}

const CURRENCIES = [
  { code: "USD", name: "US Dollar" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British Pound" },
  { code: "BDT", name: "Bangladeshi Taka" },
  { code: "INR", name: "Indian Rupee" },
  { code: "PKR", name: "Pakistani Rupee" },
  { code: "AUD", name: "Australian Dollar" },
  { code: "CAD", name: "Canadian Dollar" },
  { code: "JPY", name: "Japanese Yen" },
  { code: "CNY", name: "Chinese Yuan" },
  { code: "CHF", name: "Swiss Franc" },
];
const CURRENCY_KEY = 'filterFiat';
const CURRENCY_NOTICE_KEY = 'wallet_p2p_currency_confirmed';

function marketplaceAvatarUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  const apiRoot = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "");
  const storedPath = url.match(/^(?:https?:\/\/[^/]+)?(\/storage\/(?:merchant-avatars|avatars)\/.+)$/i)?.[1];
  if (storedPath && apiRoot && /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(apiRoot)) {
    return new URL(storedPath, apiRoot).href;
  }
  return url;
}

const formatAmount = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Payment methods grouped by currency — mirrors your DB seed
const PAYMENT_METHODS = [
  // BDT
  { name: "Bkash",            currency: "BDT" },
  { name: "Nagad",            currency: "BDT" },
  { name: "Rocket",           currency: "BDT" },
  // USD
  { name: "PayPal",           currency: "USD" },
  { name: "Cash App",         currency: "USD" },
  { name: "American Express", currency: "USD" },
  // EUR
  { name: "American Express", currency: "EUR" },
  // INR
  { name: "PhonePe",          currency: "INR" },
  { name: "PayTM",            currency: "INR" },
  // All currencies
  { name: "Bank Transfer",    currency: "ALL" },
];

// ─── Pagination Component ─────────────────────────────────────────────────────

function Pagination({
  meta,
  onPageChange,
}: {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
}) {
  const { current_page, last_page, from, to, total } = meta;

  const getPages = (): (number | '...')[] => {
    if (last_page <= 7) return Array.from({ length: last_page }, (_, i) => i + 1);
    const pages: (number | '...')[] = [1];
    if (current_page > 3) pages.push('...');
    const start = Math.max(2, current_page - 1);
    const end   = Math.min(last_page - 1, current_page + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (current_page < last_page - 2) pages.push('...');
    pages.push(last_page);
    return pages;
  };

  if (last_page <= 1) return null;

  return (
    <div className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-3 mt-4">
      <small className="text-muted">
        Showing <strong>{from}</strong>–<strong>{to}</strong> of <strong>{total}</strong> ads
      </small>
      <ul className="pagination pagination-sm mb-0">
        <li className={`page-item ${current_page === 1 ? 'disabled' : ''}`}>
          <button className="page-link" onClick={() => onPageChange(current_page - 1)} disabled={current_page === 1} type="button">
            <i className="fa-solid fa-chevron-left" />
          </button>
        </li>
        {getPages().map((page, idx) =>
          page === '...' ? (
            <li key={`ellipsis-${idx}`} className="page-item disabled"><span className="page-link">…</span></li>
          ) : (
            <li key={page} className={`page-item ${current_page === page ? 'active' : ''}`}>
              <button className="page-link" onClick={() => onPageChange(page as number)} type="button">{page}</button>
            </li>
          )
        )}
        <li className={`page-item ${current_page === last_page ? 'disabled' : ''}`}>
          <button className="page-link" onClick={() => onPageChange(current_page + 1)} disabled={current_page === last_page} type="button">
            <i className="fa-solid fa-chevron-right" />
          </button>
        </li>
      </ul>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function P2PLayout({
  isActive,
  activeP2PTab,
  setActiveP2PTab,
}: {
  isActive: boolean;
  activeP2PTab: P2PTabKey;
  setActiveP2PTab: (v: P2PTabKey) => void;
}) {
  const [isModalOpen,  setIsModalOpen]  = useState(false);
  const [buyModalOpen, setBuyModalOpen] = useState(false);
  const [selectedAdId, setSelectedAdId] = useState<number | null>(null);

  const [ads,     setAds]     = useState<P2pAdsData[]>([]);
  const [loading, setLoading] = useState(false);
  const [meta,    setMeta]    = useState<PaginationMeta | null>(null);
  const [page,    setPage]    = useState(1);
  const [perPage, setPerPage] = useState<10 | 20 | 50>(10);
  const [debouncedAmount, setDebouncedAmount] = useState('');
  const [loadError, setLoadError] = useState(false);
  const latestAdsRequest = useRef(0);

  // ── Filters ──────────────────────────────────────────────────────────────────
  const [filterFiat,   setFilterFiat]   = useState('');
  const [currencyChoice, setCurrencyChoice] = useState('');
  const currencyDialog = useRef<HTMLDialogElement>(null);
  const riskDialog = useRef<HTMLDialogElement>(null);
  const onboardingCompleted = useRef(false);
  // filterAmount stores the range label string, e.g. "50-100"
  const [filterAmount, setFilterAmount] = useState('');
  const [filterMethod, setFilterMethod] = useState('');

  // Derived: all three must be selected before we fetch / display anything
  const allFiltersSet = !!filterFiat;

  // Filtered payment methods based on selected fiat currency
  const availableMethods = PAYMENT_METHODS.filter(
    m => m.currency === 'ALL' || !filterFiat || m.currency === filterFiat
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedAmount(filterAmount);
    }, 500);

    return () => clearTimeout(timer);
  }, [filterAmount]);

  // ── Fetch ─────────────────────────────────────────────────────────────────────
  const fetchAllAds = useCallback(async (targetPage = 1, background = false): Promise<void> => {
    if (!allFiltersSet) return;
    const requestId = ++latestAdsRequest.current;
    try {
      if (!background) { setLoading(true); setLoadError(false); }
      // A BUY list is populated by merchants' SELL ads, and vice versa.
      const type = activeP2PTab === 'wallet-balance' ? 'buy' : 'sell';
      const res = await getAllAds({
        type,
        page: targetPage,
        per_page: perPage,
        with_fiat: filterFiat,
        payment_method: filterMethod || undefined,
        amount: Number(debouncedAmount) > 0 ? Number(debouncedAmount) : undefined,
      });
      if (requestId !== latestAdsRequest.current) return;

      const responseData = res?.data;
      if (targetPage > 1 && responseData?.last_page < targetPage) {
        const lastPage = Math.max(1, responseData.last_page);
        setPage(lastPage);
        await fetchAllAds(lastPage, background);
        return;
      }
      setAds(responseData?.data ?? responseData ?? []);
      setLoadError(false);

      if (responseData?.current_page != null) {
        setMeta({
          current_page: responseData.current_page,
          last_page:    responseData.last_page,
          per_page:     responseData.per_page,
          total:        responseData.total,
          from:         responseData.from ?? 1,
          to:           responseData.to   ?? 0,
        });
      } else {
        setMeta(null);
      }
    } catch (err) {
      if (requestId === latestAdsRequest.current && !background) {
        console.error(err);
        setAds([]);
        setMeta(null);
        setLoadError(true);
      }
    } finally {
      if (requestId === latestAdsRequest.current) setLoading(false);
    }
  }, [activeP2PTab, allFiltersSet, debouncedAmount, filterFiat, filterMethod, perPage]);

  // Reset to page 1 when any filter or tab changes
  useEffect(() => {
    setPage(1);
    if (isActive && allFiltersSet) {
      fetchAllAds(1);
    } else {
      latestAdsRequest.current += 1;
      setAds([]);
      setMeta(null);
      setLoading(false);
    }
  }, [isActive, allFiltersSet, fetchAllAds]);

  useEffect(() => {
    if (!isActive || !allFiltersSet) return;
    const refresh = () => { void fetchAllAds(page, true); };
    const onMarketplaceUpdate = (event: { action?: string }) => {
      if (event.action === 'merchant-ad.availability' || event.action?.startsWith('ad.')) refresh();
    };
    const channelName = 'local-marketplace';
    const echo = getTradeEcho();
    const channel = echo?.private(channelName);
    channel?.listen('.p2p-local-marketplace.updated', onMarketplaceUpdate);
    window.addEventListener('focus', refresh);
    const presenceRefresh = window.setInterval(refresh, 20000);

    return () => {
      window.removeEventListener('focus', refresh);
      window.clearInterval(presenceRefresh);
      channel?.stopListening('.p2p-local-marketplace.updated', onMarketplaceUpdate);
    };
  }, [isActive, allFiltersSet, fetchAllAds, page]);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    void fetchAllAds(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ── Client-side card list ─────────────────────────────────────────────────────
  const selectedAd = ads.find(ad => ad.id === selectedAdId);

  useEffect(() => {
    if (selectedAdId !== null && !selectedAd) {
      setSelectedAdId(null);
      setIsModalOpen(false);
      setBuyModalOpen(false);
    }
  }, [selectedAdId, selectedAd]);

  const handleChange = (value: string) => {
    setFilterFiat(value);
    setFilterMethod('');
    setFilterAmount('');
    setDebouncedAmount('');
    try { localStorage.setItem(CURRENCY_KEY, value); } catch { /* The filter still works in this session. */ }
  };

  useEffect(() => {
    if (!isActive) {
      currencyDialog.current?.close();
      riskDialog.current?.close();
      return;
    }
    let savedCurrency = '';
    try {
      savedCurrency = localStorage.getItem(CURRENCY_KEY) ?? '';
      onboardingCompleted.current ||= localStorage.getItem(CURRENCY_NOTICE_KEY) === '1';
    } catch { /* The picker can still be used in this session. */ }
    if (CURRENCIES.some(currency => currency.code === savedCurrency)) {
      setFilterFiat(savedCurrency);
      setCurrencyChoice(savedCurrency);
    }
    if (!onboardingCompleted.current) currencyDialog.current?.showModal();
  }, [isActive]);

  const continueWithCurrency = () => {
    if (!CURRENCIES.some(currency => currency.code === currencyChoice)) return;
    handleChange(currencyChoice);
    currencyDialog.current?.close();
    riskDialog.current?.showModal();
    onboardingCompleted.current = true;
    try { localStorage.setItem(CURRENCY_NOTICE_KEY, '1'); } catch { /* Keep the session choice. */ }
  };

  const [marketStats, setMarketStats] = useState<{ active_offers: number; verified_merchants: number; total_trades: number; success_rate: number | null } | null>(null);
  useEffect(() => {
    if (!isActive) return;
    let cancelled = false;
    const refresh = async () => {
      try {
        const response = await apiClient.get('/user/p2p/marketplace-stats');
        if (!cancelled) setMarketStats(response.data.data);
      } catch {
        if (!cancelled) setMarketStats(null);
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, 20000);
    window.addEventListener('focus', refresh);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [isActive]);

  const isSellTab = activeP2PTab === 'wallet-balance';
  const side = isSellTab ? "Sell" : "Buy";
  const activeFilterCount = Number(Number(filterAmount) > 0) + Number(Boolean(filterMethod));

  const openAd = (ad: P2pAdsData) => {
    setSelectedAdId(ad.id);
    if (isSellTab) setIsModalOpen(true);
    else setBuyModalOpen(true);
  };

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className={styles.p2p}>
      <dialog ref={currencyDialog} className={styles.dialog} aria-labelledby="wallet-p2p-currency-title">
        <form onSubmit={event => { event.preventDefault(); continueWithCurrency(); }}>
          <button type="button" className={styles.close} aria-label="Close currency selection" onClick={() => currencyDialog.current?.close()}>
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
          <i className={`fa-solid fa-globe ${styles.icon}`} aria-hidden="true" />
          <h2 id="wallet-p2p-currency-title">Choose your currency</h2>
          <label htmlFor="wallet-p2p-currency-choice">Currency</label>
          <select id="wallet-p2p-currency-choice" value={currencyChoice} onChange={event => setCurrencyChoice(event.target.value)} required>
            <option value="">Select Currency</option>
            {CURRENCIES.map(currency => <option key={currency.code} value={currency.code}>{currency.code} — {currency.name}</option>)}
          </select>
          <button className={styles.continue} type="submit" disabled={!currencyChoice}>Continue</button>
        </form>
      </dialog>
      <RiskNoticeDialog noticeDialog={riskDialog} />
      <section className={styles.marketplace} data-side={isSellTab ? "sell" : "buy"} aria-label="P2P marketplace">
        <header className={styles.marketHeader}>
          <div className={styles.marketBrand}>
            <span className={styles.brandIcon}><i className="fa-solid fa-right-left" aria-hidden="true" /></span>
            <div><h1>P2P <em>Marketplace</em></h1><p>Buy or sell USD safely with verified users. Fast, secure and low fee.</p></div>
          </div>
          <P2PHeaderButton />
        </header>
        <div className={styles.marketBanner}>
          <div className={styles.bannerCopy}>
            <h2>Trade <span>USD</span> with<br /><strong>Verified Users</strong></h2>
            <div className={styles.bannerBenefits}>
              <span><i className="fa-solid fa-shield-halved" aria-hidden="true" /> Secure Trade</span>
              <span><i className="fa-solid fa-bolt" aria-hidden="true" /> Fast Payment</span>
              <span><i className="fa-solid fa-percent" aria-hidden="true" /> Low Fee</span>
            </div>
          </div>
          <div className={styles.bannerArtwork} aria-hidden="true">
            <img src="/images/p2p/marketplace-shield-transparent.png" alt="" width={1536} height={1024} />
          </div>
        </div>
        <div className={styles.marketStats}>
          {[
            { label: 'Active Offers', icon: 'fa-users', tone: 'purple', value: marketStats?.active_offers?.toLocaleString() },
            { label: 'Verified Merchants', icon: 'fa-shield-halved', tone: 'green', value: marketStats?.verified_merchants?.toLocaleString() },
            { label: 'Total Trades', icon: 'fa-right-left', tone: 'blue', value: marketStats?.total_trades?.toLocaleString() },
            { label: 'Success Rate', icon: 'fa-award', tone: 'gold', value: marketStats?.success_rate == null ? undefined : `${marketStats.success_rate}%` },
          ].map(stat => <div className={styles.statCard} data-tone={stat.tone} key={stat.label}>
            <span className={styles.statIcon}><i className={`fa-solid ${stat.icon}`} aria-hidden="true" /></span>
            <div><span>{stat.label}</span><strong>{stat.value ?? '—'}</strong></div>
          </div>)}
        </div>
        <div className={styles.toolbar}>
          <div className={styles.sideTabs} role="group" aria-label="Trade side">
            <button type="button" aria-pressed={!isSellTab} onClick={() => setActiveP2PTab('wallet-add')}><i className="fa-solid fa-cart-shopping" aria-hidden="true" /><span>Buy</span></button>
            <button type="button" aria-pressed={isSellTab} onClick={() => setActiveP2PTab('wallet-balance')}><i className="fa-solid fa-arrow-up-from-bracket" aria-hidden="true" /><span>Sell</span></button>
          </div>

        </div>

        <form className={styles.filters} aria-label="Filter marketplace ads" onSubmit={event => {
          event.preventDefault();
          setPage(1);
          if (filterAmount === debouncedAmount) void fetchAllAds(1);
          else setDebouncedAmount(filterAmount);
        }}>
          <div className={styles.amountFilter}>
            <input type="number" min="0" step="0.01" inputMode="decimal" aria-label="Order amount" placeholder="Enter amount"
              value={filterAmount} onChange={event => setFilterAmount(event.target.value)} disabled={!filterFiat} />
            <select aria-label="Currency" value={filterFiat} onChange={event => {
              if (!onboardingCompleted.current) {
                setCurrencyChoice(event.target.value);
                currencyDialog.current?.showModal();
              } else handleChange(event.target.value);
            }}>
              <option value="" disabled>Currency</option>
              {CURRENCIES.map(currency => <option key={currency.code} value={currency.code}>{currency.code}</option>)}
            </select>
          </div>
          <select className={styles.paymentFilter} aria-label="Payment method" value={filterMethod} disabled={!filterFiat} onChange={event => setFilterMethod(event.target.value)}>
            <option value="">All Payment Methods</option>
            {[...new Set(availableMethods.map(method => method.name))].map(name => <option key={name}>{name}</option>)}
          </select>
          <div className={styles.filterActions}>
            <button className={styles.filterButton} type="submit" disabled={!filterFiat}>
              <i className="fa-solid fa-filter" aria-hidden="true" /> Filter
              {activeFilterCount > 0 && <span>{activeFilterCount}</span>}
            </button>
            <button className={styles.filterButton} type="button" aria-label="Refresh ads" title="Refresh ads"
              disabled={!filterFiat || loading} onClick={() => void fetchAllAds(page)}>
              <i className="fa-solid fa-arrows-rotate" aria-hidden="true" />
            </button>
            <button className={styles.filterButton} type="button" disabled={!filterAmount && !filterMethod} onClick={() => {
              setFilterAmount('');
              setDebouncedAmount('');
              setFilterMethod('');
            }}>Clear filters</button>
          </div>
        </form>

        <div className={styles.tableWrap}>
          <table className={styles.table} aria-label={`${side} USD ads`} aria-busy={loading}>
            <thead>
              <tr><th scope="col">Merchant</th><th scope="col">Price{filterFiat ? ` (${filterFiat})` : ''}</th>
                <th scope="col">Available / Limits</th><th scope="col">Payment Methods</th>
                <th scope="col">Completion</th><th scope="col">Payment Time</th><th scope="col">Status</th><th scope="col">Action</th></tr>
            </thead>
            <tbody>
              {!filterFiat || loading || loadError || !ads.length ? (
                <tr><td className={styles.empty} colSpan={8} role="status">
                  {!filterFiat ? 'Select a currency to browse ads.' : loading ? 'Loading ads…'
                    : loadError ? 'Could not load ads. Try refreshing.' : 'No ads match these filters.'}
                </td></tr>
              ) : ads.map(ad => {
                const name = ad.merchant?.full_name || ad.user?.name || 'Merchant';
                const accountAvatar = marketplaceAvatarUrl(ad.user?.avatar);
                const avatar = marketplaceAvatarUrl(ad.merchant_avatar_url || ad.merchant?.avatar) || accountAvatar;
                const asset = formatUsdLabel(ad.asset);
                const paymentMinutes = Number(ad.payment_time_limit);
                const paymentSpeed = paymentMinutes > 0 && paymentMinutes <= 20
                  ? (paymentMinutes <= 15 ? "Fastest" : "Fast")
                  : null;
                return (
                  <tr key={ad.id}>
                    <th scope="row">
                      <div className={styles.merchant} data-tier-color={ad.merchant_tier?.color.toLowerCase()}>
                        <span className={styles.avatar}>
                          {name.slice(0, 1).toUpperCase()}
                          {avatar && (
                            <img key={JSON.stringify([avatar, accountAvatar])} src={avatar} alt="" onError={event => {
                              const image = event.currentTarget;
                              if (accountAvatar && image.getAttribute('src') !== accountAvatar) {
                                image.src = accountAvatar;
                              } else {
                                image.hidden = true;
                              }
                            }} />
                          )}
                          <span className={`${styles.onlineDot} ${!ad.is_online ? styles.offlineDot : ""}`} role="img" aria-label={ad.is_online ? "Online" : "Offline"} title={ad.is_online ? "Online" : "Offline"} />
                        </span>
                        <div>
                          <div className={styles.merchantName}>
                            <strong>{name}</strong>
                            {ad.merchant_verified && <span className={styles.verified} role="img" aria-label="Verified merchant" title="Verified merchant"><i className="fa-solid fa-check" aria-hidden="true" /></span>}
                          </div>
                          {ad.merchant_tier && (
                            <span className={styles.tierBadge}>
                              <i className={ad.merchant_tier.icon} aria-hidden="true" />
                              <span>{ad.merchant_tier.name}</span>
                              {ad.merchant_tier.level_label && <span className={styles.tierLevel}>{ad.merchant_tier.level_label}</span>}
                            </span>
                          )}
                          <small className={styles.merchantStats}>
                            <span>{(ad.completed_orders ?? 0).toLocaleString()} Orders</span>
                            {ad.completion_rate != null && <><span className={styles.statsDivider} aria-hidden="true">|</span><span>{ad.completion_rate}%</span></>}
                          </small>
                        </div>
                      </div>
                    </th>
                    <td data-label="Price">
                      <strong className={styles.price}>{formatAmount.format(Number(ad.market_price ?? ad.fixed_price))}</strong> <span className={styles.priceCurrency}>{ad.with_fiat}</span>
                      {asset === "USD" && <small>= $1.00</small>}
                    </td>
                    <td data-label="Available / Limits">
                      <strong>{formatAmount.format(Number(ad.total_amount))} {asset}</strong>
                      <small>Limits: {formatMerchantAdLimits(ad, 0)}</small>
                    </td>
                    <td data-label="Payment Methods">
                      <div className={styles.methods}>
                        {getAdPaymentMethods(ad).filter(method => paymentMethodMatches(method, filterMethod)).map(method => <PaymentMethodLabel key={method.id} method={method} />)}
                      </div>
                    </td>
                    <td data-label="Completion">
                      <strong className={styles.marketStat}>
                        {ad.completion_rate == null ? '—' : <><i className={`fa-regular fa-thumbs-up ${styles.completionIcon}`} aria-hidden="true" />{ad.completion_rate}%</>}
                      </strong>
                      {ad.positive_review_rate != null && (
                        <small className={styles.marketStatDetail} aria-label={`${ad.positive_review_rate}% positive from ${ad.review_count ?? 0} reviews`}>
                          ({(ad.review_count ?? 0).toLocaleString()}) <i className="fa-solid fa-star" aria-hidden="true" /> {ad.positive_review_rate}%
                        </small>
                      )}
                    </td>
                    <td data-label="Payment Time">
                      <strong className={styles.marketStat}>{paymentMinutes > 0 ? `${paymentMinutes} Min` : '—'}</strong>
                      {paymentSpeed && <small className={styles.marketStatDetail}><i className="fa-solid fa-bolt" aria-hidden="true" /> {paymentSpeed}</small>}
                    </td>
                    <td data-label="Status"><span className={`${styles.statusBadge} ${ad.is_online ? styles.statusOnline : styles.statusOffline}`}>{ad.is_online ? "Online" : "Offline"}</span></td>
                    <td data-label="Action">
                      <button className={styles.tradeAction} type="button" onClick={() => openAd(ad)}>{side} {asset}</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {meta && <div className={styles.paginationBar}>
          {!loading && <Pagination meta={meta} onPageChange={handlePageChange} />}
          <label>Show <select aria-label="Ads per page" value={perPage} onChange={event => setPerPage(Number(event.target.value) as 10 | 20 | 50)}>
            <option value={10}>10</option><option value={20}>20</option><option value={50}>50</option>
          </select> ads per page</label>
        </div>}
      </section>

      {isModalOpen && selectedAd && (
        <AddSellModel onClose={() => setIsModalOpen(false)} ad={selectedAd} selectedPaymentMethod={filterMethod} />
      )}
      {buyModalOpen && selectedAd && (
        <P2PBuyModal onClose={() => setBuyModalOpen(false)} ad={selectedAd} selectedPaymentMethod={filterMethod} />
      )}
    </div>
  );
}
