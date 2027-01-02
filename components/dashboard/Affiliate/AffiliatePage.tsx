"use client";

import { getAffiliateData } from "@/app/api/affiliate";
import Image from "next/image";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import AffiliatePackages from "../Affiliatepackages";

// ─── Types ─────────────────────────────────────────────────────────────────

type AffiliateProfile = {
  name: string;
  avatarSrc: string;
  levelLabel: string;
  commissionLabel: string;
  availableAmount: string;
};

type AffiliateStats = {
  totalEarnings: string;
  usersReferred: number;
  last30Days: string;
  commissionLabel?: string;
};

type AffiliateBlock = {
  exists: boolean;
  id?: number;
  referral_code: string | null;
  referral_link: string | null;
  commission: string;
  total_earnings: string;
  available_balance: string;
  status: string | null;
};

type ReferredUserRow = {
  id: string;
  name: string;
  avatarSrc: string;
  registered: string;
  time: string;
  totalEarned: string;
};

type Pagination = {
  current: number;
  pages: number[];
  showDots?: boolean;
};

type SharePlatform =
  | "facebook" | "telegram" | "whatsapp" | "linkedin"
  | "twitter"  | "youtube"  | "tiktok"  | "link";

const SHARE_ITEMS: Array<{ platform: SharePlatform; iconClass: string }> = [
  { platform: "facebook",  iconClass: "fab fa-facebook-f" },
  { platform: "telegram",  iconClass: "fab fa-telegram-plane" },
  { platform: "whatsapp",  iconClass: "fab fa-whatsapp" },
  { platform: "linkedin",  iconClass: "fab fa-linkedin-in" },
  { platform: "twitter",   iconClass: "fab fa-twitter" },
  { platform: "youtube",   iconClass: "fab fa-youtube" },
  { platform: "tiktok",    iconClass: "fab fa-tiktok" },
  { platform: "link",      iconClass: "fas fa-link" },
];

// ─── Container ─────────────────────────────────────────────────────────────

export default function AffiliatePageContainer({ title = "Affiliate" }: { title?: string }) {
  const [loading, setLoading]             = useState(true);
  const [currentPage, setCurrentPage]     = useState(1);
  const [profile, setProfile]             = useState<AffiliateProfile | null>(null);
  const [stats, setStats]                 = useState<AffiliateStats | null>(null);
  const [activeReferral, setActiveReferral] = useState<{ link: string | null; code: string | null }>({ link: null, code: null });
  const [defaultAffiliate, setDefaultAffiliate] = useState<AffiliateBlock | null>(null);
  const [specialAffiliate, setSpecialAffiliate] = useState<AffiliateBlock | null>(null);
  const [referredUsers, setReferredUsers] = useState<ReferredUserRow[]>([]);
  const [pagination, setPagination]       = useState<Pagination>({ current: 1, pages: [1] });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await getAffiliateData(currentPage);
        const d = data?.data;
        if (!d) return;

        setProfile({
          name:            d.profile.name,
          avatarSrc:       d.profile.avatar_src,
          levelLabel:      d.profile.level_label,
          commissionLabel: d.profile.commission_label,
          availableAmount: d.profile.available_amount,
        });

        setStats({
          totalEarnings: d.stats.total_earnings,
          usersReferred: d.stats.users_referred,
          last30Days:    d.stats.last_30_days,
          commissionLabel: d.profile.commission_label,
        });

        setDefaultAffiliate(d.affiliates?.default ?? null);
        setSpecialAffiliate(d.affiliates?.special ?? null);

        setActiveReferral({
          link: d.referral?.link,
          code: d.referral?.code,
        });

        setReferredUsers(
          (d.referred_users?.data ?? []).map((u: {
            id: string | number;
            name: string;
            avatar_src: string;
            registered: string;
            time: string;
            total_earned: string;
          }) => ({
            id:          String(u.id),
            name:        u.name,
            avatarSrc:   u.avatar_src,
            registered:  u.registered,
            time:        u.time,
            totalEarned: u.total_earned,
          }))
        );

        const last    = d.pagination?.last    ?? 1;
        const current = d.pagination?.current ?? 1;
        const pages   = Array.from({ length: Math.min(last, 5) }, (_, i) => i + 1);
        setPagination({ current, pages, showDots: last > 5 });

      } catch (err) {
        console.error("Affiliate load error:", err);
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [currentPage]);

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center py-5">
        <div className="spinner-border text-warning" role="status" />
      </div>
    );
  }

  if (!profile || !stats) return null;

  return (
    <AffiliatePage
      title={title}
      profile={profile}
      stats={stats}
      activeReferral={activeReferral}
      defaultAffiliate={defaultAffiliate}
      specialAffiliate={specialAffiliate}
      referredUsers={referredUsers}
      pagination={pagination}
      onPageChange={setCurrentPage}
    />
  );
}

