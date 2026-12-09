"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useExpiryTimer } from "@/hooks/useExpiryTimer";
import { TradeData } from "./P2PTransferCard";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

interface Props {
  trade: TradeData;
  canRelease: boolean;
  canDispute: boolean;
  canClaim: boolean;
  submitting: number | null;
  onStatusUpdate: (newStatus: number, notes?: string) => Promise<void>;
}

export default function P2PPendingAmmountCard({
  trade, canRelease, canDispute, canClaim, submitting, onStatusUpdate,
}: Props) {
  const router = useRouter();
  const releaseTimer = useExpiryTimer(
    trade.payment_expires_at ?? null,
    trade.status === 5 && (canDispute || canRelease || canClaim)
  );
  const appealBlocked =
    canDispute && !!trade.payment_expires_at && !releaseTimer.expired;

  return (
    <>
      <div className="p2pStepWrap">
        <div className="p2pStepRow mt-3">
          <div className="p2pStepContent">
            <div className="p2pStep2">
              <div className="p2pStep2Body">
                <div className="p2pStepTitle">Confirm payment is received.</div>
                <div className="p2pMuted p2pSmall">
                  Once the transfer is received in your account, confirm to complete the order.
                </div>
                <div className="p2pActions">
                  {canRelease && (
                    <button
                      className="p2pPrimaryBtn"
                      type="button"
                      onClick={() => onStatusUpdate(6)}
                      disabled={submitting !== null}
                    >
                      {submitting === 6 ? "Processing..." : "Release Order"}
                    </button>
                  )}
                  {canDispute && !canClaim && (
                    <button
                      className="p2pGhostBtn"
                      type="button"
                      onClick={() => onStatusUpdate(7)}
                      disabled={submitting !== null || appealBlocked}
                    >
                      {submitting === 7
                        ? "Submitting..."
                        : appealBlocked
                          ? `Appeal after ${pad(releaseTimer.mm)}:${pad(releaseTimer.ss)}`
                          : "Appeal"}
                    </button>
                  )}
                  {canClaim && (
                    <button
                      className="p2pGhostBtn"
                      type="button"
                      onClick={() => {
                        const orderId = trade.order_id || String(trade.id);
                        router.push(`/dashboard/merchant/appeal-center/create?order_id=${encodeURIComponent(orderId)}&trade_id=${trade.id}`);
                      }}
                      disabled={submitting !== null}
                    >
                      {submitting === 10
                        ? "Submitting..."
                        : "Appeal"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
