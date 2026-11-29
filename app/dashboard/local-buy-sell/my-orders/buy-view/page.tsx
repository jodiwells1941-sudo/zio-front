"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import P2PChatPanel from "@/components/dashboard/p2p/P2PChatPanel";
import { useSearchParams } from "next/navigation";
import LocalOrderView from "../LocalOrderView";
import BuyDetailsCard, { type TradeData as BuyTradeData } from "./BuyDetailsCard";

const PENDING_STATUS = 1;

// Small tolerance so clock skew / rounding right at the boundary doesn't
// cause a false-positive expire the instant the page loads.
const GRACE_MS = 2000;

/**
 * The backend sends naive timestamps ("YYYY-MM-DD HH:mm:ss", no timezone)
 * that represent UTC. If we hand that straight to `new Date(...)`, most
 * browsers parse the non-ISO format as *local* time instead of UTC — in a
 * UTC+6 timezone that silently shifts every deadline 6 hours earlier,
 * which makes fresh, still-valid trades look already expired the instant
 * the page loads. Parse explicitly as UTC to avoid that.
 */
function parseUtcToMs(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();
  // Already has a timezone marker (Z or +HH:MM) — don't double-append Z.
  const hasTz = /Z$|[+-]\d{2}:?\d{2}$/.test(trimmed);
  const iso = hasTz
    ? trimmed.replace(" ", "T")
    : trimmed.replace(" ", "T") + "Z";
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : ms;
}

export default function P2POrderPage() {
  return <LocalOrderView side="buy"><BuyOrderDetails /></LocalOrderView>;
}

function BuyOrderDetails() {
  const searchParams = useSearchParams();
  const tradeId = searchParams.get("trade_id");

  const [tradeStatus, setTradeStatus] = useState<number>(0);
  const [pendingExpire, setPendingExpire] = useState<{
    status: number;
    expireTime: string | null;
  }>({
    status: 0,
    expireTime: null,
  });

  const [pendingTimeLeft, setPendingTimeLeft] = useState(0);
  const expireCalledRef = useRef(false);

  const showChatPanel = tradeStatus > 0 && ![1, 8, 3].includes(tradeStatus);

  const handleAutoExpire = useCallback(() => {
    if (!tradeId || expireCalledRef.current) return;
    expireCalledRef.current = true;
    setPendingTimeLeft(0);
  }, [tradeId]);

  const handleCardStatusChange = useCallback((nextTrade: BuyTradeData) => {
    setTradeStatus(nextTrade.status);
    setPendingExpire({
      status: nextTrade.status,
      expireTime: nextTrade.pending_time_limit ?? null,
    });
    if (nextTrade.status !== PENDING_STATUS) {
      expireCalledRef.current = true;
      setPendingTimeLeft(0);
    } else {
      expireCalledRef.current = false;
    }
  }, []);

  /**
   * SINGLE source of truth for pending-window expiry.
   * - Computes remaining time whenever pendingExpire changes (i.e. after the details card
   *   refreshes the trade).
   * - Logs every value it uses, so a premature fire is always explainable
   *   from the console instead of being a mystery.
   * - Only calls handleAutoExpire once `now() >= endMs + GRACE_MS`, never
   *   from a "was already past when we loaded" shortcut elsewhere.
   */
  useEffect(() => {
    if (pendingExpire.status !== PENDING_STATUS || !pendingExpire.expireTime) {
      setPendingTimeLeft(0);
      return;
    }

    const endMs = parseUtcToMs(pendingExpire.expireTime);
    if (endMs === null) {
      console.warn(
        "[p2p pending-expire] could not parse pending_time_limit, skipping expiry check:",
        pendingExpire.expireTime
      );
      setPendingTimeLeft(0);
      return;
    }

    const tick = () => {
      const nowMs = Date.now();
      const diff = Math.max(0, Math.floor((endMs - nowMs) / 1000));
      setPendingTimeLeft(diff);
      return { diff, nowMs };
    };

    const { diff: initialDiff, nowMs: initialNow } = tick();

    console.debug("[p2p pending-expire check]", {
      expireTime: pendingExpire.expireTime,
      endMs,
      nowMs: initialNow,
      diffSeconds: initialDiff,
      willExpireNow: initialNow >= endMs + GRACE_MS,
    });

    if (initialNow >= endMs + GRACE_MS) {
      void handleAutoExpire();
      return;
    }

    const id = setInterval(() => {
      const { diff, nowMs } = tick();
      if (diff <= 0 && nowMs >= endMs + GRACE_MS) {
        clearInterval(id);
        void handleAutoExpire();
      }
    }, 1000);

    return () => clearInterval(id);
  }, [pendingExpire.status, pendingExpire.expireTime, handleAutoExpire]);

  return (
    <div className="p2pPage mt-5">

      <div className="container p2pContainer">
        <div className="row g-4">
          <div className={showChatPanel ? "col-lg-7" : "col-12 w-100"}>
            <BuyDetailsCard
              pendingStatus={pendingExpire.status}
              pendingTimeLeft={pendingTimeLeft}
              pendingExpireTime={pendingExpire.expireTime}
              onTradeExpired={handleAutoExpire}
              onStatusChange={handleCardStatusChange}
            />
          </div>

          {showChatPanel && (
            <div className="col-lg-5 d-none d-md-block">
              <P2PChatPanel isLocalTrade />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