// ─── Presentational component ──────────────────────────────────────────────

function AffiliatePage({
  title = "Affiliate",
  profile,
  stats,
  activeReferral,
  defaultAffiliate,
  specialAffiliate,
  referredUsers,
  pagination,
  onPageChange,
}: {
  title?: string;
  profile: AffiliateProfile;
  stats: AffiliateStats;
  activeReferral: { link: string | null; code: string | null };
  defaultAffiliate: AffiliateBlock | null;
  specialAffiliate: AffiliateBlock | null;
  referredUsers: ReferredUserRow[];
  pagination: Pagination;
  onPageChange?: (page: number) => void;
}) {
  const [refLink, setRefLink] = useState(activeReferral.link ?? "");

  const handleCopy = async (link?: string) => {
    const text = link ?? refLink;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Referral link copied!");
    } catch {
      const input = document.createElement("input");
      input.value = text;
      document.body.appendChild(input);
      input.select();
      try { input.setSelectionRange(0, 99999); document.execCommand("copy"); } catch { /* ignore */ }
      document.body.removeChild(input);
    }
  };

  const handleShare = (platform: SharePlatform) => {
    const encoded = encodeURIComponent(refLink);
    const map: Record<SharePlatform, string> = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encoded}`,
      telegram: `https://t.me/share/url?url=${encoded}`,
      whatsapp: `https://wa.me/?text=${encoded}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`,
      twitter:  `https://twitter.com/intent/tweet?url=${encoded}`,
      youtube:  `https://www.youtube.com`,
      tiktok:   `https://www.tiktok.com`,
      link:     "",
    };
    if (["youtube", "tiktok", "link"].includes(platform)) {
      void handleCopy();
      return;
    }
    window.open(map[platform], "_blank", "noopener,noreferrer");
  };

    const tabs = [
      {
        id: "affiliate_dashboard",
        label: "Affiliate Dashboard",
      },
      {
        id: "affiliate_packages",
        label: "All Investment",
      },
      { id: "commission_history", label: "Commission History" },
      { id: "payout_history", label: "Payout History" },
      { id: "marketing_tools", label: "Marketing Tools" },
    ];
  
    const [activeTab, setActiveTab] = useState("affiliate_dashboard");
    const selectedTab = tabs.find((tab) => tab.id === activeTab) || tabs[0];

  return (
    <div className="affiliate-redesign">
      <header className="affiliate-hero-heading">
        <div className="affiliate-heading-icon"><i className="fas fa-link" /></div>
        <div><h2 className="page-title">{title}</h2><p>Invite friends, grow your network and earn lifetime commission from their activities.</p></div>
      </header>

      <section className="your-information-box-items">
        <div className="containers">

          {/* Tabs */}
          <ul className="nav nav-pills affiliate-tabs mb-3">
            {tabs.map((tab) => (
              <li className="nav-item me-2" key={tab.id}>
                <button
                  className={`nav-link ${
                    activeTab === tab.id ? "active" : ""
                  }`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              </li>
            ))}
          </ul>

          {selectedTab.id === 'affiliate_packages' && (
            <AffiliatePackages />
          )}


          {selectedTab.id !== 'affiliate_packages' && (
          <>
            {/* ── Profile + Stats ── */}
            <div className="row g-3 mb-2 affiliate-top-row">
              <div className="col-lg-6">
                <ProfileCard profile={profile} />
              </div>
              <div className="col-lg-6">
                <StatisticsCard stats={stats} />
              </div>
            </div>

            {/* ── Affiliate Blocks ── */}
            <section className="affiliate-accounts-section">
            <h2 className="section-title affiliate-section-title"><i className="fas fa-layer-group" />Your Affiliate Accounts</h2>
            <div className="row g-3">

              {/* Default affiliate — always exists */}
              <div className="col-lg-6">
                <AffiliateBlockCard
                  type="default"
                  label="Default Affiliate"
                  badge="Auto"
                  badgeClass="badge-default"
                  description="Auto-created when you registered. Share this link to start earning."
                  block={defaultAffiliate}
                  onCopy={handleCopy}
                  onShare={handleShare}
                  refLink={refLink}
                  onChangeLink={setRefLink}
                  isActive={!specialAffiliate?.exists}
                />
              </div>

              {/* Special affiliate — may or may not exist */}
              <div className="col-lg-6">
                <AffiliateBlockCard
                  type="special"
                  label="Special Affiliate"
                  badge="Special"
                  badgeClass="badge-special"
                  description={
                    specialAffiliate?.exists
                      ? "Admin-assigned special commission rate."
                      : "Not assigned yet. Contact support to get a special affiliate account."
                  }
                  block={specialAffiliate}
                  onCopy={handleCopy}
                  onShare={handleShare}
                  refLink={refLink}
                  onChangeLink={setRefLink}
                  isActive={!!specialAffiliate?.exists}
                />
              </div>
            </div>
            </section>

            <div className="row g-3 affiliate-extra-row">
              <div className="col-lg-8"><EarningsOverview stats={stats} /></div>
              <div className="col-lg-4"><CommissionLevel profile={profile} /></div>
            </div>
          </>
          )}

          {/* ── Referred Users Table ── */}
          {selectedTab.id !== 'affiliate_packages' && <>
          <h2 className="section-title affiliate-section-title affiliate-referred-title"><i className="fas fa-users" />Referred Users</h2>
          <ReferredUsersTable
            rows={referredUsers}
            pagination={pagination}
            onPageChange={onPageChange}
          />
          </>}

        </div>
      </section>
    </div>
  );
}

