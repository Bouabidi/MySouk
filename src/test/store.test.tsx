import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthResponse } from '../api/client';
import type { Address, CartItem, Order, Product } from '../types';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  const api = Object.fromEntries(Object.keys(actual.api).map((k) => [k, vi.fn()]));
  return { ...actual, api };
});

import { ApiError, api, getStoredToken, setStoredToken } from '../api/client';
import { I18nProvider } from '../i18n/I18nContext';
import { StoreProvider, useStore } from '../store/StoreContext';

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
  variants: [
    { id: 'red', label: 'Red', type: 'color' },
    { id: 'blue', label: 'Blue', type: 'color' },
    { id: 'm', label: 'M', type: 'size', priceDelta: 10 },
  ],
  specs: [],
  createdAt: '2024-01-01T00:00:00.000Z',
};
const DEFAULT_KEY = 'p-test__color:red|size:m';

const user = { id: 'u1', name: 'Test User', email: 'test@example.test', role: 'CUSTOMER', createdAt: '2024-01-01' };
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

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <I18nProvider>
    <StoreProvider>{children}</StoreProvider>
  </I18nProvider>
);

async function renderStore() {
  const view = renderHook(() => useStore(), { wrapper });
  await waitFor(() => expect(view.result.current.authLoading).toBe(false));
  return view;
}

function goOffline() {
  mocked.getProducts.mockRejectedValue(new Error('offline'));
  mocked.me.mockRejectedValue(new ApiError('Unauthorized', 401));
}

function goOnlineSignedOut() {
  mocked.getProducts.mockResolvedValue({ products: [product], total: 1 });
  mocked.me.mockRejectedValue(new ApiError('Unauthorized', 401));
}

function authResponse(over: Partial<AuthResponse> = {}): AuthResponse {
  return { token: 'jwt-for-test', user, cart: [], wishlist: [], addresses: [], ...over };
}

beforeEach(() => {
  Object.values(mocked).forEach((fn) => fn.mockReset());
  mocked.syncCart.mockResolvedValue({ cart: [] });
  mocked.getOrders.mockResolvedValue({ orders: [] });
  mocked.logout.mockResolvedValue({ ok: true });
  goOffline();
});

describe('StoreProvider initialisation', () => {
  it('useStore throws outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useStore())).toThrow();
  });

  it('starts offline with bundled catalog, signed out, empty cart and default wishlist', async () => {
    const { result } = await renderStore();
    expect(result.current.apiStatus).toBe('offline');
    expect(result.current.user.isSignedIn).toBe(false);
    expect(result.current.cart).toEqual([]);
    expect(result.current.products.length).toBeGreaterThan(0);
    expect(result.current.wishlist).toEqual(['p-iphone-13-pro', 'p-chanel-coco']);
    expect(result.current.activeView).toEqual({ page: 'home' });
  });

  it('restores the cart from localStorage', async () => {
    localStorage.setItem('mysouk_cart', JSON.stringify([cartItem('x__', 2)]));
    const { result } = await renderStore();
    expect(result.current.cartCount).toBe(2);
    expect(result.current.cartSubtotal).toBe(20);
  });

  it('falls back to defaults when stored data is corrupt', async () => {
    localStorage.setItem('mysouk_cart', '{broken');
    const { result } = await renderStore();
    expect(result.current.cart).toEqual([]);
  });

  it('hydrates catalog and session from the API when online', async () => {
    mocked.getProducts.mockResolvedValue({ products: [product], total: 1 });
    mocked.me.mockResolvedValue({ user, cart: [], wishlist: ['p-test'], addresses: [address] });
    const { result } = await renderStore();
    expect(result.current.apiStatus).toBe('online');
    expect(result.current.products).toEqual([product]);
    expect(result.current.user).toMatchObject({ email: user.email, isSignedIn: true });
    expect(result.current.wishlist).toEqual(['p-test']);
    expect(result.current.addresses).toEqual([address]);
  });

  it('clears an invalid stored token when /me answers 401', async () => {
    setStoredToken('stale-token');
    const { result } = await renderStore();
    expect(result.current.user.isSignedIn).toBe(false);
    expect(getStoredToken()).toBeNull();
  });

  it('keeps the stored token when /me fails for a non-401 reason', async () => {
    setStoredToken('good-token');
    mocked.me.mockRejectedValue(new ApiError('Server error', 500));
    await renderStore();
    expect(getStoredToken()).toBe('good-token');
  });
});

