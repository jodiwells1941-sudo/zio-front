"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getLocalOrderHistory, getMerchantOrderHistory } from "@/app/api/trade";
import { getUserInfo } from "@/utils/auth";
import { getTradeEcho } from "@/utils/tradeEcho";
import { maskOrderId } from "./my-orders/orderListUi";
import "./localHistory.css";
import "./localBuySell.css";

type Side = "buy" | "sell";
type Row = {
  id: number; order_id: string; side: Side; order_side: Side; status: string;
  asset: string | null; fiat: string | null;
  asset_amount: string | number; fiat_amount: string | number; unit_price: string | number;
  bonus_amount: string | number | null; charge_amount: string | number | null;
  asset_total: number; payment_method: string | null;
  created_at: string | null; payment_sent_at: string | null;
  payment_received_at: string | null; completed_at: string | null;
  details_url?: string | null;
};
type Summary = {
  asset: string; fiat: string; orders_count: number | string;
  asset_received: number | string; asset_paid: number | string;
  fiat_received: number | string; fiat_paid: number | string;
  bonus_received: number | string; fee_paid: number | string;
};
type HistoryPayload = {
  records: { data: Row[]; current_page: number; last_page: number; per_page: number; total: number };
  total: number; settled: Summary[];
};

const moneyFormatOptions = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  roundingMode: "trunc",
} as const;
const moneyFormat = new Intl.NumberFormat(undefined, moneyFormatOptions);
const money = (value: number | string | null | undefined, currency?: string | null) => {
  const amount = Number(value ?? 0);
  return `${moneyFormat.format(Number.isFinite(amount) ? amount : 0)} ${currency || ""}`.trim();
};
const dateTime = (value: string | null) => value ? new Date(value).toLocaleString() : "—";
const statusLabel = (value: string) => ({ payment_sent: "Payment sent", payment_received: "Payment confirmed" }[value] || value.replaceAll("_", " "));

