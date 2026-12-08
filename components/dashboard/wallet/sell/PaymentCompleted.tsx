"use client";

import P2POrderCompletion from "../../p2p/P2POrderCompletion";

type Props = { trade: any; from?: string };

export default function PaymentCompleted({ trade, from }: Props) {
  const feedbackRedirectTo = from === "merchant"
    ? "/dashboard/merchant/orders/"
    : from === "local"
      ? "/dashboard/local-buy-sell/my-orders/"
      : "/dashboard/wallet/?tab=tab3";
  return <P2POrderCompletion trade={trade} feedbackRedirectTo={feedbackRedirectTo} />;
}