describe('cart', () => {
  it('adds a product with default variants, price delta and a deterministic key', async () => {
    const { result } = await renderStore();
    act(() => result.current.addToCart(product));
    expect(result.current.cart).toEqual([
      {
        key: DEFAULT_KEY,
        productId: 'p-test',
        quantity: 1,
        selectedVariants: { color: 'red', size: 'm' },
        unitPrice: 110,
      },
    ]);
    expect(result.current.cartCount).toBe(1);
    expect(result.current.cartSubtotal).toBe(110);
    expect(result.current.toasts).toHaveLength(1);
  });

  it('merges repeated additions and clamps quantity to stock', async () => {
    const { result } = await renderStore();
    act(() => result.current.addToCart(product, 2));
    act(() => result.current.addToCart(product, 5));
    expect(result.current.cart).toHaveLength(1);
    expect(result.current.cart[0].quantity).toBe(product.stock);
  });

  it('keeps different variant selections as separate lines', async () => {
    const { result } = await renderStore();
    act(() => result.current.addToCart(product));
    act(() => result.current.addToCart(product, 1, { color: 'blue' }));
    expect(result.current.cart.map((i) => i.key)).toEqual([DEFAULT_KEY, 'p-test__color:blue|size:m']);
  });

  it('updates quantity and removes the line when quantity is zero or less', async () => {
    const { result } = await renderStore();
    act(() => result.current.addToCart(product));
    act(() => result.current.updateCartQty(DEFAULT_KEY, 3));
    expect(result.current.cartCount).toBe(3);
    act(() => result.current.updateCartQty(DEFAULT_KEY, 0));
    expect(result.current.cart).toEqual([]);
  });

  it('removes a line with removeFromCart', async () => {
    const { result } = await renderStore();
    act(() => result.current.addToCart(product));
    act(() => result.current.removeFromCart(DEFAULT_KEY));
    expect(result.current.cart).toEqual([]);
  });

  it('persists the cart to localStorage', async () => {
    const { result } = await renderStore();
    act(() => result.current.addToCart(product));
    await waitFor(() => expect(JSON.parse(localStorage.getItem('mysouk_cart') ?? '[]')).toHaveLength(1));
  });

  it('moves a line to saved-for-later and back', async () => {
    const { result } = await renderStore();
    act(() => result.current.addToCart(product));
    act(() => result.current.saveForLater(DEFAULT_KEY));
    expect(result.current.cart).toEqual([]);
    expect(result.current.savedForLater).toHaveLength(1);
    act(() => result.current.moveToCart(DEFAULT_KEY));
    expect(result.current.cart).toHaveLength(1);
    expect(result.current.savedForLater).toEqual([]);
  });
});

describe('promo codes', () => {
  it('applies a known local code offline and computes the percent discount', async () => {
    const { result } = await renderStore();
    act(() => result.current.addToCart(product, 2));
    let ok = false;
    await act(async () => {
      ok = await result.current.applyPromoCode(' souk10 ');
    });
    expect(ok).toBe(true);
    expect(result.current.appliedPromo).toBe('SOUK10');
    expect(result.current.cartDiscount).toBe(22);
  });

  it('rejects an unknown code offline', async () => {
    const { result } = await renderStore();
    let ok = true;
    await act(async () => {
      ok = await result.current.applyPromoCode('NOPE');
    });
    expect(ok).toBe(false);
    expect(result.current.appliedPromo).toBeNull();
  });

  it('uses the API validation result when online', async () => {
    goOnlineSignedOut();
    mocked.validatePromo.mockResolvedValue({ valid: true, code: 'SERVER5', type: 'percent', value: 5 });
    const { result } = await renderStore();
    await act(async () => {
      await result.current.applyPromoCode('server5');
    });
    expect(mocked.validatePromo).toHaveBeenCalledWith('SERVER5');
    expect(result.current.appliedPromo).toBe('SERVER5');
  });

  it('does not fall back to the local table when the online API call fails', async () => {
    goOnlineSignedOut();
    mocked.validatePromo.mockRejectedValue(new ApiError('Invalid', 400));
    const { result } = await renderStore();
    let ok = true;
    await act(async () => {
      ok = await result.current.applyPromoCode('SOUK10');
    });
    expect(ok).toBe(false);
    expect(result.current.appliedPromo).toBeNull();
  });
});

