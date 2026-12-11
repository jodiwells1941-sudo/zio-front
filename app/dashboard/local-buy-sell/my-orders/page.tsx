"use client";

import { getLocalTrades, getTrade, updateTradeStatus } from "@/app/api/trade";
import Link from "next/link";
import { Fragment } from "react";
import { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { getUserInfo } from "@/utils/auth";
import { getTradeEcho } from "@/utils/tradeEcho";
import QuickBuyModal from "../create-ad/QuickBuyModal";
import QuickSellModal from "../create-ad/QuickSellModal";
import OrderUnreadBadge from "./OrderUnreadBadge";
import OrderStatusWithTimer, { OrderNextStep } from "./OrderStatusWithTimer";
import { formatRelativeTime, maskOrderId, STATUS_OPTIONS, type OrderSideFilter, type OrderStatusFilter } from "./orderListUi";
import './myOrders.css';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Trade {
  id: number;
  record_kind?: 'order' | 'ad';
  type: string;
  /** `p2p_orders.side` — which flow this order is (distinct from list `type`). */
  order_side?: 'buy' | 'sell';
  ad_id?: number | string | null;
  p2p_ad_id?: number | string | null;
  user_sell_method_id?: number | string | null;
  local_ad_id?: number | string | null;
  user_sell_method?: { id?: number | string | null } | null;
  local_ad?: { id?: number | string | null; ad_id?: number | string | null } | null;
  p2p_ad?: { id?: number | string | null; ad_id?: number | string | null } | null;
  /** Allowed actions for the current user (e.g. `[2, 3]` when ad owner may approve/reject). */
  status_list?: number[];
  asset: string;
  date: string;
  created_at?: string | null;
  orderNumber: string;
  price: string;
  price_label?: string | null;
  cryptoAmount: string;
  cryptoValue: string;
  bonus_amount?: number | string | null;
  charge_amount?: number | string | null;
  ad_fee_amount?: number | string | null;
  counterparty: string;
  unread_messages_count?: number;
  pending_time_limit?: string | null;
  payment_expires_at?: string | null;
  status: number;
  status_text: string;
  ad_status?: boolean;
  isCustomer: boolean;
}

const adjustmentFormat = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function OrderAdjustment({ trade }: { trade: Trade }) {
  if (trade.record_kind === 'ad') return <span className="text-white-50">—</span>;

  const isBuy = trade.type === 'Buy';
  const isPrepaidFee = trade.order_side === 'buy' && trade.isCustomer;
  const amount = Number((isBuy ? trade.bonus_amount : isPrepaidFee ? trade.ad_fee_amount : trade.charge_amount) ?? 0);
  const asset = trade.asset?.toUpperCase();
  const currency = !asset || asset === 'USDT' ? 'USD' : asset;

  return (
    <span className={`local-order-adjustment ${isBuy ? 'local-order-bonus' : 'local-order-fee'}`}>
      <span className="visually-hidden">{isBuy ? 'Bonus ' : 'Fee '}</span>
      {isBuy ? '+' : '−'}{adjustmentFormat.format(Math.abs(amount))} {currency}
    </span>
  );
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const getSourceAdId = (value: unknown): string | null => {
  if (!isRecord(value)) return null;

  const ad = isRecord(value.p2p_ad) ? value.p2p_ad : null;
  const localAd = isRecord(value.local_ad) ? value.local_ad : null;
  const userSellMethod = isRecord(value.user_sell_method) ? value.user_sell_method : null;
  const nestedData = isRecord(value.data) ? value.data : null;
  const id =
    value.ad_id ??
    value.p2p_ad_id ??
    value.user_sell_method_id ??
    value.local_ad_id ??
    userSellMethod?.id ??
    localAd?.id ??
    localAd?.ad_id ??
    ad?.id ??
    ad?.ad_id;

  if (typeof id === "string" || typeof id === "number") {
    const normalizedId = String(id).trim();
    if (normalizedId) return normalizedId;
  }

  return nestedData ? getSourceAdId(nestedData) : null;
};

const formatAdReference = (adId: string): string =>
  /^\d+$/.test(adId) ? `AD-${adId.padStart(6, "0")}` : `AD-${adId}`;

const getRecordPriority = (trade: Trade): number =>
  trade.record_kind === 'ad' ? 1 : trade.status === 9 ? 2 : 0;

// ─── Component ────────────────────────────────────────────────────────────────

export default function Page() {
  const [trades,    setTrades]    = useState<Trade[]>([]);
  const [resolvedAdIds, setResolvedAdIds] = useState<Record<number, string>>({});
  const [loading,   setLoading]   = useState(true);
  const [syncing,   setSyncing]   = useState(false);
  const [activeTab, setActiveTab] = useState<OrderSideFilter>('all');
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>('all');
  const [requestModal, setRequestModal] = useState<'buy' | 'sell' | null>(null);
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Filters
  const [search,   setSearch]   = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate,   setToDate]   = useState("");
  const [appliedFilters, setAppliedFilters] = useState({ search: '', fromDate: '', toDate: '' });

  // Pagination
  const [page,     setPage]     = useState(1);
  const [lastPage, setLastPage] = useState(1);

  // ─── Fetch ──────────────────────────────────────────────────────────────────

  const fetchTrades = useCallback(async (silent = false) => {
    try {
      if (silent) setSyncing(true);
      else setLoading(true);

      const params = {
        page,
        ...(activeTab !== 'all' ? { side: activeTab } : {}),
        ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
        ...(appliedFilters.search ? { search: appliedFilters.search } : {}),
        ...(appliedFilters.fromDate ? { from_date: appliedFilters.fromDate } : {}),
        ...(appliedFilters.toDate ? { to_date: appliedFilters.toDate } : {}),
      };

      const res = await (getLocalTrades as (args?: Record<string, string | number>) => Promise<unknown>)(params);

      const payload = isRecord(res) ? res.data : null;
      const paginated = isRecord(payload) ? payload : null;
      const rows = Array.isArray(payload) ? payload : paginated?.data;
      setTrades(Array.isArray(rows) ? rows as Trade[] : []);
      setLastPage(typeof paginated?.last_page === 'number' ? paginated.last_page : 1);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, [page, activeTab, statusFilter, appliedFilters]);

  useEffect(() => {
    void fetchTrades();
  }, [fetchTrades]);

  useEffect(() => {
    const refresh = () => { if (!document.hidden) void fetchTrades(true); };
    window.addEventListener('focus', refresh);
    const poll = window.setInterval(refresh, 20000);
    return () => { window.removeEventListener('focus', refresh); window.clearInterval(poll); };
  }, [fetchTrades]);

  useEffect(() => {
    const uid = Number(getUserInfo()?.id);
    if (!Number.isFinite(uid) || uid < 1) return;

    const channel = getTradeEcho()?.private(`chat-user.${uid}`);
    const refresh = () => { void fetchTrades(true); };
    const onMessage = (payload: { data?: { sender_id?: number } }) => {
      if (payload.data && Number(payload.data.sender_id) !== uid) refresh();
    };
    channel?.listen('.p2p-order-message.update', onMessage);
    window.addEventListener('trade-chat-read', refresh);
    window.addEventListener('focus', refresh);
    const poll = window.setInterval(() => {
      if (!document.hidden) refresh();
    }, 30000);

    return () => {
      channel?.stopListening('.p2p-order-message.update', onMessage);
      window.removeEventListener('trade-chat-read', refresh);
      window.removeEventListener('focus', refresh);
      window.clearInterval(poll);
    };
  }, [fetchTrades]);

  useEffect(() => {
    let active = true;
    const unresolvedTrades = trades.filter(
      trade => !getSourceAdId(trade) && !resolvedAdIds[trade.id],
    );
    if (unresolvedTrades.length === 0) return;

    const resolveAdIds = async () => {
      const resolved = await Promise.all(
        unresolvedTrades.map(async trade => {
          try {
            const response = await getTrade(trade.id);
            const adId = getSourceAdId(response?.data);
            return adId ? ([trade.id, adId] as const) : null;
          } catch (error) {
            console.error(`Failed to load source ad for order ${trade.orderNumber}:`, error);
            return null;
          }
        }),
      );

      if (!active) return;
      setResolvedAdIds(previous => {
        const next = { ...previous };
        let changed = false;
        resolved.forEach(entry => {
          if (entry && next[entry[0]] !== entry[1]) {
            next[entry[0]] = entry[1];
            changed = true;
          }
        });
        return changed ? next : previous;
      });
    };

    void resolveAdIds();
    return () => {
      active = false;
    };
  }, [trades, resolvedAdIds]);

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
    setPage(1);
    setAppliedFilters({ search: search.trim(), fromDate, toDate });
  };

  const resetFilter = () => {
    setSearch("");
    setFromDate("");
    setToDate("");
    setPage(1);
    setActiveTab('all');
    setStatusFilter('all');
    setAppliedFilters({ search: '', fromDate: '', toDate: '' });
  };

  // ─── Sync button ─────────────────────────────────────────────────────────────

  const handleSync = () => fetchTrades(true);
  const handleRequestCreated = () => {
    setPage(1);
    if (page === 1) void fetchTrades(true);
  };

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
        showCloseButton: true,
      });
      fetchTrades(true);
    } catch (error) {
      const e = error as { response?: { data?: { message?: string } } };
      Swal.fire({ title: "Error!", text: e?.response?.data?.message ?? "Failed to update.", icon: "error", showCloseButton: true });
    }
  };

  // ─── Client-side tab filter ───────────────────────────────────────────────────

  const filteredTrades = trades;
  const adGroups = filteredTrades.reduce<Array<{ adId: string | null; priority: number; trades: Trade[] }>>(
    (groups, trade) => {
      const adId = getSourceAdId(trade) ?? resolvedAdIds[trade.id] ?? null;
      const priority = getRecordPriority(trade);
      const previousGroup = groups[groups.length - 1];
      const existingGroup = adId && previousGroup?.adId === adId && previousGroup.priority === priority
        ? previousGroup
        : undefined;

      if (existingGroup) {
        existingGroup.trades.push(trade);
      } else {
        groups.push({ adId, priority, trades: [trade] });
      }

      return groups;
    },
    [],
  );
  const getTradeAdReference = (trade: Trade) => {
    const adId = getSourceAdId(trade) ?? resolvedAdIds[trade.id];
    return adId ? formatAdReference(adId) : null;
  };

  // ─── Action buttons per status ────────────────────────────────────────────────

  const renderActions = (trade: Trade) => {
    if (trade.record_kind === 'ad') {
      return <span className="local-order-empty-label">No order yet</span>;
    }

    const sl = trade.status_list ?? [];
    const viewLink = (
      <Link
        className="btn btn-info btn-sm"
        href={getTradeDetailsPath(trade)}
        aria-label={`View order ${trade.orderNumber}`}
      >
        View
      </Link>
    );

    // Status 1 (Pending) → Approve / Reject when backend allows this user
    if (trade.status === 1) {
      const canApr = sl.includes(2);
      const canRej = sl.includes(3);
      if (!canApr && !canRej) {
        return viewLink;
      }
      return (
        <div className="d-flex gap-1 flex-wrap">
          {viewLink}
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
        return viewLink;
      }
      return (
        <div className="d-flex gap-1 flex-wrap">
          {viewLink}
          <button
            className="btn btn-primary btn-sm"
            type="button"
            onClick={() => handleStatusUpdate(trade, 6, 'Complete')}
          >
            Complete
          </button>
        </div>
      );
    }

    return viewLink;
  };

  /**
   * Fiat payer after approve uses P2PTransferCard (`/local-buy-sell/my-orders/buy-view`).
   * Crypto seller / fiat receiver for release step uses BuyerPaymentCard (`/local-buy-sell/my-orders/sell-view`).
   */
  const getTradeDetailsPath = (trade: Trade) => {
    const side = trade.order_side;
    if (side === 'buy' || side === 'sell') {
      const useP2p =
        (side === 'buy' && !trade.isCustomer) || (side === 'sell' && trade.isCustomer);
      return useP2p
        ? `/dashboard/local-buy-sell/my-orders/buy-view?trade_id=${trade.id}`
        : `/dashboard/local-buy-sell/my-orders/sell-view?trade_id=${trade.id}`;
    }
    if (trade?.isCustomer && trade.type === 'Sell') return `/dashboard/local-buy-sell/my-orders/buy-view?trade_id=${trade.id}`;
    if (trade?.isCustomer && trade.type === 'Buy') return `/dashboard/local-buy-sell/my-orders/sell-view?trade_id=${trade.id}`;
    if (!trade?.isCustomer && trade.type === 'Buy') return `/dashboard/local-buy-sell/my-orders/buy-view?trade_id=${trade.id}`;
    return `/dashboard/local-buy-sell/my-orders/sell-view?trade_id=${trade.id}`;
  };

  // ─── Copy helper ─────────────────────────────────────────────────────────────

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  // ─── Render ───────────────────────────────────────────────────────────────────  

  return (
    <div className="local-orders-page">
      <div className="local-orders-heading">
        <span className="local-orders-heading-icon" aria-hidden="true"><i className="fa-solid fa-receipt" /></span>
        <div>
          <span className="local-orders-eyebrow">LOCAL MARKETPLACE</span>
          <h1>My Orders</h1>
          <p>Track your local trades and manage each order.</p>
        </div>
      </div>

      {/* ── Toolbar ── */}
      <div className="trades-toolbar">
        <div className="trades-filter-tabs">
          {(['all', 'buy', 'sell'] as OrderSideFilter[]).map(tab => (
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
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
            type="button"
            onClick={handleSync}
            disabled={syncing}
            title="Refresh trades"
          >
            <i className={`fa-solid fa-rotate-right ${syncing ? 'fa-spin' : ''}`} />
            <span className="d-none d-md-inline">{syncing ? 'Syncing...' : 'Sync'}</span>
          </button>

          <button type="button" className="local-orders-create local-orders-create--buy" onClick={() => setRequestModal('buy')}>
            <i className="fa-solid fa-plus" aria-hidden="true" /> Create Buy Request
          </button>
          <button type="button" className="local-orders-create local-orders-create--sell" onClick={() => setRequestModal('sell')}>
            <i className="fa-solid fa-plus" aria-hidden="true" /> Create Sell Request
          </button>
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

        <select
          className="form-control-custom local-orders-status-select"
          aria-label="Filter by order status"
          value={statusFilter}
          onChange={event => { setStatusFilter(event.target.value as OrderStatusFilter); setPage(1); }}
        >
          {STATUS_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>

        <button className="btn btn-primary btn-sm" onClick={handleFilter}>
          Filter
        </button>

        <button className="btn-reset" type="button" onClick={resetFilter}>
          Reset
        </button>
      </div>

      {/* ── Desktop Table ── */}
      {loading ? (
        <p className="text-center py-5">Loading...</p>
      ) : filteredTrades.length === 0 ? (
        <p className="text-center py-5 text-warning">No trades found.</p>
      ) : (
        <>
          <div className="d-none d-md-block local-orders-table-wrap">
            <table className="trades-table">
              <thead>
                <tr>
                  <th>Type / Date</th>
                  <th>Order ID</th>
                  <th>Ad Reference</th>
                  <th className="trade-money-cell">Price</th>
                  <th className="trade-money-cell">Amount</th>
                  <th className="trade-money-cell">Bonus / Fee</th>
                  <th>Counterparty</th>
                  <th>Status</th>
                  <th>Next Step</th>
                  <th className="text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {adGroups.map(group => (
                  <Fragment key={`${group.priority}-${group.adId ?? 'no-ad'}-${group.trades[0].id}`}>
                    {group.adId && group.trades.length > 1 && (
                      <tr className="local-order-ad-group-row">
                        <td colSpan={10}>
                          <span className="local-order-ad-group-title">
                            <i className="fa-solid fa-layer-group" aria-hidden="true" />
                            Same advertisement · {formatAdReference(group.adId)}
                          </span>
                          <span className="local-order-ad-group-count">
                            {group.trades.length} orders on this page
                          </span>
                        </td>
                      </tr>
                    )}
                    {group.trades.map(trade => {
                      return (
                        <tr className="local-order-table-row" data-side={trade.type.toLowerCase()} key={`${trade.record_kind ?? 'order'}-${trade.id}`}>

                      {/* Type / Date */}
                      <td className="trade-type-date">
                        <span className={trade.type === 'Buy' ? 'trade-type-buy' : 'trade-type-sell'}>
                          {trade.type} {trade.asset === 'USDT' ? 'USD' : trade.asset}
                        </span>
                        <time className="trade-date w-100 mt-0 pt-0" dateTime={trade.created_at ?? undefined} title={trade.created_at ?? trade.date}>{formatRelativeTime(trade, nowMs)}</time>
                      </td>

                      {/* Order ID */}
                      <td>
                        <div className="trade-order-cell">
                          {trade.record_kind === 'ad' ? (
                            <span className="local-order-no-ad-reference local-order-empty-label">No order yet</span>
                          ) : (
                            <>
                              <Link href={getTradeDetailsPath(trade)} className="trade-link ms-2">
                                {maskOrderId(trade.orderNumber)}
                              </Link>
                              <button
                                className="trade-copy-icon"
                                type="button"
                                onClick={() => copyText(trade.orderNumber)}
                                title="Copy full order ID"
                              >
                                <i className="fa-regular fa-copy" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                      <td>
                        {getTradeAdReference(trade) ? (
                          <span className="local-order-ad-reference">
                            {getTradeAdReference(trade)}
                          </span>
                        ) : (
                          <span className="local-order-no-ad-reference">—</span>
                        )}
                      </td>
                      
                      {/* Price */}
                      <td className="trade-money-cell">{trade.price_label && <small className="trade-crypto-sub d-block">{trade.price_label}</small>}{trade.price}</td>

                      {/* Fiat / Crypto */}
                      <td className="trade-money-cell">
                        <div>{trade.cryptoAmount}</div>
                        <div className="trade-crypto-sub">{trade.cryptoValue}</div>
                      </td>
                      <td className="trade-money-cell"><OrderAdjustment trade={trade} /></td>

                      {/* Counterparty */}
                      <td>
                        <div className="trade-counterparty-cell">
                          {trade.record_kind === 'ad' ? (
                            <span className="local-order-empty-label">{trade.counterparty}</span>
                          ) : (
                            <Link href={`/dashboard/local-buy-sell/chat-list?trade_id=${trade.id}`} className="trade-link">
                              {trade.counterparty}
                              <span className="trade-chat-icon">
                                <i className="fa-regular fa-comment" />
                              </span>
                              <OrderUnreadBadge count={trade.unread_messages_count} />
                            </Link>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="trade-status-cell">
                        <OrderStatusWithTimer trade={trade} nowMs={nowMs} showCountdown={false} />
                      </td>

                      <td className="trade-next-step-cell">
                        <OrderNextStep trade={trade} nowMs={nowMs} />
                      </td>

                      {/* Action — driven by status_list so approve/reject match detail API */}
                      <td className="text-center">{renderActions(trade)}</td>

                        </tr>
                      );
                    })}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── Mobile Cards ── */}
          <div className="d-md-none">
            {adGroups.map(group => (
              <div key={`${group.priority}-${group.adId ?? 'no-ad'}-${group.trades[0].id}`}>
                {group.adId && group.trades.length > 1 && (
                  <div className="local-order-mobile-ad-group">
                    <span className="local-order-ad-group-title">
                      <i className="fa-solid fa-layer-group" aria-hidden="true" />
                      Same advertisement · {formatAdReference(group.adId)}
                    </span>
                    <span className="local-order-ad-group-count">
                      {group.trades.length} orders on this page
                    </span>
                  </div>
                )}
                {group.trades.map(trade => {
                  return (
                    <div className="card local-order-card mb-3" key={`${trade.record_kind ?? 'order'}-${trade.id}`}>

                  <div className="d-flex justify-content-between align-items-center">
                    <span className={trade.type === 'Sell' ? 'trade-type-sell' : 'trade-type-buy'}>
                      {trade.type}{' '}
                      <span className="text-white fw-7 text-xs">{trade.asset}</span>
                    </span>
                    <OrderStatusWithTimer trade={trade} nowMs={nowMs} />
                  </div>

                  <div className="d-flex justify-content-between mt-3">
                    <span className="text-white-50">Amount</span>
                    <span>{trade.cryptoAmount}</span>
                  </div>

                  <div className="d-flex justify-content-between mt-3">
                    <span className="text-white-50">Price</span>
                    <span>{trade.price_label ? <><small className="trade-crypto-sub d-block">{trade.price_label}</small>{trade.price}</> : trade.price}</span>
                  </div>

                  <div className="d-flex justify-content-between mt-3">
                    <span className="text-white-50">Total Quantity</span>
                    <span>{trade.cryptoValue}</span>
                  </div>

                  <div className="d-flex justify-content-between mt-3">
                    <span className="text-white-50">Bonus / Fee</span>
                    <OrderAdjustment trade={trade} />
                  </div>

                  <div className="d-flex justify-content-between mt-3">
                    <span className="text-white-50">Order ID</span>
                    <div className="trade-order-cell">
                      {trade.record_kind === 'ad' ? (
                        <span className="local-order-empty-label">No order yet</span>
                      ) : (
                        <>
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
                        </>
                      )}
                    </div>
                  </div>
                  <div className="d-flex justify-content-between mt-3">
                    <span className="text-white-50">Same Ad Reference</span>
                    <span className="local-order-ad-reference">
                      {getTradeAdReference(trade) ?? "—"}
                    </span>
                  </div>
                  <div className="d-flex justify-content-between mt-3">
                    <div className="trade-counterparty-cell">
                      {trade.record_kind === 'ad' ? (
                        <span className="text-white-50">{trade.counterparty}</span>
                      ) : (
                        <>
                          <Link href={`/dashboard/local-buy-sell/chat-list?trade_id=${trade.id}`} className="text-xs text-white-50">
                            {trade.counterparty}
                          </Link>
                          <Link href={`/dashboard/local-buy-sell/chat-list?trade_id=${trade.id}`} className="trade-chat-icon" aria-label={`Open chat with ${trade.counterparty}`}>
                            <i className="fa-solid fa-message text-white" />
                            <OrderUnreadBadge count={trade.unread_messages_count} />
                          </Link>
                        </>
                      )}
                    </div>
                    <time className="trade-date" dateTime={trade.created_at ?? undefined} title={trade.created_at ?? trade.date}>{formatRelativeTime(trade, nowMs)}</time>
                  </div>

                  {/* Mobile action buttons */}
                  <div className="mt-3">{renderActions(trade)}</div>

                    </div>
                  );
                })}
              </div>
            ))}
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

      {requestModal === 'buy' && (
        <QuickBuyModal onClose={() => setRequestModal(null)} onSuccess={handleRequestCreated} />
      )}
      {requestModal === 'sell' && (
        <QuickSellModal onClose={() => setRequestModal(null)} onSuccess={handleRequestCreated} />
      )}

    </div>
  );
}
