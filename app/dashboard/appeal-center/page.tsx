"use client";

import { getUserAppeals, getUserAppealStats, type AppealRow, type AppealStats } from "@/app/api/merchant";
import P2PTopNav from "@/components/dashboard/p2p/P2PTopNav";
import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./UserAppeals.module.css";

const PAGE_SIZE = 10;

function statusClass(status: string) {
  const value = status.toLowerCase();
  if (value.includes("resolv") || value.includes("approv")) return styles.resolved;
  if (value.includes("reject") || value.includes("cancel")) return styles.cancelled;
  if (value.includes("review")) return styles.review;
  return styles.pending;
}

export default function UserAppealCenterPage() {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<AppealRow[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<AppealStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [orderId, setOrderId] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    setOrderId(new URLSearchParams(window.location.search).get("order_id") ?? "");
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void getUserAppeals({ page, per_page: PAGE_SIZE }).then((result) => {
      if (!active) return;
      setRows(result.data?.data ?? []);
      setTotal(result.data?.total ?? result.total_appeal_count ?? 0);
    }).catch((cause: unknown) => {
      if (!active) return;
      setError(cause instanceof Error ? cause.message : "Unable to load your appeals.");
      setRows([]);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, retry]);

  useEffect(() => {
    let active = true;
    void getUserAppealStats().then((result) => { if (active) setStats(result); }).catch(() => { if (active) setStats(null); });
    return () => { active = false; };
  }, [retry]);

  const createHref = orderId ? `/dashboard/appeal-center/create?order_id=${encodeURIComponent(orderId)}` : "/dashboard/appeal-center/create";
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <main className={styles.page}>
      <P2PTopNav />
      <div className={styles.content}>
        <header className={styles.header}>
          <span className={styles.headerIcon}><i className="fa-solid fa-scale-balanced" aria-hidden="true" /></span>
          <div className={styles.headerText}><span className={styles.eyebrow}>P2P support</span><h1>My Appeals</h1><p>Track disputes for your P2P orders and review their progress.</p></div>
          <Link href={createHref} className={styles.createButton}><i className="fa-solid fa-plus" aria-hidden="true" /> Create Appeal</Link>
        </header>

        {orderId && <div className={styles.selectedOrder}><i className="fa-solid fa-circle-info" aria-hidden="true" /><span>Appealing order <strong>{orderId}</strong>?</span><Link href={createHref}>Continue to appeal <i className="fa-solid fa-arrow-right" aria-hidden="true" /></Link></div>}

        <div className={styles.stats}>
          <div className={styles.stat}><span><i className="fa-solid fa-layer-group" aria-hidden="true" /> Total Appeals</span><strong>{stats?.total ?? (loading ? "…" : total)}</strong></div>
          <div className={styles.stat}><span><i className="fa-regular fa-clock" aria-hidden="true" /> Pending</span><strong>{stats?.pending ?? "…"}</strong></div>
          <div className={styles.stat}><span><i className="fa-solid fa-magnifying-glass" aria-hidden="true" /> Under Review</span><strong>{stats?.under_review ?? "…"}</strong></div>
          <div className={styles.stat}><span><i className="fa-solid fa-circle-check" aria-hidden="true" /> Resolved</span><strong>{stats?.resolved ?? "…"}</strong></div>
        </div>

        <section className={styles.list} aria-label="Your appeals">
          <div className={styles.listHeader}><div><h2>Appeals List</h2><p>Your submitted appeals and their current status</p></div><span>{total} total</span></div>
          {loading ? <div className={styles.message}>Loading appeals…</div> : error ? <div className={styles.message}><p>{error}</p><button type="button" onClick={() => setRetry(value => value + 1)}>Try again</button></div> : rows.length === 0 ? <div className={styles.message}><i className="fa-regular fa-folder-open" aria-hidden="true" /><h3>No appeals yet</h3><p>Your submitted appeals will appear here.</p><Link href={createHref}>Create an appeal</Link></div> : <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>Appeal</th><th>Order</th><th>Reason</th><th>Amount</th><th>Other Party</th><th>Status</th><th>Date</th><th><span className="visually-hidden">Action</span></th></tr></thead><tbody>{rows.map((appeal) => <tr key={appeal.id}><td><strong>APL-{String(appeal.id).padStart(4, "0")}</strong></td><td>{appeal.order_id || "—"}</td><td>{appeal.type || "—"}</td><td>{appeal.amount || "—"}</td><td>{appeal.client || "—"}</td><td><span className={`${styles.status} ${statusClass(appeal.status_text || appeal.status)}`}>{appeal.status_text || appeal.status}</span></td><td>{appeal.date || "—"}</td><td>{appeal.details_url && <Link href={appeal.details_url} className={styles.viewLink} aria-label={`View order ${appeal.order_id}`}><i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" /></Link>}</td></tr>)}</tbody></table></div>}
          {!loading && !error && totalPages > 1 && <nav className={styles.pagination} aria-label="Appeal pages"><span>Page {page} of {totalPages}</span><div><button type="button" disabled={page === 1} onClick={() => setPage(value => value - 1)}>Previous</button><button type="button" disabled={page >= totalPages} onClick={() => setPage(value => value + 1)}>Next</button></div></nav>}
        </section>
      </div>
    </main>
  );
}