describe('authentication', () => {
  it('login stores the token, signs in, merges carts (higher quantity wins) and syncs', async () => {
    localStorage.setItem('mysouk_cart', JSON.stringify([cartItem('a__', 1), cartItem('b__', 5)]));
    mocked.login.mockResolvedValue(authResponse({ cart: [cartItem('a__', 4), cartItem('c__', 1)] }));
    const { result } = await renderStore();
    act(() => result.current.setAuthModalOpen(true));

    await act(async () => {
      await result.current.loginWithApi('test@example.test', 'pw-for-test');
    });

    expect(mocked.login).toHaveBeenCalledWith({ email: 'test@example.test', password: 'pw-for-test' });
    expect(getStoredToken()).toBe('jwt-for-test');
    expect(result.current.user).toMatchObject({ email: user.email, isSignedIn: true });
    const quantities = Object.fromEntries(result.current.cart.map((i) => [i.key, i.quantity]));
    expect(quantities).toEqual({ a__: 4, b__: 5, c__: 1 });
    expect(mocked.syncCart).toHaveBeenCalled();
    expect(result.current.isAuthModalOpen).toBe(false);
  });

  it('login failure propagates the error and leaves the user signed out', async () => {
    mocked.login.mockRejectedValue(new ApiError('Invalid credentials', 401));
    const { result } = await renderStore();
    let caught: unknown;
    await act(async () => {
      caught = await result.current.loginWithApi('x@example.test', 'bad').catch((e: unknown) => e);
    });
    expect(caught).toMatchObject({ message: 'Invalid credentials', status: 401 });
    expect(result.current.user.isSignedIn).toBe(false);
    expect(getStoredToken()).toBeNull();
  });

  it('register signs the user in and stores the token', async () => {
    mocked.register.mockResolvedValue(authResponse());
    const { result } = await renderStore();
    await act(async () => {
      await result.current.registerWithApi('Test User', 'test@example.test', 'pw-for-test');
    });
    expect(getStoredToken()).toBe('jwt-for-test');
    expect(result.current.user.isSignedIn).toBe(true);
  });

  it('signOut clears token, user and orders but keeps the cart', async () => {
    mocked.login.mockResolvedValue(authResponse());
    const { result } = await renderStore();
    await act(async () => {
      await result.current.loginWithApi('test@example.test', 'pw-for-test');
    });
    act(() => result.current.addToCart(product));
    await act(async () => {
      await result.current.signOut();
    });
    expect(mocked.logout).toHaveBeenCalledTimes(1);
    expect(getStoredToken()).toBeNull();
    expect(result.current.user.isSignedIn).toBe(false);
    expect(result.current.orders).toEqual([]);
    expect(result.current.cart).toHaveLength(1);
  });

  it('signOut still clears local state when the logout request fails', async () => {
    mocked.login.mockResolvedValue(authResponse());
    mocked.logout.mockRejectedValue(new Error('network'));
    const { result } = await renderStore();
    await act(async () => {
      await result.current.loginWithApi('test@example.test', 'pw-for-test');
    });
    await act(async () => {
      await result.current.signOut();
    });
    expect(getStoredToken()).toBeNull();
    expect(result.current.user.isSignedIn).toBe(false);
  });
});