// ─── AffiliateBlockCard ────────────────────────────────────────────────────

function AffiliateBlockCard({
  type, label, badge, badgeClass, description, block, onCopy, isActive,
}: {
  type: "default" | "special";
  label: string;
  badge: string;
  badgeClass: string;
  description: string;
  block: AffiliateBlock | null;
  onCopy: (link: string) => void;
  onShare: (p: SharePlatform) => void;
  refLink: string;
  onChangeLink: (v: string) => void;
  isActive: boolean;
}) {
  const exists = block?.exists ?? false;

   const handleCopy = async (link?: string) => {
    const text = link ?? block?.referral_link;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Referral link copied!");
    } catch {
      const input = document.createElement("input");
      input.value = text;
      document.body.appendChild(input);
      input.select();
      try { input.setSelectionRange(0, 99999); document.execCommand("copy"); } catch { /* ignore */ }
      document.body.removeChild(input);
    }
  };

  const handleShare = (platform: SharePlatform) => {
    const encoded = encodeURIComponent(block?.referral_link ?? "");
    const map: Record<SharePlatform, string> = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encoded}`,
      telegram: `https://t.me/share/url?url=${encoded}`,
      whatsapp: `https://wa.me/?text=${encoded}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`,
      twitter:  `https://twitter.com/intent/tweet?url=${encoded}`,
      youtube:  `https://www.youtube.com`,
      tiktok:   `https://www.tiktok.com`,
      link:     "",
    };
    if (["youtube", "tiktok", "link"].includes(platform)) {
      void handleCopy();
      return;
    }
    window.open(map[platform], "_blank", "noopener,noreferrer");
  };

  return (
    <div className={`info-card p-4 h-100 ${isActive ? "affiliate-card-active" : ""}`}>
      {/* Header */}
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div className="d-flex align-items-center gap-2">
          <i className={`fas ${type === "special" ? "fa-star text-warning" : "fa-user text-info"} `} />
          <h6 className="text-white mb-0 fw-bold">{label}</h6>
        </div>
        <span className={`badge ${badgeClass}`}>{badge}</span>
      </div>

      <div className="affiliate-block-inner">
      <p className="text-secondary small mb-3">{description}</p>

      {exists && block ? (
        <>
          {/* Commission + Earnings row */}
          <div className="row g-2 mb-3">
            <div className="col-6">
              <div className="stat-mini">
                <p className="text-secondary small mb-0">Commission</p>
                <h6 className="text-white mb-0">{block.commission}</h6>
              </div>
            </div>
            <div className="col-6">
              <div className="stat-mini">
                <p className="text-secondary small mb-0">Earnings</p>
                <h6 className="text-white mb-0">{block.total_earnings}</h6>
              </div>
            </div>
            <div className="col-6">
              <div className="stat-mini">
                <p className="text-secondary small mb-0">Available</p>
                <h6 className="text-white mb-0">{block.available_balance}</h6>
              </div>
            </div>
            <div className="col-6">
              <div className="stat-mini">
                <p className="text-secondary small mb-0">Status</p>
                <span className={`badge ${block.status === "active" ? "bg-success" : "bg-danger"}`}>
                  {block.status}
                </span>
              </div>
            </div>
          </div>

        </>
      ) : (
        <div className="not-enrolled-mini text-center py-3">
          <i className="fas fa-lock fa-lg text-secondary mb-2 d-block" />
          <p className="text-secondary small mb-0">Not activated</p>
        </div>
      )}

      <div className="col-12 mb-4">
        <ReferralCard
          link={block?.referral_link ?? ""}
          onChangeLink={() => {}}
          onCopy={() => handleCopy()}
          onShare={handleShare}
        />
      </div>
      </div>
    </div>
  );
}

