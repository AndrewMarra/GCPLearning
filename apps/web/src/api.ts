/**
 * api.ts — a tiny typed client for the orders-api.
 *
 * The base URL defaults to the deployed Cloud Function, but can be overridden
 * with a VITE_API_BASE_URL env var (e.g. to point at a local backend).
 */
const BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  'https://us-central1-gcp-learning-501715.cloudfunctions.net/orders-api';

export interface Product {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  category: string;
  createdAt: string;
}
export interface OrderLineItem {
  productId: string;
  name: string;
  priceCents: number;
  quantity: number;
}
export interface Order {
  id: string;
  customerId: string;
  items: OrderLineItem[];
  totalCents: number;
  status: string;
  createdAt: string;
}
export interface Summary {
  orders: number;
  revenue_cents: number;
}
export interface StatusBreakdown {
  status: string;
  orders: number;
  revenue_cents: number;
}
export interface DayBreakdown {
  day: string;
  orders: number;
  revenue_cents: number;
}
export interface CreateProductInput {
  name: string;
  description: string;
  priceCents: number;
  category: string;
}
export interface CreateOrderInput {
  customerId: string;
  items: { productId: string; quantity: number }[];
}

async function req<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  listProducts: () => req<Product[]>('/products'),
  createProduct: (input: CreateProductInput) =>
    req<Product>('/products', { method: 'POST', body: JSON.stringify(input) }),
  listOrders: () => req<Order[]>('/orders'),
  createOrder: (input: CreateOrderInput) =>
    req<Order>('/orders', { method: 'POST', body: JSON.stringify(input) }),
  summary: () => req<Summary>('/analytics/summary'),
  byStatus: () => req<StatusBreakdown[]>('/analytics/by-status'),
  byDay: () => req<DayBreakdown[]>('/analytics/by-day'),
};
