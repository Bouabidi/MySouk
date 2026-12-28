import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthResponse } from '../api/client';
import type { Address, CartItem, Order, Product } from '../types';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  const api = Object.fromEntries(Object.keys(actual.api).map((k) => [k, vi.fn()]));
  return { ...actual, api };
});

import { ApiError, api, getStoredToken, setStoredToken } from '../api/client';
import { I18nProvider } from '../i18n/I18nContext';
import { DEFAULT_FILTERS, FREE_SHIPPING_THRESHOLD, StoreProvider, useStore } from '../store/StoreContext';

const mocked = api as unknown as Record<keyof typeof api, ReturnType<typeof vi.fn>>;

const text = (s: string) => ({ en: s, ar: s, fr: s, de: s });

const product: Product = {
  id: 'p-test',
  sku: 'SKU-TEST',
  brand: 'Test',
  category: 'electronics',
  title: text('Test product'),
  description: text('Test description'),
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

const user = { id: 'u1', name: 'Test User', email: 'test@example.test', role: 'CUSTOMER', createdAt: '2024-01-01' };
const lateUser = { id: 'u2', name: 'Late User', email: 'late@example.test', role: 'CUSTOMER', createdAt: '2024-01-01' };
const address: Address = {
  id: 'a1',
  fullName: 'Test User',
  phone: '000',
  street: '1 Test St',
  city: 'Testville',
  country: 'Testland',
  postalCode: '00000',
};

function cartItem(key: string, quantity: number): CartItem {
  return { key, productId: key.split('__')[0], quantity, selectedVariants: {}, unitPrice: 10 };
}

function staleOrder(id: string): Order {
  return { id, status: 'processing', items: [], total: 1 } as unknown as Order;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <I18nProvider>
    <StoreProvider>{children}</StoreProvider>
  </I18nProvider>
);

function renderStoreNow() {
  return renderHook(() => useStore(), { wrapper });
}

async function renderStore() {
  const view = renderStoreNow();
  await waitFor(() => expect(view.result.current.authLoading).toBe(false));
  return view;
}

function authResponse(over: Partial<AuthResponse> = {}): AuthResponse {
  return { token: 'jwt-for-test', user, cart: [], wishlist: [], addresses: [], ...over };
}

function goOffline() {
  mocked.getProducts.mockRejectedValue(new Error('offline'));
  mocked.me.mockRejectedValue(new ApiError('Unauthorized', 401));
}

function goOnlineSignedIn(session: Record<string, unknown> = {}) {
  mocked.getProducts.mockResolvedValue({ products: [product], total: 1 });
  mocked.me.mockResolvedValue({ user, cart: [], wishlist: [], addresses: [], ...session });
}

function goOnlineSignedOut() {
  mocked.getProducts.mockResolvedValue({ products: [product], total: 1 });
  mocked.me.mockRejectedValue(new ApiError('Unauthorized', 401));
}

beforeEach(() => {
  Object.values(mocked).forEach((fn) => fn.mockReset());
  mocked.syncCart.mockResolvedValue({ cart: [] });
  mocked.getOrders.mockResolvedValue({ orders: [] });
  mocked.logout.mockResolvedValue({ ok: true });
  goOffline();
});

afterEach(() => {
  vi.useRealTimers();
});

const EXPECTED_CONTEXT_KEYS = [
  'products', 'apiStatus', 'activeView', 'navigate', 'goHome', 'openCategory', 'openSearch', 'openDeals',
  'openProduct', 'filters', 'setFilters', 'resetFilters', 'cart', 'savedForLater', 'cartCount', 'cartSubtotal',
  'cartDiscount', 'appliedPromo', 'applyPromoCode', 'removePromoCode', 'addToCart', 'updateCartQty',
  'removeFromCart', 'clearCart', 'saveForLater', 'moveToCart', 'removeSaved', 'wishlist', 'toggleWishlist',
  'isWishlisted', 'recentlyViewed', 'orders', 'placeOrder', 'addresses', 'selectedLocation',
  'setSelectedLocation', 'addAddress', 'deleteAddress', 'setDefaultAddress', 'user', 'authLoading',
  'loginWithApi', 'registerWithApi', 'signOut', 'reviews', 'fetchProductReviews', 'addReview',
  'markReviewHelpful', 'getProductReviews', 'isCartDrawerOpen', 'setCartDrawerOpen', 'isCategoryDrawerOpen',
  'setCategoryDrawerOpen', 'isLocationModalOpen', 'setLocationModalOpen', 'isAuthModalOpen',
  'setAuthModalOpen', 'quickViewProduct', 'setQuickViewProduct', 'toasts', 'addToast', 'dismissToast',
  'cartBadgePop',
];
const DATA_KEYS = new Set([
  'products', 'apiStatus', 'activeView', 'filters', 'cart', 'savedForLater', 'cartCount', 'cartSubtotal',
  'cartDiscount', 'appliedPromo', 'wishlist', 'recentlyViewed', 'orders', 'addresses', 'selectedLocation',
  'user', 'authLoading', 'reviews', 'isCartDrawerOpen', 'isCategoryDrawerOpen', 'isLocationModalOpen',
  'isAuthModalOpen', 'quickViewProduct', 'toasts', 'cartBadgePop',
]);

describe('G29 public useStore() contract', () => {
  it('exposes exactly the current set of members', async () => {
    const { result } = await renderStore();
    expect(Object.keys(result.current).sort()).toEqual([...EXPECTED_CONTEXT_KEYS].sort());
  });

  it('keeps functions as functions and data members as non-functions', async () => {
    const { result } = await renderStore();
    const value = result.current as unknown as Record<string, unknown>;
    for (const key of EXPECTED_CONTEXT_KEYS) {
      expect(typeof value[key] === 'function', key).toBe(!DATA_KEYS.has(key));
    }
  });

  it('keeps the exported constants and initial values', async () => {
    expect(FREE_SHIPPING_THRESHOLD).toBe(50);
    expect(DEFAULT_FILTERS).toMatchObject({ query: '', category: 'all', sort: 'featured', brands: [] });
    const { result } = await renderStore();
    expect(result.current.filters).toEqual(DEFAULT_FILTERS);
  });
});

describe('G1 token restoration through /me', () => {
  it('signs in with a stored token, loads the server orders and keeps the token', async () => {
    setStoredToken('restored-token');
    goOnlineSignedIn({ wishlist: ['p-test'], addresses: [address] });
    mocked.getOrders.mockResolvedValue({ orders: [staleOrder('SRV-1')] });

    const { result } = await renderStore();

    expect(mocked.me).toHaveBeenCalledTimes(1);
    expect(mocked.getOrders).toHaveBeenCalledTimes(1);
    expect(result.current.user).toMatchObject({ email: user.email, isSignedIn: true });
    expect(result.current.orders.map((o) => o.id)).toEqual(['SRV-1']);
    expect(getStoredToken()).toBe('restored-token');
  });
});

describe('G2 /me succeeds but the order request fails (characterization)', () => {
  it('stays signed in and keeps whatever orders were persisted in localStorage', async () => {
    localStorage.setItem('mysouk_orders', JSON.stringify([staleOrder('LOCAL-1')]));
    goOnlineSignedIn();
    mocked.getOrders.mockRejectedValue(new Error('orders unavailable'));

    const { result } = await renderStore();

    expect(result.current.user.isSignedIn).toBe(true);
    // Future decision: persisted orders are not tied to an account, so they may be stale or foreign.
    expect(result.current.orders.map((o) => o.id)).toEqual(['LOCAL-1']);
  });
});

describe('G3 stale 401 from /me after a login (characterization)', () => {
  it('clears the freshly stored token while the user stays signed in', async () => {
    const meGate = deferred<unknown>();
    mocked.me.mockReturnValue(meGate.promise);
    mocked.login.mockResolvedValue(authResponse());

    const { result } = renderStoreNow();
    await waitFor(() => expect(mocked.me).toHaveBeenCalled());

    await act(async () => {
      await result.current.loginWithApi('test@example.test', 'pw-for-test');
    });
    expect(getStoredToken()).toBe('jwt-for-test');

    await act(async () => {
      meGate.reject(new ApiError('Unauthorized', 401));
      await meGate.promise.catch(() => {});
    });
    await waitFor(() => expect(result.current.authLoading).toBe(false));

    // Future decision: the new session token is discarded by a response that predates the login.
    expect(getStoredToken()).toBeNull();
    expect(result.current.user.isSignedIn).toBe(true);
  });
});

describe('G4 late /me success after a login (characterization)', () => {
  it('overwrites user, wishlist, addresses and cart set by the login', async () => {
    const meGate = deferred<unknown>();
    mocked.me.mockReturnValue(meGate.promise);
    mocked.login.mockResolvedValue(
      authResponse({ cart: [cartItem('login__', 1)], wishlist: ['from-login'], addresses: [address] })
    );

    const { result } = renderStoreNow();
    await waitFor(() => expect(mocked.me).toHaveBeenCalled());
    await act(async () => {
      await result.current.loginWithApi('test@example.test', 'pw-for-test');
    });
    expect(result.current.user.email).toBe(user.email);

    await act(async () => {
      meGate.resolve({
        user: lateUser,
        cart: [cartItem('late__', 2)],
        wishlist: ['from-me'],
        addresses: [{ ...address, id: 'a-late' }],
      });
      await meGate.promise;
    });
    await waitFor(() => expect(result.current.authLoading).toBe(false));

    // Future decision: whichever response arrives last wins; there is no request ordering.
    expect(result.current.user.email).toBe(lateUser.email);
    expect(result.current.wishlist).toEqual(['from-me']);
    expect(result.current.addresses.map((a) => a.id)).toEqual(['a-late']);
    expect(result.current.cart.map((i) => i.key)).toEqual(['late__']);
  });
});

describe('G5 catalog fails but the session succeeds (characterization)', () => {
  it('is signed in while apiStatus is offline, and orders take the local path', async () => {
    mocked.getProducts.mockRejectedValue(new Error('catalog down'));
    mocked.me.mockResolvedValue({ user, cart: [], wishlist: [], addresses: [] });

    const { result } = await renderStore();
    expect(result.current.apiStatus).toBe('offline');
    expect(result.current.user.isSignedIn).toBe(true);

    act(() => result.current.addToCart(product));
    let order: Order | null = null;
    await act(async () => {
      order = await result.current.placeOrder({
        address,
        deliveryMethod: 'standard',
        paymentMethod: 'cod',
        shippingCost: 0,
        taxCost: 0,
      });
    });

    // Future decision: a signed-in user gets a local-only order that is never sent to the server.
    expect((order as unknown as Order).id).toMatch(/^MS-\d{4}-\d{6}$/);
    expect(mocked.createOrder).not.toHaveBeenCalled();
    await new Promise((r) => setTimeout(r, 450));
    expect(mocked.syncCart).not.toHaveBeenCalled();
  });
});

describe('G7 cart handling when /me returns a cart', () => {
  it('replaces the local cart (no merge) when the server cart is non-empty', async () => {
    localStorage.setItem('mysouk_cart', JSON.stringify([cartItem('a__', 1), cartItem('b__', 5)]));
    goOnlineSignedIn({ cart: [cartItem('c__', 2)] });

    const { result } = await renderStore();

    expect(result.current.cart.map((i) => [i.key, i.quantity])).toEqual([['c__', 2]]);
  });

  it('keeps the local cart when the server cart is empty', async () => {
    localStorage.setItem('mysouk_cart', JSON.stringify([cartItem('a__', 1), cartItem('b__', 5)]));
    goOnlineSignedIn({ cart: [] });

    const { result } = await renderStore();

    expect(result.current.cart.map((i) => [i.key, i.quantity])).toEqual([['a__', 1], ['b__', 5]]);
  });
});

describe('G10 login and register survive follow-up request failures', () => {
  it('login: syncCart failure still signs in, closes the modal and skips the order fetch', async () => {
    mocked.login.mockResolvedValue(authResponse());
    mocked.syncCart.mockRejectedValue(new Error('sync down'));
    const { result } = await renderStore();
    act(() => result.current.setAuthModalOpen(true));

    await act(async () => {
      await result.current.loginWithApi('test@example.test', 'pw-for-test');
    });

    expect(result.current.user.isSignedIn).toBe(true);
    expect(getStoredToken()).toBe('jwt-for-test');
    expect(result.current.isAuthModalOpen).toBe(false);
    expect(result.current.toasts.some((t) => t.type === 'success')).toBe(true);
    expect(mocked.getOrders).not.toHaveBeenCalled();
  });

  it('login: getOrders failure still signs in and leaves the existing orders untouched', async () => {
    localStorage.setItem('mysouk_orders', JSON.stringify([staleOrder('LOCAL-1')]));
    mocked.login.mockResolvedValue(authResponse());
    mocked.getOrders.mockRejectedValue(new Error('orders down'));
    const { result } = await renderStore();

    await act(async () => {
      await result.current.loginWithApi('test@example.test', 'pw-for-test');
    });

    expect(result.current.user.isSignedIn).toBe(true);
    expect(result.current.isAuthModalOpen).toBe(false);
    expect(result.current.orders.map((o) => o.id)).toEqual(['LOCAL-1']);
  });

  it('register: syncCart failure still signs in and closes the modal', async () => {
    mocked.register.mockResolvedValue(authResponse());
    mocked.syncCart.mockRejectedValue(new Error('sync down'));
    const { result } = await renderStore();
    act(() => result.current.setAuthModalOpen(true));

    await act(async () => {
      await result.current.registerWithApi('Test User', 'test@example.test', 'pw-for-test');
    });

    expect(result.current.user.isSignedIn).toBe(true);
    expect(result.current.isAuthModalOpen).toBe(false);
    expect(getStoredToken()).toBe('jwt-for-test');
  });
});

describe('G12 account-specific state after sign-out (characterization)', () => {
  it('clears user and orders but keeps wishlist, addresses and promo, in state and in localStorage', async () => {
    localStorage.setItem('mysouk_promo', JSON.stringify('SOUK10'));
    mocked.login.mockResolvedValue(
      authResponse({ wishlist: ['server-wish'], addresses: [address], cart: [cartItem('a__', 1)] })
    );
    mocked.getOrders.mockResolvedValue({ orders: [staleOrder('SRV-1')] });
    const { result } = await renderStore();
    await act(async () => {
      await result.current.loginWithApi('test@example.test', 'pw-for-test');
    });
    expect(result.current.orders).toHaveLength(1);

    await act(async () => {
      await result.current.signOut();
    });

    expect(result.current.user.isSignedIn).toBe(false);
    expect(result.current.orders).toEqual([]);
    // Future decision: account data remains readable by the next person using this browser.
    expect(result.current.wishlist).toEqual(['server-wish']);
    expect(result.current.addresses).toEqual([address]);
    expect(result.current.appliedPromo).toBe('SOUK10');
    expect(JSON.parse(localStorage.getItem('mysouk_wishlist') ?? 'null')).toEqual(['server-wish']);
    expect(JSON.parse(localStorage.getItem('mysouk_addresses') ?? 'null')).toEqual([address]);
    expect(JSON.parse(localStorage.getItem('mysouk_orders') ?? 'null')).toEqual([]);
  });
});

describe('G15 concurrent placeOrder calls (characterization)', () => {
  it('has no store-level guard: two calls send two API requests and create two orders', async () => {
    goOnlineSignedIn();
    const first = deferred<{ order: Order }>();
    const second = deferred<{ order: Order }>();
    mocked.createOrder.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { result } = await renderStore();
    act(() => result.current.addToCart(product));
    const params = {
      address,
      deliveryMethod: 'standard' as const,
      paymentMethod: 'cod' as const,
      shippingCost: 0,
      taxCost: 0,
    };

    let p1!: Promise<Order | null>;
    let p2!: Promise<Order | null>;
    act(() => {
      p1 = result.current.placeOrder(params);
      p2 = result.current.placeOrder(params);
    });
    expect(mocked.createOrder).toHaveBeenCalledTimes(2);

    await act(async () => {
      first.resolve({ order: staleOrder('ORD-A') });
      second.resolve({ order: staleOrder('ORD-B') });
      await Promise.all([p1, p2]);
    });

    // Future decision: a double click on "place order" can create duplicate orders from one cart.
    expect(result.current.orders.map((o) => o.id).sort()).toEqual(['ORD-A', 'ORD-B']);
    expect(result.current.cart).toEqual([]);
  });
});

describe('G20 debounced cart sync', () => {
  async function signedInAndOnline() {
    goOnlineSignedIn();
    const view = await renderStore();
    await waitFor(() => expect(mocked.syncCart).toHaveBeenCalled());
    mocked.syncCart.mockClear();
    vi.useFakeTimers();
    return view;
  }

  it('sends one sync 350 ms after a burst of cart changes', async () => {
    const { result } = await signedInAndOnline();

    act(() => {
      result.current.addToCart(product);
      result.current.addToCart(product);
      result.current.addToCart(product);
    });
    act(() => {
      vi.advanceTimersByTime(349);
    });
    expect(mocked.syncCart).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });

    expect(mocked.syncCart).toHaveBeenCalledTimes(1);
    expect(mocked.syncCart.mock.calls[0][0]).toEqual([
      expect.objectContaining({ productId: product.id, quantity: 3 }),
    ]);
  });

  it('restarts the timer on every change', async () => {
    const { result } = await signedInAndOnline();

    act(() => result.current.addToCart(product));
    act(() => {
      vi.advanceTimersByTime(200);
    });
    act(() => result.current.addToCart(product));
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(mocked.syncCart).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(150);
    });

    expect(mocked.syncCart).toHaveBeenCalledTimes(1);
    expect(mocked.syncCart.mock.calls[0][0][0]).toMatchObject({ quantity: 2 });
  });

  it('does not sync when signed out', async () => {
    goOnlineSignedOut();
    const { result } = await renderStore();
    vi.useFakeTimers();

    act(() => result.current.addToCart(product));
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(mocked.syncCart).not.toHaveBeenCalled();
  });

  it('does not sync when the API is offline', async () => {
    const { result } = await renderStore();
    vi.useFakeTimers();

    act(() => result.current.addToCart(product));
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(mocked.syncCart).not.toHaveBeenCalled();
  });

  it('swallows a failing sync and keeps the cart', async () => {
    const { result } = await signedInAndOnline();
    mocked.syncCart.mockRejectedValue(new Error('sync down'));

    act(() => result.current.addToCart(product));
    await act(async () => {
      vi.advanceTimersByTime(350);
    });

    expect(mocked.syncCart).toHaveBeenCalledTimes(1);
    expect(result.current.cart).toHaveLength(1);
  });
});
