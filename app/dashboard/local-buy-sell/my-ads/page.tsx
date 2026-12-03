'use client';

import closeStyles from "@/components/dashboard/LocalDialogClose.module.css";
import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { getMyLocalAds, toggleAdStatus, deleteAd, P2pAdsData } from '@/app/api/p2padsapi';
import './LocalMyAds.css';
import QuickBuyModal from '../create-ad/QuickBuyModal';
import QuickSellModal from '../create-ad/QuickSellModal';
import PaymentMethodIcon from '../PaymentMethodIcon';

type Kind = 'buy' | 'sell';
const TAB_LABELS = { all: 'All', buy: 'Buy Ads', sell: 'Sell Ads' } as const;
type AdTab = keyof typeof TAB_LABELS;
const AD_TABS: AdTab[] = ['all', 'buy', 'sell'];
const ADS_PER_PAGE = 10;
type Bucket = { items: P2pAdsData[]; page: number; last: number; total: number; loading: boolean };

const EMPTY: Bucket = { items: [], page: 1, last: 1, total: 0, loading: true };
const isLocal = (a: P2pAdsData) => !a.ad_create_type || a.ad_create_type === 'local';
const n2 = (v: number | string, d = 2) => {
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '-';
};
const apiMsg = (error: unknown, fallback: string) => {
  const e = error as { response?: { data?: { message?: string } }; message?: string };
  return e?.response?.data?.message ?? e?.message ?? fallback;
};

