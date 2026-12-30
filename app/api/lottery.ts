import apiClient from "@/utils/apiClient";

const publicReadTtlMs = 20_000;
const publicReadCache = new Map<string, { expiresAt: number; request: Promise<unknown> }>();

function cacheIdentity() {
  if (typeof window === "undefined") return "server";
  return localStorage.getItem("access_token") || "guest";
}

function cachedLotteryRead<T = any>(path: string, refresh = false): Promise<T> {
  const key = `${cacheIdentity()}::${path}`;
  const cached = publicReadCache.get(key);
  if (!refresh && cached && cached.expiresAt > Date.now()) return cached.request as Promise<T>;

  const entry = { expiresAt: Number.POSITIVE_INFINITY, request: Promise.resolve() as Promise<unknown> };
  entry.request = apiClient.get<T>(path).then(({ data }) => {
    if (publicReadCache.get(key) === entry) entry.expiresAt = Date.now() + publicReadTtlMs;
    return data;
  }).catch((error: unknown) => {
    if (publicReadCache.get(key) === entry) publicReadCache.delete(key);
    throw error;
  });
  publicReadCache.set(key, entry);
  return entry.request as Promise<T>;
}

function clearLotteryReadCache() {
  publicReadCache.clear();
}

export const getAllActiveRounds = async () => {
  return cachedLotteryRead('/user/rounds');
};

export const getAllActiveRoundsWithTickets = async (refresh = false) => {
  return cachedLotteryRead('/user/rounds-tickets', refresh);
};

export const getTopRoundTicket = async () => {
  return cachedLotteryRead('/user/top-round');
};

export const getLotteryLatestRounds = async () => {
  return cachedLotteryRead('/user/lotteries-latest-rounds');
};

export const getLotteryLatestResults = async (page = 1) => {
  return cachedLotteryRead(`/user/lottery-latest-results?page=${page}`);
};

export const getLotteryLatestOneRound = async () => {
  return cachedLotteryRead('/user/lotteries-latest-one-round');
};

export const getLotteryWinners = async () => {
  return cachedLotteryRead('/user/lottery-winners');
};

export const getRoundById = async (slug: string) => {
  return cachedLotteryRead(`/user/rounds/${encodeURIComponent(slug)}`);
};

export const ticketPurchase = async (roundId: number, quantity: number) => {
  const response = await apiClient.post(`/user/rounds/${roundId}/purchase`, {
    'tickets': quantity
  });
  clearLotteryReadCache();
  return response.data;
}

export const getTicketHistory = async (page = 1) => {
  return cachedLotteryRead(`/user/lottery-ticket-history?page=${page}`);
}

// export const getLotterywithLastRound = async () => {
//   const response = await apiClient.get(`/user/lotteries-with-last-round`);
//   return response.data;
// };

export const getLotteryWinnersById = async (lotteryId: string) => {
  return cachedLotteryRead(`/user/lotteries/${encodeURIComponent(lotteryId)}/winners`);
};

export const getPopularLottery = async () => {
  return cachedLotteryRead('/user/popular-lottery-round');
};

const url = '/user/investments';

export const investmentsApi = async (page = 1) => {
    return (await apiClient.get('all-investments', { params: { page, per_page: 100 } })).data;
};

export const investmentHistoryApi = async (page = 1) => {
    return (await apiClient.get(`${url}/history?page=${page}`)).data;
};
export const investmentPurchase = async (investmentId: string) => {
    return (await apiClient.post(url, { investment_id: investmentId })).data;
};

export const getTopOneInvestment = async () => {
    return (await apiClient.get(`/user/top-investment`)).data;
}

export const cancelInvestmentItem = async (investmentId: string) => {
    return (await apiClient.post(`/user/investments/${investmentId}/cancel`)).data;
}
