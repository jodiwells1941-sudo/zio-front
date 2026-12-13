import apiClient from "@/utils/apiClient";
import { formatUsdLabel } from "@/utils/formatUsdLabel";

// ─── Types ────────────────────────────────────────────────────────────────────

export type P2pAdsData = {
  id: number;
  user_id: number;
  type: "buy" | "sell";

  asset: string;          // e.g. USDT
  with_fiat: string;      // e.g. BDT

  price_type: "fixed" | "floating";
  fixed_price: number;
  market_price?: number;
  merchant_price?: number;
  market_price_label?: string;
  advertised_fiat_amount?: number;
  market_buy_rate?: number;
  market_sell_rate?: number;
  completed_orders?: number;
  completion_rate?: number | null;
  review_count?: number;
  positive_review_rate?: number | null;
  ad_create_type: "local" | "merchant";

  total_amount: number;
  orders_exists?: boolean;

  order_limit_min: number;
  order_limit_max: number;
  effective_order_limit_max?: number;

  payment_method_id: number;
  payment_time_limit: number;
  payment_methods?: Pick<P2pAdsData["payment_method"], "id" | "sell_method_id" | "sell_method" | "is_active">[];

  terms: string[];
  remarks: string | null;
  auto_reply: string | null;

  display_region: string;
  status: boolean;
  is_online?: boolean;

  created_at: string;
  updated_at: string;
  deleted_at: string | null;

  user: {
    id: number;
    name: string;
    avatar: string;
  };
  merchant_verified?: boolean;
  merchant_avatar_url?: string;
  merchant_tier?: { name: string; level_label?: string | null; color: string; icon: string } | null;
  merchant: {
    id: number;
    full_name: string;
    email: string;
    avatar: string;
  };

  payment_method: {
    id: number;
    user_id: number;
    sell_method_id: number;
    currency_id: number;

    field_values: Record<string, string>; // dynamic fields

    remarks: string | null;
    qr_code: string | null;

    is_active: boolean;

    created_at: string;
    updated_at: string;

    sell_method: {
      id: number;
      name: string; // e.g. "Nagad", "Bank Transfer"
      icon_image?: string | null;
      icon_url?: string | null;
    };
  };
};

export function getEffectiveOrderMaximum(ad: P2pAdsData): number {
  return ad.effective_order_limit_max == null
    ? Math.min(Number(ad.order_limit_max), Number(ad.total_amount))
    : Math.min(Number(ad.order_limit_max), Number(ad.effective_order_limit_max));
}

export function formatMerchantAdLimits(ad: P2pAdsData, minimumFractionDigits = 2): string {
  const format = (amount: number) => (amount * Number(ad.market_price ?? ad.fixed_price)).toLocaleString(undefined, {
    minimumFractionDigits,
    maximumFractionDigits: 2,
  });

  return `${format(ad.order_limit_min)} – ${format(getEffectiveOrderMaximum(ad))} ${ad.with_fiat}`;
}

export interface P2pAdPayload {
  type: 'buy' | 'sell';
  asset: string;
  with_fiat: string;
  price_type: 'fixed' | 'floating';
  fixed_price: number;
  total_amount: string;
  order_limit_min: number;
  order_limit_max: number;
  payment_method_id: number;
  payment_time_limit: string;
  payment_method_ids?: number[];
  terms?: string[];
  remarks?: string;
  auto_reply?: string;
  display_region: string;
  status: boolean;
  ad_create_type: "local" | "merchant";
}

export interface LocalAdsParams {
  type?: 'buy' | 'sell';        // the visitor's list side (buy lists sell ads)
  status?: boolean;
  page?: number;
  per_page?: number;
  with_fiat?: string;           // currency code, e.g. BDT
  payment_method?: string;      // sell-method name, e.g. bKash
  amount_min?: number | string; // USDT — overlaps the ad's order limit range
  amount_max?: number | string;
  rate_min?: number | string;   // price per USDT in with_fiat
  rate_max?: number | string;
}

