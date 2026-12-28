import React from 'react';
import { render, renderHook, screen, waitFor } from '@testing-library/react';
import { expect } from 'vitest';
import { I18nProvider } from '../i18n/I18nContext';
import { ThemeProvider } from '../theme/ThemeContext';
import { StoreProvider, useStore } from '../store/StoreContext';
import { ApiError, api } from '../api/client';
import type { AuthResponse } from '../api/client';
import type { Address, CartItem, Order, Product } from '../types';

/** Exposes a few store values as data attributes so tests can observe store state. */
export const StoreProbe: React.FC = () => {
  const s = useStore();
  return (
    <div
      data-testid="probe"
      data-api-status={s.apiStatus}
      data-auth-loading={String(s.authLoading)}
      data-signed-in={String(s.user.isSignedIn)}
      data-view={s.activeView.page}
      data-auth-open={String(s.isAuthModalOpen)}
      data-orders={s.orders.length}
      data-cart-count={s.cartCount}
    >
      {s.toasts.map((toast) => (
        <span key={toast.id} data-testid="toast">
          {toast.message}
        </span>
      ))}
    </div>
  );
};

export function renderWithProviders(ui: React.ReactNode) {
  return render(
    <I18nProvider>
      <ThemeProvider>
        <StoreProvider>
          <StoreProbe />
          {ui}
        </StoreProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}

export async function waitForStoreReady() {
  await waitFor(() => expect(screen.getByTestId('probe')).toHaveAttribute('data-auth-loading', 'false'));
}

export const probeAttr = (name: string) => screen.getByTestId('probe').getAttribute(name);

// ---- Hook-level helpers for tests that call useStore() directly ----

export const storeWrapper = ({ children }: { children: React.ReactNode }) => (
  <I18nProvider>
    <StoreProvider>{children}</StoreProvider>
  </I18nProvider>
);

export function renderStoreHookNow() {
  return renderHook(() => useStore(), { wrapper: storeWrapper });
}

export async function renderStoreHook() {
  const view = renderStoreHookNow();
  await waitFor(() => expect(view.result.current.authLoading).toBe(false));
  return view;
}

export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

// ---- Fixtures and API scenarios (only valid in files that vi.mock('../api/client')) ----

const localized = (s: string) => ({ en: s, ar: s, fr: s, de: s });

export const testProduct: Product = {
  id: 'p-test',
  sku: 'SKU-TEST',
  brand: 'Test',
  category: 'electronics',
  title: localized('Test product'),
  description: localized('Test description'),
  highlights: { en: [], ar: [], fr: [], de: [] },
  price: 100,
  rating: 4,
  reviewCount: 1,
  stock: 3,
  images: [],
  isFastDelivery: true,
  deliveryDays: 2,
  seller: 'Test seller',
  specs: [],
  createdAt: '2024-01-01T00:00:00.000Z',
};

export const testUser = { id: 'u1', name: 'Test User', email: 'test@example.test', role: 'CUSTOMER', createdAt: '2024-01-01' };

export const testAddress: Address = {
  id: 'a1',
  fullName: 'Test User',
  phone: '000',
  street: '1 Test St',
  city: 'Testville',
  country: 'Testland',
  postalCode: '00000',
};

export function makeCartItem(key: string, quantity: number, unitPrice = 10): CartItem {
  return { key, productId: key.split('__')[0], quantity, selectedVariants: {}, unitPrice };
}

export function makeOrder(id: string): Order {
  return { id, status: 'processing', items: [], total: 1 } as unknown as Order;
}

export const mockedApi = api as unknown as Record<keyof typeof api, ReturnType<typeof import('vitest').vi.fn>>;

export function authResponse(over: Partial<AuthResponse> = {}): AuthResponse {
  return { token: 'jwt-for-test', user: testUser, cart: [], wishlist: [], addresses: [], ...over };
}

export function resetApiMocks() {
  Object.values(mockedApi).forEach((fn) => fn.mockReset());
  mockedApi.syncCart.mockResolvedValue({ cart: [] });
  mockedApi.getOrders.mockResolvedValue({ orders: [] });
  mockedApi.logout.mockResolvedValue({ ok: true });
  goOffline();
}

export function goOffline() {
  mockedApi.getProducts.mockRejectedValue(new Error('offline'));
  mockedApi.me.mockRejectedValue(new ApiError('Unauthorized', 401));
}

export function goOnlineSignedOut() {
  mockedApi.getProducts.mockResolvedValue({ products: [testProduct], total: 1 });
  mockedApi.me.mockRejectedValue(new ApiError('Unauthorized', 401));
}

export function goOnlineSignedIn(session: Record<string, unknown> = {}) {
  mockedApi.getProducts.mockResolvedValue({ products: [testProduct], total: 1 });
  mockedApi.me.mockResolvedValue({ user: testUser, cart: [], wishlist: [], addresses: [], ...session });
}
