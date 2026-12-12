"use client";

import { formatUsdLabel } from "@/utils/formatUsdLabel";
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import { getMerchantAdAmountUnit, getMyAds, deleteAd, toggleAdStatus, P2pAdsData } from "@/app/api/p2padsapi";
import MerchantAdAmountModal from "@/components/dashboard/ads/MerchantAdAmountModal";
import { P2PTabKey } from "@/components/dashboard/wallet/types";
import PaymentMethodLabel, { getAdPaymentMethods } from "@/components/dashboard/ads/PaymentMethodLabel";
import P2PTabButton from "@/components/dashboard/wallet/components/P2PTabButton";
import Link from "next/link";
import { getTradeEcho } from "@/utils/tradeEcho";

// UI Type
type P2PCard = {
  id: number;
  name: string;
  platform: string;
  paymentMethods: ReturnType<typeof getAdPaymentMethods>;
  rate: number;
  limit: string;
  available: string;
  timeText: string;
  type: "buy" | "sell";
  userImage: string;
  currency: string;
  ad: P2pAdsData;
};

const formatMoney = (value: number | string) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return "0.00";
  return num.toFixed(2);
};

export default function MyAds({ showAllTab = false }: { showAllTab?: boolean }) {
  const [activeP2PTab, setActiveP2PTab] =
    useState<P2PTabKey | "all">(showAllTab ? "all" : "wallet-balance");
  const [ads, setAds] = useState<P2pAdsData[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingAd, setEditingAd] = useState<P2pAdsData | null>(null);
  const [statusPending, setStatusPending] = useState<number[]>([]);

  //  Map API → UI
  const mapAdToCard = (ad: P2pAdsData): P2PCard => {
    const { rate, currency } = getMerchantAdAmountUnit(ad);
    return {
      id: ad.id,
      name: ad.merchant?.full_name || "Unknown",
      platform: `${showAllTab ? formatUsdLabel(ad.asset) : ad.asset}/${ad.with_fiat}`,
      paymentMethods: getAdPaymentMethods(ad),
      rate: Number(ad.merchant_price ?? ad.fixed_price),
      limit: `${formatMoney(ad.order_limit_min * Number(ad.merchant_price ?? ad.fixed_price))} - ${formatMoney(ad.order_limit_max * Number(ad.merchant_price ?? ad.fixed_price))} ${ad.with_fiat}`,
      available: showAllTab
        ? Number.isFinite(rate) && rate > 0 ? `${formatMoney(Number(ad.total_amount) * rate)} ${currency}` : "—"
        : formatMoney(ad.total_amount),
      timeText: `${ad.payment_time_limit} min`,
      type: ad.type,
      // userImage: ad.user?.avatar || "",
      userImage: ad.merchant?.avatar || "",
      currency: ad.with_fiat,
      ad,
    };
  };

  const activeSide = activeP2PTab === "all" ? undefined : activeP2PTab === "wallet-balance" ? "buy" : "sell";
  useEffect(() => {
    let cancelled = false;
    let requestId = 0;
    const refresh = (background = false) => {
      const currentRequest = ++requestId;
      if (!background) setLoading(true);
      getMyAds({ type: activeSide })
      .then(res => { if (!cancelled && currentRequest === requestId) setAds(res?.data?.data ?? []); })
      .catch(err => {
        if (!cancelled && currentRequest === requestId && !background) {
          console.error(err);
          setAds([]);
        }
      })
      .finally(() => { if (!cancelled && currentRequest === requestId) setLoading(false); });
    };
    refresh();
    const onMarketplaceUpdate = (event: { action?: string }) => {
      if (event.action?.startsWith("ad.") || event.action === "merchant-ad.availability") refresh(true);
    };
    const channel = getTradeEcho()?.private("local-marketplace");
    channel?.listen(".p2p-local-marketplace.updated", onMarketplaceUpdate);
    const onFocus = () => refresh(true);
    window.addEventListener("focus", onFocus);
    const poll = window.setInterval(onFocus, 20000);
    return () => {
      cancelled = true;
      channel?.stopListening(".p2p-local-marketplace.updated", onMarketplaceUpdate);
      window.removeEventListener("focus", onFocus);
      window.clearInterval(poll);
    };
  }, [activeSide]);

  const filteredCards = ads.filter(ad => !activeSide || ad.type === activeSide).map(mapAdToCard);

  const changeStatus = async (ad: P2pAdsData) => {
    if (statusPending.includes(ad.id)) return;
    setStatusPending(current => [...current, ad.id]);
    try {
      const response = await toggleAdStatus(ad.id, !ad.status);
      setAds(current => current.map(item =>
        item.id === ad.id ? { ...item, status: Boolean(response.data.status) } : item
      ));
    } catch (err) {
      const response = (err as { response?: { data?: { message?: string } } }).response;
      toast.error(response?.data?.message ?? "Could not update the ad status.");
    } finally {
      setStatusPending(current => current.filter(id => id !== ad.id));
    }
  };

  //  Delete handler
  const handleDelete = async (id: number) => {
    const result = await Swal.fire({
      title: "Delete Ad?",
      text: "This action cannot be undone!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
    });

    if (result.isConfirmed) {
      try {
        await deleteAd(id);

        setAds((prev) => prev.filter((ad) => ad.id !== id));

        Swal.fire("Deleted!", "Your ad has been removed.", "success");
      } catch (err) {
        const error = err as {
          response?: { data?: { message?: string } };
          message?: string;
        };
        Swal.fire(
          "Ad not deleted",
          error.response?.data?.message ?? error.message ?? "Failed to delete ad.",
          "error"
        );
      }
    }
  };

  return (
    <div className="wallet-paymet-box-items mt-30 p-4">
      <div className="wallet-tab-items">

        {/* Tabs */}
        <div className="d-flex justify-content-between mb-4">
          {showAllTab ? (
            <div className="merchant-ad-filters" role="group" aria-label="Filter merchant ads">
              {([
                { id: "all", label: "All", color: "all" },
                { id: "wallet-balance", label: "Buy", color: "buy" },
                { id: "wallet-add", label: "Sell", color: "sell" },
              ] as const).map(tab => (
                <button key={tab.id} type="button" data-side={tab.color}
                  aria-pressed={activeP2PTab === tab.id} onClick={() => setActiveP2PTab(tab.id)}>
                  {tab.label}
                </button>
              ))}
            </div>
          ) : <div className="wallet-tab-buttons mb-0">
            <P2PTabButton
              tab="wallet-balance"
              label="Buy"
              activeTab={activeP2PTab === "all" ? "wallet-balance" : activeP2PTab}
              onChange={setActiveP2PTab}
            />
            <P2PTabButton
              tab="wallet-add"
              label="Sell"
              activeTab={activeP2PTab === "all" ? "wallet-balance" : activeP2PTab}
              onChange={setActiveP2PTab}
            />
          </div>}
        </div>

        {/* Content */}
        <div className="wallet-tab-contents">
          <div className="wallet-wrap-area">

            {loading ? (
              <p>Loading...</p>
            ) : filteredCards.length === 0 ? (
              <p className="py-5 text-center">No ads found</p>
            ) : (
              <div className="row g-4">
                {filteredCards.map((c) => (
                  <div key={c.id} className="col-lg-6">
                    <div className="payment-card p-3 p-md-4 border border-secondary" data-ad-side={c.type}>

                      {/* Header */}
                      <div className="card-header d-flex justify-content-between">
                        <div className="user-info d-flex align-items-center gap-2">
                          <div className="avatar rounded-circle overflow-hidden">
                            <img
                              src={c.userImage}
                              width={30}
                              height={30}
                              alt="avatar"
                            />
                          </div>
                          <div>
                            <div className="name">{c.name}</div>
                            <div className="platform">{c.platform}</div>
                          </div>
                        </div>

                        <div className="payment-method text-end">
                          <div className="d-flex align-items-center justify-content-end gap-2">
                            {showAllTab ? (
                              <span className="merchant-ad-side-badge">
                                <i className={`fa-solid ${c.type === "buy" ? "fa-arrow-down" : "fa-arrow-up"}`} aria-hidden="true" />
                                {c.type === "buy" ? "Buy" : "Sell"}
                              </span>
                            ) : (
                              <span className={`badge rounded-pill px-2 py-1 text-uppercase ${c.type === "sell" ? "bg-danger" : "bg-success"}`}>
                                {c.type}
                              </span>
                            )}
                            {showAllTab && (
                              <span className="merchant-ad-status-badge" data-active={Boolean(c.ad.status)} aria-live="polite">
                                {c.ad.status ? "Active" : "Inactive"}
                              </span>
                            )}
                            <div className="d-flex flex-wrap gap-2">{c.paymentMethods.map(method => <PaymentMethodLabel key={method.id} method={method} />)}</div>
                          </div>
                          <small>{c.timeText}</small>
                        </div>
                      </div>

                      {/* Body */}
                      <div className="card-body">
                        <div className="price-display">
                          <span className="tk-symbol">{c.currency} </span>
                          <span className="amount">{c.rate}</span>
                          <span className="unit"> /USD</span>
                        </div>
                      </div>

                      {/* Footer */}
                      <div className={`card-footer d-flex justify-content-between align-items-center${showAllTab ? " flex-wrap gap-2" : ""}`}>
                        <div>
                          <small>
                            <strong>Limit:</strong> {c.limit}
                          </small>
                          <div className="merchant-ad-available">
                            <p className="mb-0"><strong>Available:</strong> {c.available}</p>
                            {showAllTab && <button type="button" className="merchant-ad-add-balance"
                              onClick={() => setEditingAd(c.ad)}>
                              <i className="fa-solid fa-plus" aria-hidden="true" /> Add Balance
                            </button>}
                          </div>
                        </div>

                        <div className="d-flex flex-wrap align-items-center justify-content-end gap-2">
                          {showAllTab && (
                            <>
                              <button type="button" className="merchant-ad-status" role="switch"
                                aria-label={`${c.type === "buy" ? "Buy" : "Sell"} ad status`}
                                aria-checked={Boolean(c.ad.status)}
                                disabled={statusPending.includes(c.id)} onClick={() => void changeStatus(c.ad)}>
                                <span className="merchant-ad-status-track" aria-hidden="true" />
                                <span aria-hidden="true">{c.ad.status ? "On" : "Off"}</span>
                              </button>
                            </>
                          )}
                          <Link href={`/dashboard/merchant/ads?id=${c.id}`}
                            className={showAllTab ? "merchant-ad-amount-edit" : "btn btn-primary btn-sm"}
                            aria-label={showAllTab ? "Edit ad" : undefined} title={showAllTab ? "Edit ad" : undefined}>
                            {showAllTab ? <i className="fa-solid fa-pen-to-square" aria-hidden="true" /> : "Edit"}
                          </Link>
                          <button type="button"
                            className={showAllTab ? "merchant-ad-amount-edit merchant-ad-delete" : "btn btn-danger btn-sm"}
                            aria-label={showAllTab ? "Delete ad" : undefined} title={showAllTab ? "Delete ad" : undefined}
                            onClick={() => handleDelete(c.id)}>
                            {showAllTab ? <i className="fa-solid fa-trash-can" aria-hidden="true" /> : "Delete"}
                          </button>
                        </div>
                      </div>

                    </div>
                  </div>
                ))}
              </div>
            )}

          </div>
        </div>
      </div>
      {editingAd && <MerchantAdAmountModal key={editingAd.id} ad={editingAd} onClose={() => setEditingAd(null)}
        onAdChanged={(updated) => setAds(current => current.map(ad =>
          ad.id === updated.id ? { ...ad, total_amount: updated.total_amount, type: updated.type, fixed_price: updated.fixed_price, with_fiat: updated.with_fiat } : ad
        ))} />}
    </div>
  );
}
