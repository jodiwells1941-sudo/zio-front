"use client";

import { useCallback, useState } from "react";
import P2PChatPanel from "@/components/dashboard/p2p/P2PChatPanel";
import LocalOrderView from "../LocalOrderView";
import SellDetailsCard from "./SellDetailsCard";

export default function SellPage() {
  return <LocalOrderView side="sell"><SellOrderDetails /></LocalOrderView>;
}

function SellOrderDetails() {
  const [tradeStatus, setTradeStatus] = useState(0);
  const showChatPanel = tradeStatus > 0 && ![1, 8, 3].includes(tradeStatus);
  const handleCardStatusChange = useCallback((nextTrade: { status: number }) => {
    setTradeStatus(nextTrade.status);
  }, []);

  return (
    <div className="p2pPage mt-5">

      <div className="px-2 px-md-4 p2pContainer">
        <div className="row g-4">
          <div className={showChatPanel ? "col-lg-7 col-12" : "col-12 w-100"}>
            <SellDetailsCard onStatusChange={handleCardStatusChange} />
          </div>
          {showChatPanel && (
            <div className="col-lg-5 col-12 d-none d-md-block">
              <P2PChatPanel isLocalTrade />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