// ─── Other sub-components (unchanged) ─────────────────────────────────────

function ProfileCard({ profile }: { profile: AffiliateProfile }) {
  return (
    <div className="info-card profile-main">
      <h3 className="affiliate-card-heading"><i className="fas fa-user" />Your Information</h3>
      <div className="affiliate-profile-inner">
        <div className="affiliate-profile-main">
          <div className="avatar-wrapper"><Image src={profile.avatarSrc} alt="Profile" width={64} height={64} className="profile-img" /><span className="affiliate-avatar-check"><i className="fas fa-check" /></span></div>
          <div className="profile-details">
            <h4 className="text-white fw-bold d-flex align-items-center">{profile.name}<span className="badge-star"><i className="fas fa-star" /></span></h4>
            <div className="level-small d-flex text-secondary"><span><i className="fas fa-award me-1" />{profile.levelLabel}</span><span className="affiliate-divider">|</span><span><i className="fas fa-coins me-1" />{profile.commissionLabel}</span></div>
            <div className="affiliate-available"><i className="fas fa-coins" /><div><span>Available Earnings</span><strong>{profile.availableAmount}</strong></div></div>
          </div>
        </div>
        <div className="affiliate-profile-footer"><span><i className="fas fa-trophy" />Total All-Time Wins <strong>$0.00</strong></span><span><i className="fas fa-bullseye" />Wins Due <strong>$0.00</strong></span></div>
      </div>
    </div>
  );
}

function StatisticsCard({ stats }: { stats: AffiliateStats }) {
  return (
    <div className="info-card">
      <div className="affiliate-stats-heading"><h3 className="affiliate-card-heading"><i className="fas fa-chart-bar" />Affiliate Statistics</h3><span className="affiliate-period-label">Last 30 days<i className="fas fa-chevron-down" /></span></div>
      <div className="row g-2 affiliate-stats-grid">
        <div className="col-6">
          <div className="stat-item d-flex">
            <div className="icon-square bg-pink"><i className="fas fa-users" /></div>
            <div>
              <h5 className="price-text">{stats.usersReferred}</h5>
              <p className="small text-secondary">Total Referrals</p>
            </div>
          </div>
        </div>
        <div className="col-6">
          <div className="stat-item d-flex">
            <div className="icon-square bg-pink"><i className="fas fa-wallet" /></div>
            <div>
              <h5 className="price-text">{stats.totalEarnings}</h5>
              <p className="small text-secondary">Total Earnings</p>
            </div>
          </div>
        </div>
        <div className="col-6">
          <div className="stat-item d-flex">
            <div className="icon-square bg-blue me-3"><i className="fas fa-clock" /></div>
            <div>
              <h5 className="price-text">{stats.last30Days}</h5>
              <p className="small text-secondary">Last 30 Days</p>
            </div>
          </div>
        </div>
        <div className="col-6">
          <div className="stat-item d-flex"><div className="icon-square bg-purple affiliate-percent-icon"><i className="fas fa-certificate" /><span>%</span></div><div><h5 className="price-text">{stats.commissionLabel?.replace(/\s*commission\s*/i, "") ?? "—"}</h5><p className="small text-secondary">Your Commission</p></div></div>
        </div>
      </div>
    </div>
  );
}

function EarningsOverview({ stats }: { stats: AffiliateStats }) {
  return <section className="affiliate-mini-panel earnings-overview"><h3><i className="fas fa-chart-column" />Earnings Overview</h3><div className="earnings-summary"><div className="earnings-total"><i className="fas fa-sack-dollar" /><span>Your Total Earnings<strong>{stats.totalEarnings}</strong></span></div><div><i className="fas fa-calendar-days" /><span>This Month<strong>{stats.last30Days}</strong></span></div><div><i className="fas fa-calendar-days" /><span>Last 30 Days<strong>{stats.last30Days}</strong></span></div></div></section>;
}

