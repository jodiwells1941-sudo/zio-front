"use client";

import { formatUsdLabel } from "@/utils/formatUsdLabel";
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { getMyAds, deleteAd, P2pAdsData } from "@/app/api/p2padsapi";
import MerchantAdAmountModal from "@/components/dashboard/ads/MerchantAdAmountModal";
import { P2PTabKey } from "@/components/dashboard/wallet/types";
import PaymentMethodLabel, { getAdPaymentMethods } from "@/components/dashboard/ads/PaymentMethodLabel";
import P2PTabButton from "@/components/dashboard/wallet/components/P2PTabButton";
import Link from "next/link";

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

  //  Map API → UI
  const mapAdToCard = (ad: P2pAdsData): P2PCard => ({
    id: ad.id,
    name: ad.merchant?.full_name || "Unknown",
    platform: `${showAllTab ? formatUsdLabel(ad.asset) : ad.asset}/${ad.with_fiat}`,
    paymentMethods: getAdPaymentMethods(ad),
    rate: ad.fixed_price,
    limit: `${formatMoney(ad.order_limit_min * ad.fixed_price)} - ${formatMoney(ad.order_limit_max * ad.fixed_price)} ${ad.with_fiat}`,
    available: `${ad.total_amount} ${showAllTab ? formatUsdLabel(ad.asset) : ad.asset}`,
    timeText: `${ad.payment_time_limit} min`,
    type: ad.type,
    // userImage: ad.user?.avatar || "",
    userImage: ad.merchant?.avatar || "",
    currency: ad.with_fiat,
    ad,
  });

  const activeSide = activeP2PTab === "all" ? undefined : activeP2PTab === "wallet-balance" ? "buy" : "sell";
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getMyAds({ type: activeSide })
      .then(res => { if (!cancelled) setAds(res?.data?.data ?? []); })
      .catch(err => {
        if (!cancelled) {
          console.error(err);
          setAds([]);
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [activeSide]);

  const filteredCards = ads.filter(ad => !activeSide || ad.type === activeSide).map(mapAdToCard);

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
                    <div className="payment-card p-3 p-md-4 border border-secondary">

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
                            <span
                              className={`badge rounded-pill px-2 py-1 text-uppercase ${
                                c.type === "sell" ? "bg-danger" : "bg-success"
                              }`}
                              style={{ fontSize: "11px", letterSpacing: "0.5px" }}
                            >
                              {c.type}
                            </span>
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
                      <div className="card-footer d-flex justify-content-between align-items-center">
                        <div>
                          <small>
                            <strong>Limit:</strong> {c.limit}
                          </small>
                          <p className="mb-0">
                            <strong>Available:</strong> {parseFloat(c.available).toFixed(2)}
                          </p>
                        </div>

                        <div className="d-flex flex-wrap justify-content-end gap-2">
                            {showAllTab && (
                              <button type="button" className="merchant-ad-amount-edit"
                                aria-label="Edit ad amount" title="Edit amount" onClick={() => setEditingAd(c.ad)}>
                                <i className="fa-solid fa-pen" aria-hidden="true" />
                              </button>
                            )}
                            <Link href={`/dashboard/merchant/ads?id=${c.id}`}
                              className="btn btn-primary btn-sm"
                            >
                              {showAllTab ? "Edit Ad" : "Edit"}
                            </Link>
                            <button
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDelete(c.id)}
                            >
                                Delete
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
        onAmountChanged={(id, amount) => setAds(current => current.map(ad =>
          ad.id === id ? { ...ad, total_amount: amount } : ad
        ))} />}
    </div>
  );
}