describe('orders', () => {
  const params = { address, deliveryMethod: 'standard' as const, paymentMethod: 'cod' as const, shippingCost: 5, taxCost: 2 };

  it('offline: creates a local order, clears cart and promo', async () => {
    const { result } = await renderStore();
    act(() => result.current.addToCart(product));
    let order: Order | null = null;
    await act(async () => {
      order = await result.current.placeOrder(params);
    });
    expect(order).not.toBeNull();
    const o = order as unknown as Order;
    expect(o.id).toMatch(/^MS-\d{4}-\d{6}$/);
    expect(o.status).toBe('processing');
    expect(o.subtotal).toBe(110);
    expect(o.total).toBe(117);
    expect(result.current.cart).toEqual([]);
    expect(result.current.orders[0].id).toBe(o.id);
    expect(mocked.createOrder).not.toHaveBeenCalled();
  });

  it('online and signed out: opens the auth modal and creates no order', async () => {
    goOnlineSignedOut();
    const { result } = await renderStore();
    act(() => result.current.addToCart(product));
    let order: Order | null = {} as Order;
    await act(async () => {
      order = await result.current.placeOrder(params);
    });
    expect(order).toBeNull();
    expect(result.current.isAuthModalOpen).toBe(true);
    expect(mocked.createOrder).not.toHaveBeenCalled();
    expect(result.current.cart).toHaveLength(1);
  });

  it('online and signed in: sends the order to the (mocked) API and clears the cart', async () => {
    mocked.getProducts.mockResolvedValue({ products: [product], total: 1 });
    mocked.me.mockResolvedValue({ user, cart: [], wishlist: [], addresses: [] });
    const serverOrder = { id: 'ORD-1', status: 'processing', items: [], total: 117 } as unknown as Order;
    mocked.createOrder.mockResolvedValue({ order: serverOrder });
    const { result } = await renderStore();
    act(() => result.current.addToCart(product));
    let order: Order | null = null;
    await act(async () => {
      order = await result.current.placeOrder(params);
    });
    expect(order).toBe(serverOrder);
    expect(mocked.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({ address, deliveryMethod: 'standard', paymentMethod: 'cod', currency: 'USD' })
    );
    expect(result.current.cart).toEqual([]);
    expect(result.current.orders[0]).toBe(serverOrder);
  });

  it('online API failure: returns null, keeps the cart and reports an error toast', async () => {
    mocked.getProducts.mockResolvedValue({ products: [product], total: 1 });
    mocked.me.mockResolvedValue({ user, cart: [], wishlist: [], addresses: [] });
    mocked.createOrder.mockRejectedValue(new ApiError('Out of stock', 409));
    const { result } = await renderStore();
    act(() => result.current.addToCart(product));
    let order: Order | null = {} as Order;
    await act(async () => {
      order = await result.current.placeOrder(params);
    });
    expect(order).toBeNull();
    expect(result.current.cart).toHaveLength(1);
    expect(result.current.toasts.some((t) => t.type === 'error' && t.message === 'Out of stock')).toBe(true);
  });
});

describe('wishlist', () => {
  it('toggles locally when offline', async () => {
    const { result } = await renderStore();
    act(() => result.current.toggleWishlist('p-new'));
    expect(result.current.isWishlisted('p-new')).toBe(true);
    act(() => result.current.toggleWishlist('p-new'));
    expect(result.current.isWishlisted('p-new')).toBe(false);
    expect(mocked.toggleWishlist).not.toHaveBeenCalled();
  });

  it('adopts the server wishlist when signed in and online', async () => {
    mocked.getProducts.mockResolvedValue({ products: [product], total: 1 });
    mocked.me.mockResolvedValue({ user, cart: [], wishlist: [], addresses: [] });
    mocked.toggleWishlist.mockResolvedValue({ wishlist: ['server-side'] });
    const { result } = await renderStore();
    act(() => result.current.toggleWishlist('p-test'));
    await waitFor(() => expect(result.current.wishlist).toEqual(['server-side']));
    expect(mocked.toggleWishlist).toHaveBeenCalledWith('p-test');
  });
});
