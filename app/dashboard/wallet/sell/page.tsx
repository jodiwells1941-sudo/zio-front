"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import OrderPanelNotice from "@/components/dashboard/p2p/OrderPanelNotice";
import { getTrade, type TradeData } from "@/app/api/trade";
import P2PTopNav from "@/components/dashboard/p2p/P2PTopNav";
import P2PChatPanel from "@/components/dashboard/p2p/P2PChatPanel";
import BuyerPaymentCard from "@/components/dashboard/wallet/sell/BuyerPaymentCard";
import {
  PaymentStatus,
  resolveUIStatus,
} from "@/components/dashboard/p2p/P2PTransferCard";

export default function SellPage() {
  const searchParams = useSearchParams();
  const tradeId = searchParams.get("trade_id");
  const panelRequest = useRef(0);
  const [access, setAccess] = useState<{ id: string; allowed: boolean } | null>(null);
  const [uiStatus, setUiStatus] = useState<PaymentStatus>("payment");
  const [tradeStatus, setTradeStatus] = useState<number>(0);

  const showChatPanel = tradeStatus !== 1 && tradeStatus !== 8 && tradeStatus !== 3;

  const fetchTrade = useCallback(async () => {
    const request = ++panelRequest.current;
    if (!tradeId || !Number.isSafeInteger(Number(tradeId)) || Number(tradeId) <= 0) return;

    try {
      const res = await getTrade(Number(tradeId), { panel: "wallet", viewer: "seller" });
      if (request !== panelRequest.current) return;
      setAccess({ id: tradeId, allowed: true });
      const t: TradeData = res?.data;
      const nextStatus = t?.status ?? 0;
      setTradeStatus(nextStatus);
      setUiStatus(resolveUIStatus(nextStatus));
    } catch {
      if (request === panelRequest.current) setAccess({ id: tradeId, allowed: false });
    }
  }, [tradeId]);

  useEffect(() => {
    void fetchTrade();
  }, [fetchTrade]);

  if (!tradeId || access?.id !== tradeId || !access.allowed) {
    const validId = Boolean(tradeId && Number.isSafeInteger(Number(tradeId)) && Number(tradeId) > 0);
    return <OrderPanelNotice backHref="/dashboard/orders/" blocked={Boolean(validId && access?.id === tradeId && !access?.allowed)} hasOrder={validId} />;
  }

  return (
    <div className="p2pPage p2pRoleOrder p2pRoleOrder--sell p2pTradeDetailsPage mt-3">
      <P2PTopNav />

      <div className="container-fluid p2pContainer">
        <div className="row g-4">
          <div className={showChatPanel ? "col-lg-7 col-12" : "col-12 w-100"}>
            <BuyerPaymentCard panel="user" onStatusChange={setTradeStatus} />
          </div>
          {showChatPanel && (
            <div className="col-lg-5 col-12">
              <P2PChatPanel readOnlyWhilePending />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
