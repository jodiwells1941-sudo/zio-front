"use client";

import { getTrades, updateTradeStatus } from "@/app/api/trade";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { getUserInfo } from "@/utils/auth";
import { getTradeEcho } from "@/utils/tradeEcho";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Trade {
  id: number;
  type: string;
  /** `p2p_orders.side` — which flow this order is (distinct from list `type`). */
  details_url?: string;
  order_side?: 'buy' | 'sell';
  /** Allowed actions for the current user (e.g. `[2, 3]` when ad owner may approve/reject). */
  status_list?: number[];
  asset: string;
  date: string;
  pending_time_limit?: string | null;
  payment_expires_at?: string | null;
  bonus_amount?: number | string | null;
  charge_amount?: number | string | null;
  orderNumber: string;
  price: string;
  cryptoAmount: string;
  cryptoValue: string;
  counterparty: string;
  status: number;
  status_text: string;
  isCustomer: boolean;
}

type ActiveTab = 'all' | 'completed' | 'cancelled' | 'buy' | 'sell';

const maskOrderId = (value: string) => {
  const id = value.trim();
  const prefix = id.match(/^[A-Za-z]+/)?.[0] ?? id.slice(0, 3);
  return id.length > prefix.length + 3 ? `${prefix}**${id.slice(-3)}` : id;
};

// ─── Status badge helper ──────────────────────────────────────────────────────

