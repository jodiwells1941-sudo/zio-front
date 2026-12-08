"use client";

import P2POrderCompletion from "./P2POrderCompletion";

export default function OrderCompleted({ trade, from }: { trade: any; from?: string }) {
  const feedbackRedirectTo = from === "merchant"
    ? "/dashboard/merchant/orders/"
    : from === "local"
      ? "/dashboard/local-buy-sell/my-orders/"
      : "/dashboard/wallet/?tab=tab3";
  return <P2POrderCompletion trade={trade} feedbackRedirectTo={feedbackRedirectTo} />;
}
