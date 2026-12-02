'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getMyLocalAds, type P2pAdsData } from '@/app/api/p2padsapi';

const moneyFormat = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type HistoryAd = P2pAdsData & {
  advertised_fiat_amount: number;
  history_fee_amount: number;
  history_bonus_amount: number;
  history_total_usd: number;
};
type HistoryPage = { data: HistoryAd[]; last_page: number };

export default function RequestHistoryCard() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<HistoryPage | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    let request = 0;
    async function load() {
      const current = ++request;
      try {
        const response = await getMyLocalAds({ page, without_orders: true });
        if (!active || current !== request) return;
        const data: HistoryPage = response.data;
        if (!Array.isArray(data?.data)) throw new Error('Invalid request history response');
        if (page > data.last_page) {
          setResult(null);
          setPage(data.last_page);
          return;
        }
        setResult(data);
        setError(false);
      } catch {
        if (active && current === request) setError(true);
      }
    }

    void load();
    const poll = window.setInterval(() => { if (!document.hidden) void load(); }, 15000);
    window.addEventListener('focus', load);
    return () => {
      active = false;
      window.clearInterval(poll);
      window.removeEventListener('focus', load);
    };
  }, [page, retry]);

  function changePage(nextPage: number) {
    setResult(null);
    setError(false);
    setPage(nextPage);
  }

  return (
    <section className="lbs-card lbs-history-card" aria-label="Request History">
      <header className="lbs-card-head">
        <span className="lbs-card-icon" aria-hidden="true"><i className="fa-solid fa-bullhorn" /></span>
        <h3 className="lbs-card-title">My Requests Without Orders</h3>
        <Link href="/dashboard/local-buy-sell/my-ads" className="lbs-card-link ms-auto">
          View My Ads <i className="fa-solid fa-arrow-right ms-1" aria-hidden="true" />
        </Link>
      </header>
      {error ? (
        <div className="lbs-card-empty" role="status">
          Could not load request history.
          <button type="button" className="lbs-card-tab" onClick={() => { setError(false); setRetry(value => value + 1); }}>Try again</button>
        </div>
      ) : !result ? (
        <div className="lbs-card-empty" role="status">Loading requests…</div>
      ) : result.data.length === 0 ? (
        <div className="lbs-card-empty">No requests without orders.</div>
      ) : (
        <div className="lbs-card-scroll">
          <table className="lbs-history-table" aria-label="Requests without orders">
            <thead>
              <tr>
                <th scope="col">Ad ID</th>
                <th scope="col">Type</th>
                <th scope="col">Currency</th>
                <th scope="col" className="lbs-history-money">Amount</th>
                <th scope="col" className="lbs-history-money">Price / USD</th>
                <th scope="col" className="lbs-history-money">USD Amount</th>
                <th scope="col" className="lbs-history-money">Fee / Bonus</th>
                <th scope="col" className="lbs-history-money">Total USD</th>
                <th scope="col">Payment Method</th>
                <th scope="col">Time Limit</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {result.data.map(ad => (
                <tr key={ad.id}>
                  <th scope="row">#{ad.id}</th>
                  <td><span className={`lbs-type-badge lbs-type-badge--${ad.type}`}>{ad.type === 'buy' ? 'Buy' : 'Sell'}</span></td>
                  <td>{ad.with_fiat}</td>
                  <td className="lbs-history-money">{moneyFormat.format(ad.advertised_fiat_amount)} {ad.with_fiat}</td>
                  <td className="lbs-history-money">{moneyFormat.format(ad.fixed_price)} {ad.with_fiat}</td>
                  <td className="lbs-history-money">{moneyFormat.format(ad.total_amount)} USD</td>
                  <td className="lbs-history-money">
                    {ad.type === 'buy' ? (
                      <span className="lbs-history-bonus" title="Estimated from current bonus tiers. Bonus is credited when an order settles.">
                        <span className="visually-hidden">Bonus </span>+{moneyFormat.format(Math.abs(ad.history_bonus_amount))} USD
                      </span>
                    ) : (
                      <span className="lbs-history-fee"><span className="visually-hidden">Fee </span>−{moneyFormat.format(Math.abs(ad.history_fee_amount))} USD</span>
                    )}
                  </td>
                  <td className="lbs-history-money"><strong>{moneyFormat.format(ad.history_total_usd)} USD</strong></td>
                  <td>{ad.payment_method?.sell_method?.name ?? '—'}</td>
                  <td>{ad.payment_time_limit ? `${ad.payment_time_limit} min` : '—'}</td>
                  <td><span className="lbs-history-status">Pending</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {result && !error && result.last_page > 1 && (
        <nav className="lbs-recent-pagination" aria-label="Request history pages">
          <span>Page {page} of {result.last_page}</span>
          <div className="lbs-recent-pages">
            <button type="button" disabled={page <= 1} onClick={() => changePage(page - 1)} aria-label="Previous page"><i className="fa-solid fa-chevron-left" aria-hidden="true" /></button>
            <button type="button" disabled={page >= result.last_page} onClick={() => changePage(page + 1)} aria-label="Next page"><i className="fa-solid fa-chevron-right" aria-hidden="true" /></button>
          </div>
        </nav>
      )}
    </section>
  );
}
