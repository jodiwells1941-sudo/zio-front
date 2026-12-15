"use client";

import { getAllActiveRoundsWithTickets, getTopRoundTicket } from "@/app/api/lottery";
import { getTradeEcho } from "@/utils/tradeEcho";
import { useCallback, useEffect, useState } from "react";
import { LotteryCard, type Round } from "./LotterySectionTwo";

export default function SidebarLotteryCard() {
  const [round, setRound] = useState<Round | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const [response, topResponse] = await Promise.all([
        getAllActiveRoundsWithTickets(),
        getTopRoundTicket().catch(() => null),
      ]);
      const rounds = Array.isArray(response?.data) ? response.data as Round[] : [];
      const topRoundId = topResponse?.data?.round?.id;
      setRound(rounds.find((item) => item.id === topRoundId) ?? rounds[0] ?? null);
    } catch {
      setRound(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    if (!round?.id) return;
    const echo = getTradeEcho();
    if (!echo) return;
    const channelName = `lottery-round-result.${round.id}`;
    const channel = echo.channel(channelName);
    channel.listen(".lottery-round-result.update", refresh);
    return () => {
      channel.stopListening(".lottery-round-result.update");
      echo.leave(channelName);
    };
  }, [round?.id, refresh]);

  if (loading) return <div className="text-center text-secondary py-4">Loading lottery…</div>;
  if (!round) return <div className="text-center text-secondary py-4">No active lottery round.</div>;

  return <LotteryCard round={round} compact serial="#1" onPurchaseSuccess={refresh} />;
}
