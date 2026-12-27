import { Address, CartItem, Category, Currency, Order, Product, ProductReview } from '../types';

const TOKEN_STORAGE_KEY = 'mysouk_jwt';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
  cart: CartItem[];
  wishlist: string[];
  addresses: Address[];
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    const message = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
    throw new ApiError(message || data?.error || `Request failed (${res.status})`, res.status);
  }

  return data as T;
}

export const api = {
  health: () => request<{ status: string; products: number; users: number }>('/api/health'),

  // Catalog
  getProducts: (params?: Record<string, string>) => {
    const qs = params ? `?${new URLSearchParams(params).toString()}` : '';
    return request<{ products: Product[]; total: number }>(`/api/products${qs}`);
  },
  getProduct: (id: string) =>
    request<{ product: Product; reviews: ProductReview[] }>(`/api/products/${encodeURIComponent(id)}`),
  getCategories: () => request<{ categories: Category[] }>('/api/categories'),

  // Reviews
  getReviews: (productId: string) =>
    request<{ reviews: ProductReview[] }>(`/api/products/${encodeURIComponent(productId)}/reviews`),
  addReview: (
    productId: string,
    payload: { author?: string; rating: number; title: string; comment: string; language?: string }
  ) =>
    request<{ review: ProductReview }>(`/api/products/${encodeURIComponent(productId)}/reviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  markReviewHelpful: (reviewId: string) =>
    request<{ review: ProductReview }>(`/api/reviews/${encodeURIComponent(reviewId)}/helpful`, {
      method: 'POST',
    }),

  // Auth
  register: (payload: { name: string; email: string; password: string }) =>
    request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () =>
    request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  me: () =>
    request<{
      user: AuthUser;
      cart: CartItem[];
      wishlist: string[];
      addresses: Address[];
    }>('/api/auth/me'),

  // Synced User Data
  syncCart: (cart: CartItem[]) =>
    request<{ cart: CartItem[] }>('/api/cart', {
      method: 'PUT',
      body: JSON.stringify({ cart }),
    }),
  toggleWishlist: (productId: string) =>
    request<{ wishlist: string[] }>('/api/wishlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ productId }),
    }),

  // Addresses
  addAddress: (address: Omit<Address, 'id'>) =>
    request<{ addresses: Address[] }>('/api/addresses', {
      method: 'POST',
      body: JSON.stringify(address),
    }),
  deleteAddress: (id: string) =>
    request<{ addresses: Address[] }>(`/api/addresses/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  setDefaultAddress: (id: string) =>
    request<{ addresses: Address[] }>(`/api/addresses/${encodeURIComponent(id)}/default`, {
      method: 'PATCH',
    }),

  // Promo & Orders
  validatePromo: (code: string) =>
    request<{ valid: boolean; code: string; type: 'percent' | 'shipping'; value: number }>(
      '/api/promo/validate',
      {
        method: 'POST',
        body: JSON.stringify({ code }),
      }
    ),
  getOrders: () => request<{ orders: Order[] }>('/api/orders'),
  createOrder: (payload: {
    items: CartItem[];
    address: Address;
    deliveryMethod: 'standard' | 'express' | 'sameday';
    paymentMethod: 'card' | 'cod' | 'mysoukpay';
    promoCode?: string | null;
    currency: Currency;
  }) =>
    request<{ order: Order }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