export default function LocalHistory({ merchant = false }: { merchant?: boolean }) {
  const [draft, setDraft] = useState({ search: "", from_date: "", to_date: "", side: "", status: "" });
  const [filters, setFilters] = useState(draft);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [payload, setPayload] = useState<HistoryPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  const fetchHistory = useCallback(async () => {
    setError("");
    try {
      const params: Record<string, string | number> = { page, per_page: perPage };
      for (const [key, value] of Object.entries(filters)) if (value) params[key] = value;
      const response = await (merchant ? getMerchantOrderHistory(params) : getLocalOrderHistory(params));
      setPayload(response.data as HistoryPayload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load history.");
    } finally {
      setLoading(false);
    }
  }, [filters, page, perPage, merchant]);

  useEffect(() => { void fetchHistory(); }, [fetchHistory, revision]);
  useEffect(() => {
    const uid = Number(getUserInfo()?.id);
    if (!Number.isFinite(uid) || uid < 1) return;
    const echo = getTradeEcho();
    if (!echo) return;
    const channelName = `user.${uid}`;
    const channel = echo.private(channelName);
    const refresh = () => setRevision(value => value + 1);
    channel.listen(".p2p-orders-list.updated", refresh);
    return () => { channel.stopListening(".p2p-orders-list.updated", refresh); };
  }, []);

  const applyFilters = (event: React.FormEvent) => {
    event.preventDefault();
    if (draft.from_date && draft.to_date && draft.from_date > draft.to_date) {
      setError("The start date must be before the end date."); return;
    }
    setLoading(true); setPage(1); setFilters({ ...draft });
  };
  const reset = () => { const empty = { search: "", from_date: "", to_date: "", side: "", status: "" }; setDraft(empty); setFilters(empty); setPage(1); setLoading(true); };
  const title = merchant ? "Buy & Sell History" : "All Buy & Sell History";
  const rows = payload?.records?.data || [];
  const pageCount = payload?.records?.last_page || 1;

  return <main className={`local-history-page${merchant ? " merchant-history-page" : ""}`}>
    <header className="local-history-heading">
      <span className="local-history-heading-icon"><i className="fa-solid fa-clock-rotate-left" aria-hidden="true" /></span>
      <div><span className="local-history-eyebrow">{merchant ? "MERCHANT P2P" : "LOCAL BUY & SELL"}</span><h1>{title}</h1>
        <p>{merchant ? "Orders on your merchant ads, with settled amounts calculated from completed trades." : "Your local orders, with settled amounts calculated from completed trades."}</p></div>
    </header>

    <nav className="local-history-tabs" aria-label="History pages">
      <Link className="active" href={merchant ? "/dashboard/merchant/history" : "/dashboard/local-buy-sell/history"}>Buy &amp; Sell History</Link>
    </nav>

    <form className="local-history-filters" onSubmit={applyFilters}>
      <label>Order ID<input value={draft.search} onChange={e => setDraft({ ...draft, search: e.target.value })} placeholder="Search order ID" /></label>
      <label>From<input type="date" value={draft.from_date} onChange={e => setDraft({ ...draft, from_date: e.target.value })} /></label>
      <label>To<input type="date" value={draft.to_date} onChange={e => setDraft({ ...draft, to_date: e.target.value })} /></label>
      <label>My side<select value={draft.side} onChange={e => setDraft({ ...draft, side: e.target.value })}><option value="">All sides</option><option value="buy">Buy</option><option value="sell">Sell</option></select></label>
      <label>Status<select value={draft.status} onChange={e => setDraft({ ...draft, status: e.target.value })}><option value="">All statuses</option>{["pending", "approved", "payment_sent", "payment_received", "completed", "appealed", "cancelled", "rejected", "refunded"].map(status => <option key={status} value={status}>{statusLabel(status)}</option>)}</select></label>
      <div className="local-history-filter-actions"><button type="submit">Apply</button><button type="button" onClick={reset}>Reset</button></div>
    </form>

    {error && <div className="local-history-error" role="alert">{error} <button type="button" onClick={() => setRevision(v => v + 1)}>Retry</button></div>}

    <section className="local-history-overview" aria-label="Filtered history totals">
      <div className="local-history-count"><span>Matching orders</span><strong>{payload?.total ?? 0}</strong><small>Across all matching pages</small></div>
      <div className="local-history-count"><span>Completed orders</span><strong>{(payload?.settled || []).reduce((sum, item) => sum + Number(item.orders_count), 0)}</strong><small>Only these count in totals</small></div>
      {(payload?.settled || []).map(item => <div className="local-history-summary" key={`${item.asset}:${item.fiat}`}>
        <strong>{item.asset} / {item.fiat}</strong>
        <div><span>Asset received</span><b>{money(item.asset_received, item.asset)}</b></div>
        <div><span>Asset paid</span><b>{money(item.asset_paid, item.asset)}</b></div>
        <div><span>Fiat received</span><b>{money(item.fiat_received, item.fiat)}</b></div>
        <div><span>Fiat paid</span><b>{money(item.fiat_paid, item.fiat)}</b></div>
        <small>Includes {money(item.bonus_received, item.asset)} bonus received and {money(item.fee_paid, item.asset)} fee paid.</small>
      </div>)}
    </section>

    <section className="lbs-card lbs-history-card local-history-orders" aria-label={title} aria-busy={loading}>
      <header className="lbs-card-head">
        <span className="lbs-card-icon" aria-hidden="true"><i className="fa-solid fa-clock-rotate-left" /></span>
        <h2 className="lbs-card-title">{title}</h2>
        <span className="local-history-record-count ms-auto" role="status">{loading ? "Loading…" : `${payload?.records?.total ?? 0} records`}</span>
      </header>
      {rows.length === 0 ? (
        <div className="lbs-card-empty">{loading ? "Loading orders…" : error ? "Could not load orders." : "No orders match these filters."}</div>
      ) : (
        <div className="lbs-card-scroll">
          <table className="lbs-history-table" aria-label={title}>
            <thead>
              <tr>
                <th scope="col">Type</th>
                <th scope="col">Order ID</th>
                <th scope="col" className="lbs-history-money">Amount</th>
                <th scope="col" className="lbs-history-money">Price / Asset</th>
                <th scope="col" className="lbs-history-money">Asset Amount</th>
                <th scope="col" className="lbs-history-money">Fee / Bonus</th>
                <th scope="col" className="lbs-history-money">Total Asset</th>
                <th scope="col">Method</th>
                <th scope="col">Status</th>
                <th scope="col">Order Created</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => {
                const isBuy = row.side === "buy";
                const asset = row.asset === "USDT" ? "USD" : row.asset;
                const path = merchant ? row.details_url : `/dashboard/local-buy-sell/my-orders/${row.order_side === "buy" ? "buy-view" : "sell-view"}/?trade_id=${row.id}`;
                return (
                  <tr key={row.id}>
                    <td><span className={`lbs-type-badge lbs-type-badge--${row.side}`}>{isBuy ? "Buy" : "Sell"}</span></td>
                    <th scope="row"><Link className="local-history-order-link" href={path || "#"}>{maskOrderId(row.order_id)} <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" /></Link></th>
                    <td className="lbs-history-money">{money(row.fiat_amount, row.fiat)}</td>
                    <td className="lbs-history-money">{money(row.unit_price, row.fiat)}</td>
                    <td className="lbs-history-money">{money(row.asset_amount, asset)}</td>
                    <td className="lbs-history-money">
                      {merchant ? <>
                        <span className="lbs-history-bonus">+{money(row.bonus_amount, asset)} bonus</span><br />
                        <span className="lbs-history-fee">−{money(row.charge_amount, asset)} charge</span>
                      </> : <span className={isBuy ? "lbs-history-bonus" : "lbs-history-fee"}>
                        <span className="visually-hidden">{isBuy ? "Bonus " : "Fee "}</span>
                        {isBuy ? "+" : "−"}{money(Math.abs(Number(isBuy ? row.bonus_amount : row.charge_amount)), asset)}
                      </span>}
                    </td>
                    <td className="lbs-history-money"><strong title={isBuy ? "Asset received on completion" : "Asset paid on completion"}>{money(row.asset_total, asset)}</strong></td>
                    <td>{row.payment_method || "—"}</td>
                    <td><span className={`lbs-history-status local-history-order-status ${row.status}`}>{statusLabel(row.status)}</span></td>
                    <td>{row.created_at ? <time dateTime={row.created_at}>{dateTime(row.created_at)}</time> : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <nav className="lbs-recent-pagination" aria-label="Order history pages">
          <label>Rows per page <select aria-label="Rows per page" value={perPage} disabled={loading} onChange={event => { setPerPage(Number(event.target.value)); setPage(1); setLoading(true); }}>
            {[10, 20, 50, 100].map(limit => <option key={limit} value={limit}>{limit}</option>)}
          </select></label>
          <span>Page {payload?.records?.current_page ?? page} of {pageCount}</span>
          <div className="lbs-recent-pages">
            <button type="button" disabled={page <= 1 || loading} onClick={() => { setPage(p => p - 1); setLoading(true); }} aria-label="Previous page"><i className="fa-solid fa-chevron-left" aria-hidden="true" /></button>
            <button type="button" disabled={page >= pageCount || loading} onClick={() => { setPage(p => p + 1); setLoading(true); }} aria-label="Next page"><i className="fa-solid fa-chevron-right" aria-hidden="true" /></button>
          </div>
      </nav>
    </section>
  </main>;
}
