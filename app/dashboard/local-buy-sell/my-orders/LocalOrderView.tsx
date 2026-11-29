"use client";

import { getTrade, type TradeData } from "@/app/api/trade";
import { AUTH_KEYS, getAccessToken, getUserInfo } from "@/utils/auth";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

const orderViews = "/dashboard/local-buy-sell/my-orders";
type Session = { userId: number; token: string };

export default function LocalOrderView({ side, children }: {
  side: "buy" | "sell";
  children: ReactNode;
}) {
  const router = useRouter();
  const tradeId = Number(useSearchParams().get("trade_id"));
  const [session, setSession] = useState<Session | null>();
  const [result, setResult] = useState<{
    session: Session;
    tradeId: number;
    allowed: boolean;
  }>();

  useEffect(() => {
    const syncSession = () => {
      const token = getAccessToken();
      const userId = Number(getUserInfo()?.id);
      setSession(previous => {
        if (!token || !Number.isSafeInteger(userId) || userId < 1) return null;
        return previous?.token === token && previous.userId === userId ? previous : { userId, token };
      });
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === AUTH_KEYS.ACCESS_TOKEN || event.key === AUTH_KEYS.USER) syncSession();
    };
    syncSession();
    window.addEventListener("authStateChanged", syncSession);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("authStateChanged", syncSession);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const validTradeId = Number.isSafeInteger(tradeId) && tradeId > 0;
  useEffect(() => {
    if (!session || !validTradeId) return;
    let active = true;
    const isCurrent = () => active && getAccessToken() === session.token &&
      Number(getUserInfo()?.id) === session.userId;

    void getTrade(tradeId).then((response) => {
      if (!isCurrent()) return;
      const trade: TradeData | undefined = response?.data;
      const isSeller = Number(trade?.client_id) === session.userId;
      const isBuyer = Number(trade?.customer_id) === session.userId;
      if (Number(trade?.id) !== tradeId || isSeller === isBuyer) {
        setResult({ session, tradeId, allowed: false });
        return;
      }
      const viewerSide = isSeller ? "sell" : "buy";
      if (viewerSide !== side) {
        router.replace(`${orderViews}/${viewerSide}-view/?trade_id=${tradeId}`);
        return;
      }
      setResult({ session, tradeId, allowed: true });
    }).catch(() => {
      if (isCurrent()) setResult({ session, tradeId, allowed: false });
    });

    return () => { active = false; };
  }, [router, session, side, tradeId, validTradeId]);

  if (!validTradeId) return <p className="text-center py-5 text-muted">Invalid order ID.</p>;
  const currentResult = result && result.session === session && result.tradeId === tradeId ? result : undefined;
  if (session === null || currentResult?.allowed === false) {
    return <p className="text-center py-5 text-danger" role="status">This order is unavailable to your account.</p>;
  }
  if (!currentResult?.allowed) return <p className="text-center py-5 text-muted" role="status">Loading order…</p>;

  return <>{children}</>;
}