export type MerchantAdSort = 'latest' | 'price_asc' | 'price_desc' | 'available' | 'fastest';

export type LocalTradeLimits = {
  buy: { min: number; max: number };
  sell: { min: number; max: number };
};

export const getLocalTradeLimits = async (): Promise<LocalTradeLimits> => {
  const response = await apiClient.get('/user/local-trade-limits');
  return response.data.data as LocalTradeLimits;
};

// ─── API calls ────────────────────────────────────────────────────────────────

export const getAllAds = async (params?: {
  type?: 'buy' | 'sell';
  asset?: string;
  with_fiat?: string;
  page?: number;
  per_page?: 10 | 20 | 50;
  payment_method?: string;
  amount_range?: string;
  amount?: number;
  region?: string;
  sort?: MerchantAdSort;
}) => {
  const response = await apiClient.get('/user/p2p/all-ads', { params });
  return response?.data;
};
/** List authenticated user's ads */
export const getMyAds = async (params?: { type?: 'buy' | 'sell'; status?: boolean; page?: number }) => {
  const response = await apiClient.get('/user/p2p/ads', { params });
  return response?.data;
};

/** Fetch a single ad */
export const getAd = async (id: number) => {
  const response = await apiClient.get(`/user/p2p/ads/${id}`);
  return response?.data;
};

/** Create a new P2P ad */
export const createAd = async (data: P2pAdPayload) => {
  const response = await apiClient.post('/user/p2p/ads', data);
  return response?.data;
};

/** Update an existing P2P ad */
export const updateAd = async (id: number, data: Partial<P2pAdPayload>) => {
  const response = await apiClient.put(`/user/p2p/ads/${id}`, data);
  return response?.data;
};

/** Update merchant ads with merchant-only escrow accounting. */
export const updateMerchantAd = async (id: number, data: Partial<P2pAdPayload>) => {
  const response = await apiClient.put(`/user/p2p/merchant/ads/${id}`, data);
  return response?.data;
};

export function getMerchantAdAmountUnit(ad: P2pAdsData) {
  return ad.type === "buy"
    ? { currency: ad.with_fiat, rate: Number(ad.fixed_price) }
    : { currency: formatUsdLabel(ad.asset || "USD"), rate: 1 };
}

export const updateMerchantAdAmount = async (id: number, data: {
  total_amount: string;
  expected_total_amount: number;
  expected_type?: P2pAdsData["type"];
  expected_fixed_price?: number;
  expected_with_fiat?: string;
}) => {
  const response = await apiClient.put(`/user/p2p/merchant/ads/${id}/amount`, data);
  return response?.data;
};

/** Toggle the status of an ad */
export const toggleAdStatus = async (id: number, status?: boolean) => {
  const response = await apiClient.patch(`/user/p2p/ads/${id}/toggle-status`, status === undefined ? undefined : { status });
  return response?.data;
};

/** Soft-delete an ad */
export const deleteAd = async (id: number) => {
  const response = await apiClient.delete(`/user/p2p/ads/${id}`);
  return response?.data;
};


// get local ads 
export const getMyLocalAds = async (params?: { type?: 'buy' | 'sell'; status?: boolean; page?: number; per_page?: number; without_orders?: boolean }) => {
  const response = await apiClient.get('/user/p2p/local/my-ads', { params });
  return response?.data;
};

export const getLocalAds = async (params?: LocalAdsParams) => {
  const response = await apiClient.get('/user/p2p/local/ads', { params });
  return response?.data;
};

export const touchLocalMarketplacePresence = async () => {
  const response = await apiClient.post('/user/p2p/local/presence');
  return response?.data;
};

// get local currency ret api 
export const getLocalCurrencyRates = async (params?: { currency_code?: string; order_type?: 'buy' | 'sell' }) => {
  const response = await apiClient.get('/user/local-currency-rate', { params });
  return response?.data;
}