const getStatusUI = (trade: Trade): { text: string; className: string } => {
  const { status, type } = trade;
  switch (status) {
    case 1:  return {
      text: type === "Sell" ? "Waiting for Approved" : "Pending",
      className: "trade-status-pending",
    };
    case 2:  return { text: "Approved",           className: "trade-status-approved"  };
    case 3:  return { text: "Rejected",           className: "trade-status-cancelled" };
    case 4:  return { text: "Refunded",           className: "trade-status-cancelled" };
    case 5:  return { text: "Payment sent",       className: "trade-status-progress"  };
    case 6:  return { text: "Payment received",   className: "trade-status-progress"  };
    case 7:  return { text: "Rejected",  className: "trade-status-cancelled" };
    case 8:  return { text: "Cancelled", className: "trade-status-cancelled" };
    case 9:  return { text: "Completed",          className: "trade-status-completed" };
    case 10: return { text: "Appealed",           className: "trade-status-claimed" };
    default: return { text: "Unknown",            className: ""                       };
  }
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdsTable() {
  const [trades,    setTrades]    = useState<Trade[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [syncing,   setSyncing]   = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('all');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [error, setError] = useState('');

  // Filters
  const [search,   setSearch]   = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate,   setToDate]   = useState("");
  const [appliedFilters, setAppliedFilters] = useState({ search: '', fromDate: '', toDate: '' });

  // Pagination
  const [page,     setPage]     = useState(1);
  const [lastPage, setLastPage] = useState(1);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // ─── Fetch ──────────────────────────────────────────────────────────────────

  const fetchTrades = useCallback(async (silent = false) => {
    try {
      silent ? setSyncing(true) : setLoading(true);
      setError('');

      const params = {
        page,
        ...(activeTab !== 'all' ? { tab: activeTab } : {}),
        ...(appliedFilters.search ? { search: appliedFilters.search } : {}),
        ...(appliedFilters.fromDate ? { from_date: appliedFilters.fromDate } : {}),
        ...(appliedFilters.toDate ? { to_date: appliedFilters.toDate } : {}),
      };

      const res = await (getTrades as (args?: Record<string, string | number>) => Promise<unknown>)(params);

      const paginated = (res as any)?.data;
      setTrades(paginated?.data ?? paginated ?? []);
      setLastPage(paginated?.last_page ?? 1);
    } catch (e) {
      console.error(e);
      setError('Could not load orders. Please try again.');
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, [page, activeTab, appliedFilters]);

  useEffect(() => {
    void fetchTrades();
  }, [fetchTrades]);

  useEffect(() => {
    const refresh = () => { if (!document.hidden) void fetchTrades(true); };
    window.addEventListener('focus', refresh);
    const poll = window.setInterval(refresh, 20000);
    return () => { window.removeEventListener('focus', refresh); window.clearInterval(poll); };
  }, [fetchTrades]);

  // Live refresh when a new P2P order is created (Reverb → private user.{id})
  useEffect(() => {
    const me = getUserInfo();
    const uid = me?.id != null ? Number(me.id) : NaN;
    if (!Number.isFinite(uid) || uid < 1) return;

    const echo = getTradeEcho();
    if (!echo) return;

    const channel = echo.private(`user.${uid}`);
    const onListUpdate = () => {
      void fetchTrades(true);
    };
    channel.listen(".p2p-orders-list.updated", onListUpdate);

    return () => {
      channel.stopListening(".p2p-orders-list.updated", onListUpdate);
    };
  }, [fetchTrades]);

  // ─── Filter / Reset ──────────────────────────────────────────────────────────

  const handleFilter = () => {
    setAppliedFilters({ search: search.trim(), fromDate, toDate });
    setPage(1);
  };

  const resetFilter = () => {
    setSearch("");
    setFromDate("");
    setToDate("");
    setAppliedFilters({ search: '', fromDate: '', toDate: '' });
    setPage(1);
  };

  // ─── Sync button ─────────────────────────────────────────────────────────────

  const handleSync = () => fetchTrades(true);

  // ─── Status update with Swal ─────────────────────────────────────────────────

  const handleStatusUpdate = async (trade: Trade, newStatus: number, label: string) => {
    const result = await Swal.fire({
      title: `${label} Trade?`,
      icon: "warning",
      html: `Are you sure you want to <strong>${label.toLowerCase()}</strong> order <strong>${trade.orderNumber}</strong>?`,
      showCloseButton: true,
      showCancelButton: true,
      confirmButtonText: `Yes, ${label}!`,
      cancelButtonText: "Cancel",
      confirmButtonColor: newStatus === 3 ? "#dc3545" : "#198754",
      cancelButtonColor: "#6c757d",
    });

    if (!result.isConfirmed) return;

    try {
      await updateTradeStatus(trade.id, newStatus);
      Swal.fire({
        title: "Updated!",
        text: `Trade has been ${label.toLowerCase()}d.`,
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
      fetchTrades(true);
    } catch (e: any) {
      Swal.fire("Error!", e?.response?.data?.message ?? "Failed to update.", "error");
    }
  };

  // ─── Client-side tab filter ───────────────────────────────────────────────────

  const filteredTrades = trades;

  const getTimeLeft = (trade: Trade) => {
    if (![1, 2, 5].includes(trade.status)) return null;
    const deadline = trade.status === 1 ? trade.pending_time_limit : trade.payment_expires_at;
    if (!deadline) return null;
    const seconds = Math.max(0, Math.ceil((Date.parse(deadline) - nowMs) / 1000));
    if (!Number.isFinite(seconds)) return null;
    return seconds === 0 ? 'Time ended' : `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  };

  const getNextStep = (trade: Trade) => {
    if (trade.status === 1) return 'Review request';
    if (trade.status === 2) return trade.type === 'Buy' ? 'Payment' : 'Waiting for payment';
    if (trade.status === 5) return trade.type === 'Sell' ? 'Confirm payment' : 'Payment proof';
    return null;
  };

  // ─── Action buttons per status ────────────────────────────────────────────────

  const renderActions = (trade: Trade) => {
    const sl = trade.status_list ?? [];

    // Status 1 (Pending) → Approve / Reject when backend allows this user
    if (trade.status === 1) {
      const canApr = sl.includes(2);
      const canRej = sl.includes(3);
      if (!canApr && !canRej) {
        return null;
      }
      return (
        <div className="d-flex gap-1 flex-wrap">
          {canApr && (
            <button
              className="btn btn-success btn-sm"
              type="button"
              onClick={() => handleStatusUpdate(trade, 2, 'Approve')}
            >
              Approve
            </button>
          )}
          {canRej && (
            <button
              className="btn btn-danger btn-sm"
              type="button"
              onClick={() => handleStatusUpdate(trade, 3, 'Reject')}
            >
              Reject
            </button>
          )}
        </div>
      );
    }

    // Status 5 → release / complete when API allows (or legacy: ad owner row)
    if (trade.status === 5) {
      const canComplete = sl.includes(6) || (sl.length === 0 && trade.isCustomer);
      if (!canComplete) {
        return null;
      }
      return (
        <button
          className="btn btn-primary btn-sm"
          type="button"
          onClick={() => handleStatusUpdate(trade, 6, 'Complete')}
        >
          Complete
        </button>
      );
    }

    return null;
  };

  /**
   * Fiat payer after approve uses P2PTransferCard (`/wallet/p2p`).
   * Crypto seller / fiat receiver for release step uses BuyerPaymentCard (`/wallet/sell`).
   */
  const getTradeDetailsPath = (trade: Trade) => {
    if (trade.details_url) return trade.details_url;
    const side = trade.order_side;
    if (side === 'buy' || side === 'sell') {
      const useP2p =
        (side === 'buy' && !trade.isCustomer) || (side === 'sell' && trade.isCustomer);
      return useP2p
        ? `/dashboard/wallet/p2p?trade_id=${trade.id}`
        : `/dashboard/wallet/sell?trade_id=${trade.id}`;
    }
    if (trade?.isCustomer && trade.type === 'Sell') return `/dashboard/wallet/p2p?trade_id=${trade.id}`;
    if (trade?.isCustomer && trade.type === 'Buy') return `/dashboard/wallet/sell?trade_id=${trade.id}`;
    if (!trade?.isCustomer && trade.type === 'Buy') return `/dashboard/wallet/p2p?trade_id=${trade.id}`;
    return `/dashboard/wallet/sell?trade_id=${trade.id}`;
  };

  // ─── Copy helper ─────────────────────────────────────────────────────────────

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  // ─── Render ───────────────────────────────────────────────────────────────────  

  return (
    <div>

      {/* ── Toolbar ── */}
      <div className="trades-toolbar">
        <div className="trades-filter-tabs">
          {(['all', 'completed', 'cancelled', 'buy', 'sell'] as ActiveTab[]).map(tab => (
            <button
              key={tab}
              className={`filter-tab-btn ${activeTab === tab ? 'active' : ''}`}
              type="button"
              onClick={() => { setActiveTab(tab); setPage(1); }}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        <div className="trades-actions d-flex gap-2">
          {/* Sync button */}
          <button
            className="btn btn-outline-secondary btn-sm bg-light-white d-flex align-items-center gap-1"
            type="button"
            onClick={handleSync}
            disabled={syncing}
            title="Refresh trades"
          >
            <i className={`fa-solid fa-rotate-right ${syncing ? 'fa-spin' : ''}`} />
            <span className="d-none d-md-inline">{syncing ? 'Syncing...' : 'Sync'}</span>
          </button>

          {/* Create Ad */}
          <Link href="/dashboard/ads" className="btn btn-warning btn-sm d-flex align-items-center gap-1">
            <i className="fa-solid fa-plus" />
            <span className="d-none d-md-inline">Ads Create</span>
          </Link>
        </div>
      </div>

      {/* ── Filter Bar ── */}
      <div className="trades-filter-bar">
        <div className="filter-date-row">
          <input
            type="date"
            className="form-control-custom filter-date-input"
            value={fromDate}
            onChange={e => setFromDate(e.target.value)}
          />
          <span className="filter-date-arrow">
            <i className="fa-solid fa-arrow-right" />
          </span>
          <input
            type="date"
            className="form-control-custom filter-date-input"
            value={toDate}
            onChange={e => setToDate(e.target.value)}
          />
          <span className="filter-date-icon">
            <i className="fa-regular fa-calendar" />
          </span>
        </div>

        <input
          type="text"
          className="form-control-custom filter-search"
          placeholder="Search order no."
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleFilter()}
        />

        <button className="btn btn-primary btn-sm" onClick={handleFilter}>
          Filter
        </button>

        <button className="btn-reset" type="button" onClick={resetFilter}>
          Reset
        </button>
      </div>

      {/* ── Desktop Table ── */}
      {error && <div className="user-orders-error" role="alert">{error} <button type="button" onClick={() => void fetchTrades()}>Retry</button></div>}
      {loading ? (
        <p className="user-orders-empty">Loading orders…</p>
      ) : filteredTrades.length === 0 ? (
        <p className="user-orders-empty">{error ? 'Orders are temporarily unavailable.' : 'No orders found for this view.'}</p>
      ) : (
        <>
          <div className="d-none d-lg-block user-orders-table-wrap">
            <table className="trades-table">
              <thead>
                <tr>
                  <th>Type / Date</th>
                  <th>Order ID</th>
                  <th>Price</th>
                  <th>Amount</th>
                  <th>Commission / Fee</th>
                  <th>Counterparty</th>
                  <th>Status</th>
                  <th>Next step</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredTrades.map(trade => {
                  const statusUI = getStatusUI(trade);
                  const timeLeft = getTimeLeft(trade);
                  const adjustment = Number(trade.type === 'Buy' ? trade.bonus_amount : trade.charge_amount);
                  return (
                    <tr key={trade.id}>

                      {/* Type / Date */}
                      <td className="trade-type-date">
                        <span className={`user-orders-side user-orders-side--${trade.type.toLowerCase()}`}>
                          {trade.type} USD
                        </span>
                        <div className="trade-date">{trade.date}</div>
                      </td>

                      {/* Order Number */}
                      <td>
                        <div className="trade-order-cell">

                          <Link href={getTradeDetailsPath(trade)} className="trade-link">
                            {maskOrderId(trade.orderNumber)}
                          </Link>

                          <button
                            className="trade-copy-icon"
                            type="button"
                            onClick={() => copyText(trade.orderNumber)}
                            title="Copy order number"
                          >
                            <i className="fa-regular fa-copy" />
                          </button>
                        </div>
                      </td>
                      
                      {/* Price */}
                      <td>{trade.price}</td>

                      {/* Fiat / Crypto */}
                      <td>
                        <strong className="user-orders-amount">{trade.cryptoAmount}</strong>
                        <div className="trade-crypto-sub">{trade.cryptoValue}</div>
                      </td>

                      <td><span className={trade.type === 'Buy' ? 'user-orders-bonus' : 'user-orders-fee'}>{trade.type === 'Buy' ? '+' : '−'}{Number.isFinite(adjustment) ? Math.abs(adjustment).toFixed(2) : '0.00'} USD</span></td>

                      {/* Counterparty */}
                      <td>
                        <div className="trade-counterparty-cell">
                          <Link href={`/dashboard/chat?trade_id=${trade.id}`} className="trade-link">
                            {trade.counterparty}
                            <span className="trade-chat-icon">
                              <i className="fa-regular fa-comment" />
                            </span>
                          </Link>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="trade-status-cell">
                        <span className={statusUI.className}>{statusUI.text}</span>
                      </td>

                      <td><div className={`user-orders-next-step${timeLeft === 'Time ended' ? ' is-expired' : ''}`}>{getNextStep(trade) ?? '—'}{timeLeft && <strong>{timeLeft}</strong>}</div></td>

                      {/* Action — driven by status_list so approve/reject match detail API */}
                      <td>
                        <div className="trade-list-actions">
                          <Link href={getTradeDetailsPath(trade)} className="trade-list-view">
                            View <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
                          </Link>
                          {renderActions(trade)}
                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* ── Mobile Cards ── */}
          <div className="d-lg-none">
            {filteredTrades.map(trade => {
              const statusUI = getStatusUI(trade);
              const timeLeft = getTimeLeft(trade);
              const adjustment = Number(trade.type === 'Buy' ? trade.bonus_amount : trade.charge_amount);
              return (
                <div className="card mb-4" key={trade.id}>

                  <div className="d-flex justify-content-between align-items-center">
                    <span className={trade.type === 'Sell' ? 'trade-type-sell' : 'trade-type-buy'}>
                      {trade.type}{' '}
                      <span className="text-white fw-7 text-xs">{trade.asset}</span>
                    </span>
                    <span className={statusUI.className}>{statusUI.text}</span>
                  </div>

                  <div className="d-flex justify-content-between mt-3">
                    <span className="text-white-50">Amount</span>
                    <span>{trade.cryptoAmount}</span>
                  </div>

                  <div className="d-flex justify-content-between mt-3">
                    <span className="text-white-50">Price</span>
                    <span>{trade.price}</span>
                  </div>

                  <div className="d-flex justify-content-between mt-3">
                    <span className="text-white-50">Total Quantity</span>
                    <span>{trade.cryptoValue}</span>
                  </div>

                  <div className="d-flex justify-content-between mt-3">
                    <span className="text-white-50">{trade.type === 'Buy' ? 'Commission' : 'Fee'}</span>
                    <span className={trade.type === 'Buy' ? 'user-orders-bonus' : 'user-orders-fee'}>{trade.type === 'Buy' ? '+' : '−'}{Number.isFinite(adjustment) ? Math.abs(adjustment).toFixed(2) : '0.00'} USD</span>
                  </div>

                  {getNextStep(trade) && <div className="d-flex justify-content-between mt-3">
                    <span className="text-white-50">Next step</span>
                    <span className={timeLeft === 'Time ended' ? 'user-orders-time-expired' : ''}>{getNextStep(trade)}{timeLeft ? ` · ${timeLeft}` : ''}</span>
                  </div>}

                  <div className="d-flex justify-content-between mt-3">
                    <span className="text-white-50">Order</span>
                    <div className="trade-order-cell">
                      <Link href={getTradeDetailsPath(trade)} className="text-xs">
                        {maskOrderId(trade.orderNumber)}
                      </Link>
                      <button
                        className="trade-copy-icon"
                        type="button"
                        onClick={() => copyText(trade.orderNumber)}
                      >
                        <i className="fa-regular fa-copy" />
                      </button>
                    </div>
                  </div>

                  <div className="d-flex justify-content-between mt-3">
                    <div className="trade-counterparty-cell">
                      <Link href={`/dashboard/chat?trade_id=${trade.id}`} className="text-xs text-white-50">
                        {trade.counterparty}
                      </Link>
                      <span className="trade-chat-icon">
                        <i className="fa-solid fa-message text-white" />
                      </span>
                    </div>
                    <div className="trade-date">{trade.date}</div>
                  </div>

                  {/* Mobile action buttons */}
                  <div className="trade-list-actions mt-3">
                    <Link href={getTradeDetailsPath(trade)} className="trade-list-view">
                      View order <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
                    </Link>
                    {renderActions(trade)}
                  </div>

                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ── Pagination ── */}
      <div className="d-flex justify-content-center align-items-center mt-4 gap-2">
        <button
          className="btn btn-secondary btn-sm"
          disabled={page === 1}
          onClick={() => setPage(p => p - 1)}
        >
          <i className="fa-solid fa-chevron-left" />
        </button>

        <span className="text-muted small text-reset">Page {page} / {lastPage}</span>

        <button
          className="btn btn-secondary btn-sm"
          disabled={page === lastPage}
          onClick={() => setPage(p => p + 1)}
        >
          <i className="fa-solid fa-chevron-right" />
        </button>
      </div>

    </div>
  );
}