function CommissionLevel({ profile }: { profile: AffiliateProfile }) {
  const commissionRate = profile.commissionLabel.replace(/\s*commission\s*/i, "").trim();
  return <section className="affiliate-mini-panel commission-level"><h3><i className="fas fa-layer-group" />Commission &amp; Level</h3><dl><div><dt><i className="fas fa-crown" />Your Level</dt><dd className="affiliate-level-chip">{profile.levelLabel}</dd></div><div><dt><span className="commission-rate-symbol"><i className="fas fa-percent" /></span>Commission Rate</dt><dd>{commissionRate}</dd></div><div><dt><i className="fas fa-arrow-up" />Next Level</dt><dd>Level 2</dd></div><div><dt><i className="fas fa-users" />Required Referrals</dt><dd>10 Users</dd></div></dl></section>;
}

function ReferralCard({
  link, onChangeLink, onCopy, onShare,
}: {
  link: string;
  onChangeLink: (v: string) => void;
  onCopy: () => void;
  onShare: (p: SharePlatform) => void;
}) {
  return (
    <div className="info-card border-0 p-0">
      <div className="row g-4 align-items-end">
        <div className="col-lg-12">
          <p className="small fw-bold text-white mb-2">Active Referral Link</p>
          <div className="d-flex gap-2">
            <div className="flex-grow-1">
              <input
                type="text"
                className="referral-box px-3 affiliate-link-input"
                placeholder="https://yourdomain.com/sign-up?ref=xxxxx"
                value={link}
                onChange={(e) => onChangeLink(e.target.value)}
              />
            </div>
            <button type="button" className="btn btn-copy-link" onClick={onCopy}>
              <i className="far fa-copy" /> Copy Link
            </button>
          </div>
        </div>
        <div className="col-lg-12">
          <p className="small fw-bold text-white mb-2">Share Your Link</p>
          <div className="d-flex flex-wrap gap-2">
            {SHARE_ITEMS.map((s) => (
              <button
                key={s.platform}
                type="button"
                className="share-icon"
                onClick={() => onShare(s.platform)}
                aria-label={`Share on ${s.platform}`}
              >
                <i className={s.iconClass} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ReferredUsersTable({
  rows, pagination, onPageChange,
}: {
  rows: ReferredUserRow[];
  pagination: Pagination;
  onPageChange?: (page: number) => void;
}) {
  const [search, setSearch] = useState("");
  const filteredRows = rows.filter((row) => row.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="statiscal-table-wrapper">
      <div className="affiliate-table-toolbar"><span><i className="fas fa-users" />Referred users</span><label><i className="fas fa-search" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by username..." /></label></div>
      <div className="table-responsive">
        <table className="table custom-style-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Username</th>
              <th>Registered</th>
              <th>First Activity</th>
              <th>Total Bet</th>
              <th>Commission</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="affiliate-empty-state">
                  <i className="fas fa-users" /><strong>No Referred Users Yet!</strong>
                  <span>Share your affiliate link to invite users and start earning commission.</span>
                  <button type="button" onClick={() => document.querySelector(".affiliate-link-input")?.scrollIntoView({ behavior: "smooth", block: "center" })}><i className="fas fa-link" />Invite Now<i className="fas fa-arrow-right" /></button>
                </td>
              </tr>
            ) : (
              filteredRows.map((r, index) => (
                <tr key={r.id}>
                  <td>{index + 1}</td>
                  <td>
                    <div className="user-info">
                      <Image src={r.avatarSrc} alt="" width={32} height={32} />
                      <span>{r.name}</span>
                    </div>
                  </td>
                  <td>{r.registered}</td>
                  <td>{r.time}</td>
                  <td>
                    <div className="earned-info">
                      <span className="coin-icon">$</span> {r.totalEarned}
                    </div>
                  </td>
                  <td>{r.totalEarned}</td><td><span className="affiliate-status">Active</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <PaginationBar pagination={pagination} onPageChange={onPageChange} />
      </div>
    </div>
  );
}

function PaginationBar({ pagination, onPageChange }: {
  pagination: Pagination;
  onPageChange?: (page: number) => void;
}) {
  const goTo = (p: number) => onPageChange?.(p);
  return (
    <div className="pagination-wrapper">
      <button className="page-item" onClick={() => goTo(Math.max(1, pagination.current - 1))}>&lt;</button>
      {pagination.pages.map((p) => (
        <button
          key={p}
          className={`page-item ${p === pagination.current ? "active" : ""}`}
          onClick={() => goTo(p)}
        >
          {p}
        </button>
      ))}
      {pagination.showDots && <span className="dots">...</span>}
      <button className="page-item" onClick={() => goTo(pagination.current + 1)}>&gt;</button>
    </div>
  );
}