/* ───────────── Row ───────────── */
function AdRow({ ad, busy, onToggle, onEdit, onDelete }: {
  ad: P2pAdsData; busy: boolean;
  onToggle: (a: P2pAdsData) => void;
  onEdit: (a: P2pAdsData) => void;
  onDelete: (a: P2pAdsData) => void;
}) {
  const method = ad.payment_method?.sell_method?.name ?? '—';
  const price = Number(ad.fixed_price);
  return (
    <div className="ma-row">
      <div data-label="Type">
        <span className={`ma-type-badge ma-type-badge--${ad.type}`}>{ad.type === 'buy' ? 'Buy' : 'Sell'}</span>
      </div>
      <div className="ma-ad" data-label="Ad">
        <b>Ad #{ad.id}</b>
        <small>{new Date(ad.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</small>
      </div>
      <div className={`ma-price ma-price--${ad.type}`} data-label="Price">
        <small className="d-block">{ad.type === 'buy' ? 'Create Buy Rate' : 'Create Sell Rate'}</small>
        {n2(price)} <small>{ad.with_fiat}</small>
      </div>
      <div className="ma-cell" data-label="Available">{n2(ad.total_amount)} <small>{ad.asset}</small></div>
      <div className="ma-cell ma-limits" data-label="Order limit">
        {n2(ad.order_limit_min, 0)} – {n2(ad.order_limit_max, 0)} <small>{ad.asset}</small>
        <small className="ma-sub">≈ {n2(ad.order_limit_min * price, 0)} – {n2(ad.order_limit_max * price, 0)} {ad.with_fiat}</small>
      </div>
      <div className="ma-method" data-label="Payment">
        <PaymentMethodIcon
          methodName={method}
          iconImage={
            ad.payment_method?.sell_method?.icon_url ??
            ad.payment_method?.sell_method?.icon_image
          }
          size={23}
          fallbackMode="brand"
          className="ma-mico"
        />
        {method}
      </div>
      <div className="ma-status" data-label="Status">
        <button
          type="button"
          role="switch"
          aria-checked={ad.status}
          disabled={busy}
          aria-label={`${ad.status ? 'Deactivate' : 'Activate'} ad ${ad.id}`}
          className={`ma-switch ${ad.status ? 'is-on' : ''}`}
          onClick={() => onToggle(ad)}
        />
        <span className={`ma-status-label ${ad.status ? 'is-active' : ''}`}>{ad.status ? 'Active' : 'Inactive'}</span>
      </div>
      <div className="ma-actions" data-label={ad.orders_exists === false ? "Actions" : undefined}>
        {ad.orders_exists === false && (
          <>
            <button type="button" className="ma-icon" title="Edit" aria-label={`Edit ad ${ad.id}`} onClick={() => onEdit(ad)}>
              <i className="fa-solid fa-pen" />
            </button>
            <button type="button" className="ma-icon ma-icon--danger" title="Delete" aria-label={`Delete ad ${ad.id}`} onClick={() => onDelete(ad)}>
              <i className="fa-solid fa-trash" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ───────────── Page ───────────── */
export default function LocalMyAds() {
  const [tab, setTab] = useState<AdTab>('buy');
  const [data, setData] = useState<Record<AdTab, Bucket>>({ all: EMPTY, buy: EMPTY, sell: EMPTY });
  const [toggling, setToggling] = useState<number | null>(null);
  const [toDelete, setToDelete] = useState<P2pAdsData | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Modal state — create or edit
  const [modal, setModal] = useState<{ kind: Kind; editId?: number } | null>(null);

  const load = useCallback(async (type: AdTab, page = 1) => {
    setData(p => ({ ...p, [type]: { ...p[type], loading: true } }));
    try {
      const res = await getMyLocalAds({ type: type === 'all' ? undefined : type, page, per_page: ADS_PER_PAGE });
      const d = res?.data;
      const raw: P2pAdsData[] = Array.isArray(d) ? d : d?.data ?? [];
      const items = raw.filter(a => isLocal(a) && (type === 'all' || a.type === type));
      setData(p => ({
        ...p,
        [type]: {
          items,
          page: d?.current_page ?? page,
          last: d?.last_page ?? 1,
          total: d?.total ?? items.length,
          loading: false,
        },
      }));
    } catch (e) {
      toast.error(apiMsg(e, 'Failed to load your ads.'));
      setData(p => ({ ...p, [type]: { ...p[type], loading: false } }));
    }
  }, []);

  const reloadAll = useCallback(() => {
    for (const type of AD_TABS) void load(type);
  }, [load]);

  useEffect(() => { reloadAll(); }, [reloadAll]);

  const handleToggle = async (ad: P2pAdsData) => {
    setToggling(ad.id);
    try {
      await toggleAdStatus(ad.id);
      setData(previous => {
        const update = (bucket: Bucket) => ({
          ...bucket,
          items: bucket.items.map(item => item.id === ad.id ? { ...item, status: !ad.status } : item),
        });
        return { ...previous, all: update(previous.all), [ad.type]: update(previous[ad.type]) };
      });
      toast.success(ad.status ? 'Ad deactivated.' : 'Ad activated.');
    } catch (e) {
      toast.error(apiMsg(e, 'Could not change the status.'));
    } finally {
      setToggling(null);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteAd(toDelete.id);
      toast.success('Ad deleted.');
      const affectedTabs = ['all', toDelete.type] as const;
      setToDelete(null);
      await Promise.all(affectedTabs.map(type => {
        const bucket = data[type];
        const lastPage = Math.max(1, Math.ceil((bucket.total - 1) / ADS_PER_PAGE));
        return load(type, Math.min(bucket.page, lastPage));
      }));
    } catch (e) {
      toast.error(apiMsg(e, 'Could not delete the ad.'));
    } finally {
      setDeleting(false);
    }
  };

  const cur = data[tab];
  const createKind: Kind = tab === 'sell' ? 'sell' : 'buy';
  const panelTitle = tab === 'all' ? 'All Ads' : TAB_LABELS[tab];

  return (
    <div className={`ma ma--${tab}`}>
      {/* Header */}
      <div className="ma-head">
        <div className="ma-head-main">
          <span className="ma-head-icon" aria-hidden="true"><i className="fa-solid fa-bullhorn" /></span>
          <div>
            <span className="ma-eyebrow">LOCAL MARKETPLACE</span>
            <h2 className="ma-title">My Ads</h2>
            <p className="ma-subtitle">Create, edit and manage your local buy and sell ads.</p>
          </div>
        </div>
        <div className="ma-overview" aria-label="Ad totals">
          <span><i className="fa-solid fa-arrow-down" aria-hidden="true" /> {data.buy.loading && !data.buy.total ? '…' : data.buy.total} Buy</span>
          <span><i className="fa-solid fa-arrow-up" aria-hidden="true" /> {data.sell.loading && !data.sell.total ? '…' : data.sell.total} Sell</span>
        </div>
      </div>

      <div className="ma-list-toolbar">
        {/* Action buttons — Create Buy / Create Sell */}
        <div className="ma-actions-bar">
          <button
            type="button"
            className="ma-cta ma-cta--buy"
            onClick={() => setModal({ kind: 'buy' })}
          >
            <span className="ma-cta-icon">
              <i className="fa-solid fa-cart-shopping" />
            </span>
            <span className="ma-cta-text">
              <b>Create Buy Request</b>
            </span>
            <i className="fa-solid fa-plus ma-cta-plus" />
          </button>

          <button
            type="button"
            className="ma-cta ma-cta--sell"
            onClick={() => setModal({ kind: 'sell' })}
          >
            <span className="ma-cta-icon">
              <i className="fa-solid fa-arrow-up-from-bracket" />
            </span>
            <span className="ma-cta-text">
              <b>Create Sell Request</b>
            </span>
            <i className="fa-solid fa-plus ma-cta-plus" />
          </button>
        </div>

        {/* Tabs */}
        <div className="ma-tabs" role="tablist" aria-label="Ad type">
          {AD_TABS.map(k => (
            <button
              key={k}
              type="button"
              id={`ma-tab-${k}`}
              role="tab"
              aria-controls="ma-ads-panel"
              aria-selected={tab === k}
              className={`ma-tab ma-tab--${k} ${tab === k ? 'is-active' : ''}`}
              onClick={() => setTab(k)}
            >
              {TAB_LABELS[k]}
              <span className="ma-count">{data[k].loading && !data[k].total ? '…' : data[k].total}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <section className="ma-panel" id="ma-ads-panel" role="tabpanel" aria-labelledby={`ma-tab-${tab}`}>
        <div className="ma-panel-head">
          <h3>{panelTitle}</h3>
          <span className="ma-panel-total">{cur.total} {cur.total === 1 ? 'ad' : 'ads'}</span>
        </div>
        <div className="pf-scroll">
          <div className="ma-table">
            <div className="ma-row ma-row--head">
              <div>Type</div><div>Ad</div><div>Price</div><div>Amount</div><div>Order limit</div><div>Payment</div><div>Status</div><div>Actions</div>
            </div>

            {cur.loading && [0, 1, 2].map(i => (
              <div key={i} className="ma-row ma-skel">
                <span /><span /><span /><span /><span /><span /><span /><span />
              </div>
            ))}

            {!cur.loading && cur.items.length === 0 && (
              <div className="ma-empty">
                <i className="fa-regular fa-folder-open" />
                <b>{tab === 'all' ? 'No ads yet' : `No ${tab} ads yet`}</b>
                <p>Requests you create from the marketplace will show up here.</p>
                <button
                  type="button"
                  className={`ma-create ma-create--${createKind}`}
                  onClick={() => setModal({ kind: createKind })}
                >
                  <i className="fa-solid fa-plus" />
                  Create {createKind === 'buy' ? 'Buy' : 'Sell'} Request
                </button>
              </div>
            )}

            {!cur.loading && cur.items.map(ad => (
              <AdRow
                key={ad.id}
                ad={ad}
                busy={toggling === ad.id}
                onToggle={handleToggle}
                onEdit={a => setModal({ kind: a.type === 'sell' ? 'sell' : 'buy', editId: a.id })}
                onDelete={setToDelete}
              />
            ))}
          </div>
        </div>

        {cur.last > 1 && (
          <nav className="ma-pager" aria-label={`${panelTitle} pagination`}>
            <button type="button" disabled={cur.page <= 1 || cur.loading} onClick={() => load(tab, cur.page - 1)}>Previous</button>
            <span aria-live="polite">Page {cur.page} of {cur.last}</span>
            <button type="button" disabled={cur.page >= cur.last || cur.loading} onClick={() => load(tab, cur.page + 1)}>Next</button>
          </nav>
        )}
      </section>

      {/* Delete confirm */}
      {toDelete && (
        <div className="ma-modal" role="dialog" aria-modal="true" aria-labelledby="ma-del-title">
          <button type="button" className="ma-modal-bg" aria-label="Close" onClick={() => !deleting && setToDelete(null)} />
          <div className="ma-modal-card">
            <button type="button" className={closeStyles.button} aria-label="Close delete confirmation" onClick={() => setToDelete(null)} disabled={deleting}>
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
            <h3 id="ma-del-title">Delete ad #{toDelete.id}?</h3>
            <p>
              This {toDelete.type} ad ({n2(toDelete.fixed_price)} {toDelete.with_fiat}) will be removed from the marketplace. This can’t be undone.
            </p>
            <div className="ma-modal-actions">
              <button type="button" className="ma-ghost" onClick={() => setToDelete(null)} disabled={deleting}>Cancel</button>
              <button type="button" className="ma-danger" onClick={confirmDelete} disabled={deleting}>
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Buy modal */}
      {modal && modal.kind === 'buy' && (
        <QuickBuyModal
          editId={modal.editId}
          onClose={() => setModal(null)}
          onSuccess={reloadAll}
        />
      )}

      {/* Create/Edit Sell modal */}
      {modal && modal.kind === 'sell' && (
        <QuickSellModal
          editId={modal.editId}
          onClose={() => setModal(null)}
          onSuccess={reloadAll}
        />
      )}
    </div>
  );
}
