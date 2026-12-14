/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  getMerchantAppeals,
  getMerchantAppealStats,
  AppealRow,
  AppealStats,
} from "@/app/api/merchant";
import { AppealLineChart, AppealDonutChart, CHART_COLORS, ReasonSlice } from "./AppealCharts";
import styles from "./MerchantAppealCenter.module.css";

// Palette cycled onto whatever reasons the backend actually returns —
// real appeal types don't come with a color, so we assign one here.
const REASON_COLORS = [CHART_COLORS.total, "#68d7f5", "#54a2f2", "#8a98ef", "#83d3c5", "#7dd3b0"];

// Fallback shown only if /appeal-stats fails to load (e.g. before the
// migration has run in an environment) so the dashboard doesn't blank out.
const FALLBACK_STATS: AppealStats = {
  total: 0,
  pending: 0,
  under_review: 0,
  resolved: 0,
  cancelled: 0,
  overview: [],
  reasons: [],
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function renderStatusBadge(status?: string) {
  const s = (status || "").toLowerCase();

  if (s.includes("pending") || s.includes("appealed")) {
    return (
      <span className="appeal-status appeal-status-pending">
        <i className="fa-solid fa-clock me-1" />
        Pending
      </span>
    );
  }

  if (s.includes("under") || s.includes("review")) {
    return (
      <span className="appeal-status appeal-status-review">
        <i className="fa-solid fa-magnifying-glass me-1" />
        Under Review
      </span>
    );
  }

  if (
    s.includes("resolved") ||
    s.includes("success") ||
    s.includes("approved")
  ) {
    return (
      <span className="appeal-status appeal-status-resolved">
        <i className="fa-solid fa-circle-check me-1" />
        Resolved
      </span>
    );
  }

  if (s.includes("rejected") || s.includes("cancel")) {
    return (
      <span className="appeal-status appeal-status-rejected">
        <i className="fa-solid fa-circle-xmark me-1" />
        Rejected
      </span>
    );
  }

  return (
    <span className="appeal-status appeal-status-default">
      {status || "Unknown"}
    </span>
  );
}

function normalizeImageUrl(url?: string | null) {
  if (!url) return "/images/default-user.png";

  let clean = url.trim();

  const lastHttp = Math.max(clean.lastIndexOf("http://"), clean.lastIndexOf("https://"));
  if (lastHttp > 0) {
    clean = clean.slice(lastHttp);
  }

  if (/^https?:\/\//i.test(clean)) return clean;

  const base = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
  if (!base) return clean;

  return clean.startsWith("/") ? `${base}${clean}` : `${base}/${clean}`;
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

interface StatCardProps {
  icon: string;
  iconBg: string;
  label: string;
  value: number | string;
  footnote?: string;
  footnoteColor?: string;
  iconColor?: string;
}

function StatCard({ icon, iconBg, label, value, footnote, footnoteColor, iconColor = "#fff" }: StatCardProps) {
  return (
    <div className={styles.statCard} style={{ "--stat-accent": iconBg } as React.CSSProperties}>
      <span className={styles.statIcon} style={{ color: iconColor }}><i className={icon} aria-hidden="true" /></span>
      <span className={styles.statLabel}>{label}</span>
      <strong className={styles.statValue}>{value}</strong>
      {footnote && <span className={styles.statFootnote} style={{ color: footnoteColor }}>{footnote}</span>}
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function AppealCenterPage() {
  const router = useRouter();
  const [appeals, setAppeals] = useState<AppealRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState<number | null>(null);

  const [stats, setStats] = useState<AppealStats>(FALLBACK_STATS);
  const [statsLoading, setStatsLoading] = useState(true);

  const fetchStats = async () => {
    setStatsLoading(true);
    try {
      const res = await getMerchantAppealStats(30);
      setStats(res);
    } catch (err) {
      console.error("Error fetching appeal stats:", err);
      setStats(FALLBACK_STATS);
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchAppeals = async (page = 1) => {
    setLoading(true);
    setError(null);

    try {
      const res = await getMerchantAppeals({
        page,
        per_page: 10,
      });

      const topTotal = typeof (res as any).total_appeal_count === "number" ? (res as any).total_appeal_count : null;

      const maybeData = (res as any).data;
      let list: any[] = [];
      let pageObj: any = null;

      if (Array.isArray(maybeData)) {
        list = maybeData;
      } else if (maybeData && Array.isArray(maybeData.data)) {
        list = maybeData.data;
        pageObj = maybeData;
      } else if (Array.isArray(res as any)) {
        list = res as any;
      }

      setAppeals(list as AppealRow[]);

      if (topTotal !== null) {
        setTotalCount(topTotal);
      } else if (pageObj && typeof pageObj.total === "number") {
        setTotalCount(pageObj.total);
      }
    } catch (err: any) {
      console.error("Error fetching appeals:", err);

      setError(err?.message || "Failed to load appeals");
      setAppeals([]);
      setTotalCount(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppeals(1);
    void fetchStats();
  }, []);

  // Only the 5 most recent rows are shown on the dashboard, matching Image 1;
  // the full paginated list still lives behind "View All Appeals".
  const recentAppeals = useMemo(() => appeals.slice(0, 5), [appeals]);

  const reasonSlices: ReasonSlice[] = stats.reasons.map((r, i) => ({
    label: r.label,
    value: r.value,
    color: REASON_COLORS[i % REASON_COLORS.length],
  }));

  const pct = (n: number) => (stats.total > 0 ? ((n / stats.total) * 100).toFixed(1) : "0.0");

  return (
    <div className={`appeal-page ${styles.page}`}>
      <div className="container-fluid appeal-container">
        <div className="appeal-section">

          {/* =========================================
              HEADER
          ========================================== */}
          <div className={`appeal-header ${styles.header}`}>
            <div className={styles.headerIdentity}>
              <span className={styles.headerIcon}><i className="fa-solid fa-comments" aria-hidden="true" /></span>
              <div>
                <span className={styles.eyebrow}>Merchant support</span>
                <h2 className={`appeal-title ${styles.title}`}>Dispute &amp; Appeal Center</h2>
                <p className={`appeal-description ${styles.description}`}>Manage and track all your disputes and appeals in one place.</p>
              </div>
            </div>
            <div className={styles.headerActions}>
              <span className={styles.period}><i className="fa-regular fa-calendar" aria-hidden="true" /> Last 30 Days</span>
              <button type="button" className={styles.createButton} onClick={() => router.push("/dashboard/merchant/appeal-center/create")}><i className="fa-solid fa-plus" aria-hidden="true" /> Create New Appeal</button>
            </div>
          </div>

          {/* =========================================
              STAT CARDS
          ========================================== */}
          <div className={styles.statsGrid}>
            <StatCard
              icon="fa-solid fa-comments"
              iconBg={CHART_COLORS.total}
              iconColor="#10232b"
              label="Total Appeals"
              value={statsLoading ? "…" : totalCount ?? stats.total}
            />
            <StatCard
              icon="fa-solid fa-clock"
              iconBg={CHART_COLORS.pending}
              iconColor="#10232b"
              label="Pending"
              value={statsLoading ? "…" : stats.pending}
              footnote={statsLoading ? undefined : `${pct(stats.pending)}% of total`}
              footnoteColor={CHART_COLORS.pending}
            />
            <StatCard
              icon="fa-solid fa-eye"
              iconBg="#3b82f6"
              label="Under Review"
              value={statsLoading ? "…" : stats.under_review}
              footnote={statsLoading ? undefined : `${pct(stats.under_review)}% of total`}
              footnoteColor="#3b82f6"
            />
            <StatCard
              icon="fa-solid fa-circle-check"
              iconBg="#22c55e"
              label="Resolved"
              value={statsLoading ? "…" : stats.resolved}
              footnote={statsLoading ? undefined : `${pct(stats.resolved)}% of total`}
              footnoteColor="#22c55e"
            />
            <StatCard
              icon="fa-solid fa-circle-xmark"
              iconBg="#ef4444"
              label="Cancelled"
              value={statsLoading ? "…" : stats.cancelled}
              footnote={statsLoading ? undefined : `${pct(stats.cancelled)}% of total`}
              footnoteColor="#ef4444"
            />
          </div>

          {/* =========================================
              CHARTS ROW  (Quick Actions / Appeal Tips columns intentionally omitted)
          ========================================== */}
          <div className={styles.chartsGrid}>
            <section className={styles.chartCard} aria-label="Appeal overview">
              <div className={styles.panelHeading}><span className={styles.panelIcon}><i className="fa-solid fa-chart-line" aria-hidden="true" /></span><div><h3>Appeal Overview</h3><p>Activity over the last 30 days</p></div></div>
              {statsLoading ? (
                <div className={styles.chartPlaceholder}>Loading…</div>
              ) : stats.overview.length === 0 ? (
                <div className={styles.chartPlaceholder}>No appeals in the last 30 days.</div>
              ) : (
                <AppealLineChart data={stats.overview} />
              )}
            </section>
            <section className={styles.chartCard} aria-label="Appeals by reason">
              <div className={styles.panelHeading}><span className={styles.panelIcon}><i className="fa-solid fa-chart-pie" aria-hidden="true" /></span><div><h3>Appeals by Reason</h3><p>What your appeals are about</p></div></div>
              {statsLoading ? (
                <div className={styles.chartPlaceholder}>Loading…</div>
              ) : reasonSlices.length === 0 ? (
                <div className={styles.chartPlaceholder}>No appeals to break down yet.</div>
              ) : (
                <AppealDonutChart data={reasonSlices} />
              )}
            </section>
          </div>

          {/* =========================================
              CONTENT CARD — RECENT APPEALS
          ========================================== */}
          <div className={`appeal-content-card ${styles.recentCard}`}>

            <div className={`appeal-content-header ${styles.recentHeader}`}>
              <div>
                <h4 className="appeal-content-title">
                  <i className="fa-solid fa-shield-halved me-2" aria-hidden="true" />
                  Recent Appeals
                </h4>
                <p className={styles.recentSubtitle}>Latest disputes from your orders</p>
                {/* <p className="appeal-content-subtitle">
                  Review and monitor your customer disputes.
                </p> */}
              </div>
              {/* <button
                type="button"
                onClick={() => router.push("/dashboard/merchant/appeals/all")}
                style={{ background: "transparent", border: "none", color: CHART_COLORS.total, fontSize: 13 }}
              >
                View All Appeals <i className="fa-solid fa-arrow-right ms-1" />
              </button> */}
            </div>

            {loading && (
              <div className="appeal-loading">
                {[1, 2, 3, 4].map((item) => (
                  <div key={item} className="appeal-skeleton-row">
                    <div className="appeal-skeleton skeleton-id" />
                    <div className="appeal-skeleton skeleton-order" />
                    <div className="appeal-skeleton skeleton-type" />
                    <div className="appeal-user-skeleton">
                      <div className="appeal-skeleton skeleton-avatar" />
                      <div>
                        <div className="appeal-skeleton skeleton-name" />
                        <div className="appeal-skeleton skeleton-client" />
                      </div>
                    </div>
                    <div className="appeal-skeleton skeleton-amount" />
                    <div className="appeal-skeleton skeleton-status" />
                    <div className="appeal-skeleton skeleton-date" />
                  </div>
                ))}
              </div>
            )}

            {!loading && error && (
              <div className="appeal-error">
                <div className="appeal-error-icon">
                  <i className="fa-solid fa-triangle-exclamation" />
                </div>
                <div className="appeal-error-content">
                  <h5>Unable to load appeals</h5>
                  <p>{error}</p>
                </div>
                <button type="button" className="appeal-retry-btn" onClick={() => fetchAppeals(1)}>
                  <i className="fa-solid fa-rotate-right me-2" />
                  Retry
                </button>
              </div>
            )}

            {!loading && !error && recentAppeals.length === 0 && (
              <div className="appeal-empty">
                <div className="appeal-empty-icon">
                  <i className="fa-solid fa-comments" />
                </div>
                <h4>No Appeals Found</h4>
                <p>You do not have any appeals right now. New customer appeals will appear here.</p>
              </div>
            )}

            {!loading && !error && recentAppeals.length > 0 && (
              <div className="appeal-table-wrapper">
                <table className="appeal-table">
                  <thead>
                    <tr>
                      <th>Appeal ID</th>
                      <th>Order ID</th>
                      <th>Type</th>
                      <th>Customer</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAppeals.map((a) => (
                      <tr
                        key={a.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => router.push(a.details_url ?? `/dashboard/merchant/ads/${a.viewer_side === "seller" ? "sell" : "p2p"}/?trade_id=${a.p2p_order_id}`)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") router.push(a.details_url ?? `/dashboard/merchant/ads/${a.viewer_side === "seller" ? "sell" : "p2p"}/?trade_id=${a.p2p_order_id}`);
                        }}
                        style={{ cursor: "pointer" }}
                      >
                        <td>
                          <span className="appeal-id">APL-{String(a.id).padStart(4, "0")}</span>
                        </td>
                        <td>
                          <span className="order-id">#{a.order_id}</span>
                        </td>
                        <td>
                          <span className="appeal-type">
                            <i className="fa-solid fa-scale-balanced" />
                            {a.type}
                          </span>
                        </td>
                        <td>
                          <div className="appeal-user">
                            <div className="appeal-user-avatar">
                              <Image
                                src={normalizeImageUrl(a.user_image)}
                                alt={a.customer || "User"}
                                width={40}
                                height={40}
                                unoptimized
                              />
                            </div>
                            <div className="appeal-user-info">
                              <div className="appeal-user-name">{a.customer || "Unknown User"}</div>
                              <div className="appeal-user-client">{a.client || "Customer"}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="appeal-amount">{a.amount}</span>
                        </td>
                        <td>{renderStatusBadge(a.status_text || a.status)}</td>
                        <td>
                          <div className="appeal-date">
                            <i className="fa-regular fa-calendar" />
                            {a.date}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
