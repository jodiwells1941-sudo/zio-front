
import apiClient from "@/utils/apiClient";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface GenerateTradePayload {
  type: 'buy' | 'sell';
  user_sell_method_id: number;
  amount: number;
  payment_method_id?: number;
  market_price?: number;
}

export interface TradeData {
  id: number;
  order_id: string;
  client_id: number;
  customer_id: number;
  method_id: number;
  user_price: number;
  user_price_label?: string;
  payable_amount: number;
  receivable_amount: number;
  status: number; // 1=pending,2=approved,3=rejected,4=rejected_for_balance,5=dispatched,6=dispatch_approved,7=dispatch_rejected,8=dispatch_timeout,9=completed
  status_list?: number[];
  chat_closed?: boolean;
  created_by: number;
  notes: string | null;
  type: 'buy' | 'sell';           // appended
  is_client_seller: boolean;      // appended
  created_at: string;
  ad_id?: number | string | null;
  p2p_ad_id?: number | string | null;
  user_sell_method_id?: number | string | null;
  local_ad_id?: number | string | null;
  p2p_ad?: { id?: number | string | null; ad_id?: number | string | null; ad_create_type?: "merchant" | "local" } | null;
  messages?: TradeMessageRow[];
  client?: {
    id: number;
    name: string;
    avatar?: string;
  };
  customer?: {
    id: number;
    name: string;
    avatar?: string;
  };
  method?: {
    id: number;
    method_name: string;
    walletNumber?: string;
    bankName?: string;
    price: number;
    min_amount: number;
    max_amount: number;
    duration: number;
    sell_method?: {
      id: number;
      name: string;
    };
  };
}

export interface TradeListRow {
  id: number;
  type: string;
  /** Matches `p2p_orders.side`; use for wallet route (p2p vs sell), not `type`. */
  order_side?: 'buy' | 'sell';
  /** Source local ad identifier used to group orders created from the same ad. */
  ad_id?: number | string | null;
  p2p_ad_id?: number | string | null;
  user_sell_method_id?: number | string | null;
  p2p_ad?: { id?: number | string | null; ad_id?: number | string | null } | null;
  /** Allowed next legacy statuses for the authenticated user (same as trade detail). */
  status_list?: number[];
  asset: string;
  date: string;
  orderNumber: string;
  price: string;
  price_label?: string | null;
  cryptoAmount: string;
  cryptoValue: string;
  isCustomer: boolean;
  counterparty: string;
  status: number;
  status_text: string;
}

// Get all trades for the authenticated user (paginated)
export const getTrades = async (params?: Record<string, string | number>) => {
  const response = await apiClient.get('/user/trade', { params });
  return response?.data;
};

// Get Merchant orders (paginated)
export const getMerchantOrders = async (params?: Record<string, string | number>) => {
  const response = await apiClient.get('/user/trade/merchant-orders', { params });
  return response?.data;
};

// ─── Generate (create) a trade ────────────────────────────────────────────────

export const generateTrade = async (data: GenerateTradePayload) => {
  const response = await apiClient.post('/user/trade', data);
  return response?.data;
};

// ─── Fetch a single trade by id ───────────────────────────────────────────────

export const getTrade = async (id: number, view?: { panel: "merchant" | "wallet"; viewer: "buyer" | "seller" }) => {
  const response = await apiClient.get(`/user/trade/show/${id}`, { params: view });
  return response?.data;
};

// ─── Update trade status ─────────────────────────────────────────────────────

export const updateTradeStatus = async (id: number, status: number, notes?: string) => {
  const response = await apiClient.post(`/user/trade/update/${id}/status`, { status, notes });
  return response?.data;
};

export const requestTradeCancellation = async (id: number) => {
  const response = await apiClient.post(`/user/trade/${id}/cancellation-request`);
  return response?.data;
};

export const acceptTradeCancellation = async (id: number) => {
  const response = await apiClient.post(`/user/trade/${id}/cancellation-request/accept`);
  return response?.data;
};

export const declineTradeCancellation = async (id: number) => {
  const response = await apiClient.post(`/user/trade/${id}/cancellation-request/decline`);
  return response?.data;
};

export const extendTradePaymentTime = async (tradeId: number, minutes: number) => {
  const response = await apiClient.post("/user/trade/time-update", {
    trade_id: tradeId,
    new_time: minutes,
  });
  return response?.data;
};

// ─── Trade chat (REST + Reverb) ───────────────────────────────────────────────

export interface TradeMessageRow {
  id: number;
  trade_id: number;
  sender_id: number;
  message: string | null;
  type: string;
  attachment: string | null;
  send_at: string | null;
  created_at: string | null;
  sender: { id: number; name: string; avatar?: string } | null;
  is_sender?: boolean;
  read_at?: string | null;
}

export const getTradeMessages = async (tradeId: number) => {
  const response = await apiClient.get(`/user/trade/${tradeId}/messages`);
  return response?.data;
};

export const markTradeMessagesRead = async (tradeId: number, throughId: number) => {
  await apiClient.post(`/user/trade/${tradeId}/messages/read`, { through_id: throughId });
};

export const sendTradeMessage = async (
  tradeId: number,
  payload: { message?: string; attachment?: File | null }
) => {
  const form = new FormData();
  if (payload.message?.trim()) form.append("message", payload.message.trim());
  if (payload.attachment) form.append("attachment", payload.attachment);
  const response = await apiClient.post(`/user/trade/${tradeId}/messages`, form);
  return response?.data;
};

export const generateTradeReview = async (data: unknown) => {
  const response = await apiClient.post('/user/trade/review', data);
  return response?.data;
};

// Get all trades for the authenticated user (paginated)
export const getLocalTrades = async (params?: Record<string, string | number>) => {
  const response = await apiClient.get('/user/local-trade', { params });
  return response?.data;
};

export const getLocalTradeChatList = async (params?: Record<string, string | number>) => {
  const response = await apiClient.get('/user/local-trade/chat-list', { params });
  return response?.data;
};

export const getLocalMyTrades = async (params?: Record<string, string | number>) => {
  const response = await apiClient.get('/user/local-trade/my', { params });
  return response?.data;
};

export const getLocalRecentOrders = async (params?: Record<string, string | number>) => {
  const response = await apiClient.get('/user/local-trade/recent-orders', { params });
  return response?.data;
};

export const getLocalOrderHistory = async (params?: Record<string, string | number>) => {
  const response = await apiClient.get('/user/local-trade/history/orders', { params });
  return response.data;
};

export const getMerchantOrderHistory = async (params?: Record<string, string | number>) => {
  const response = await apiClient.get('/user/trade/merchant-history', { params });
  return response.data;
};

export const getLocalPaymentHistory = async (params?: Record<string, string | number>) => {
  const response = await apiClient.get('/user/local-trade/history/payments', { params });
  return response.data;
};
