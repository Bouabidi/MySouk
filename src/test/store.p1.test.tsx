import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Order, ProductReview } from '../types';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  const api = Object.fromEntries(Object.keys(actual.api).map((k) => [k, vi.fn()]));
  return { ...actual, api };
});

import { ApiError } from '../api/client';
import { DEFAULT_FILTERS, useStore } from '../store/StoreContext';
import {
  authResponse,
  goOnlineSignedIn,
  makeCartItem,
  makeOrder,
  mockedApi as mocked,
  renderStoreHook,
  renderStoreHookNow,
  resetApiMocks,
  storeWrapper,
  testAddress as address,
  testProduct as product,
} from './test-utils';

const orderParams = {
  address,
  deliveryMethod: 'standard' as const,
  paymentMethod: 'cod' as const,
  shippingCost: 9,
  taxCost: 4,
};

const DEFAULT_ADDRESS_IDS = ['addr-1', 'addr-2'];
const stored = (key: string) => JSON.parse(localStorage.getItem(key) ?? 'null');

beforeEach(() => {
  resetApiMocks();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// P1 – persistence and recovery
// ---------------------------------------------------------------------------

describe('P1 G19 wrongly shaped persisted values (characterization)', () => {
  it('a non-array mysouk_cart crashes the provider during render', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem('mysouk_cart', JSON.stringify({ not: 'an array' }));

    // Future decision: loadStorage trusts the stored shape, so one bad value takes the whole app down.
    expect(() => renderStoreHookNow()).toThrow(TypeError);
  });

  it('a non-array mysouk_wishlist renders, but reading it through isWishlisted throws', async () => {
    localStorage.setItem('mysouk_wishlist', JSON.stringify({ not: 'an array' }));

    const { result } = await renderStoreHook();

    expect(result.current.wishlist).toEqual({ not: 'an array' });
    expect(() => result.current.isWishlisted('p-test')).toThrow(TypeError);
  });
});

describe('P1 G21 persistence effects', () => {
  const KEYS = [
    'mysouk_cart', 'mysouk_saved', 'mysouk_promo', 'mysouk_wishlist', 'mysouk_recent',
    'mysouk_orders', 'mysouk_addresses', 'mysouk_location', 'mysouk_reviews', 'mysouk_helpful',
  ];

  it('writes all ten keys on mount, including defaults', async () => {
    await renderStoreHook();
    for (const key of KEYS) expect(localStorage.getItem(key), key).not.toBeNull();
    expect(stored('mysouk_cart')).toEqual([]);
    expect(stored('mysouk_promo')).toBeNull();
    expect(stored('mysouk_wishlist')).toEqual(['p-iphone-13-pro', 'p-chanel-coco']);
    expect(stored('mysouk_location')).toEqual({ city: 'Dubai', country: 'UAE' });
    expect(stored('mysouk_addresses').map((a: { id: string }) => a.id)).toEqual(DEFAULT_ADDRESS_IDS);
  });

  type Store = ReturnType<typeof useStore>;
  const cases: Array<[string, (s: Store) => Promise<void> | void, (v: unknown) => void]> = [
    ['mysouk_cart', (s) => s.addToCart(product), (v) => expect(v).toHaveLength(1)],
    [
      'mysouk_saved',
      (s) => {
        s.addToCart(product);
      },
      () => {},
    ],
    ['mysouk_promo', async (s) => { await s.applyPromoCode('SOUK10'); }, (v) => expect(v).toBe('SOUK10')],
    ['mysouk_wishlist', (s) => s.toggleWishlist('p-new'), (v) => expect(v).toContain('p-new')],
    ['mysouk_recent', (s) => s.openProduct('p-test'), (v) => expect(v).toEqual(['p-test'])],
    [
      'mysouk_orders',
      async (s) => { await s.placeOrder(orderParams); },
      (v) => expect(v).toHaveLength(1),
    ],
    [
      'mysouk_addresses',
      (s) => s.addAddress({ ...address, id: undefined } as never),
      (v) => expect(v).toHaveLength(3),
    ],
    [
      'mysouk_location',
      (s) => s.setSelectedLocation({ city: 'Berlin', country: 'Germany' }),
      (v) => expect(v).toEqual({ city: 'Berlin', country: 'Germany' }),
    ],
    [
      'mysouk_reviews',
      async (s) => {
        await s.addReview({ productId: 'p-test', author: 'A', rating: 5, title: 'T', comment: 'C' });
      },
      (v) => expect((v as ProductReview[])[0]).toMatchObject({ productId: 'p-test', author: 'A' }),
    ],
    ['mysouk_helpful', (s) => s.markReviewHelpful('rev-x'), (v) => expect(v).toEqual(['rev-x'])],
  ];

  it.each(cases.filter(([key]) => key !== 'mysouk_saved'))('%s is rewritten after its action', async (key, action, check) => {
    const { result } = await renderStoreHook();
    if (key === 'mysouk_orders') act(() => result.current.addToCart(product));
    await act(async () => {
      await action(result.current);
    });
    check(stored(key));
  });

  it('mysouk_saved is rewritten after save-for-later', async () => {
    const { result } = await renderStoreHook();
    act(() => result.current.addToCart(product));
    const key = result.current.cart[0].key;
    act(() => result.current.saveForLater(key));
    expect(stored('mysouk_saved').map((i: { key: string }) => i.key)).toEqual([key]);
    expect(stored('mysouk_cart')).toEqual([]);
  });

  it('keeps working when localStorage writes throw', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded');
    });
    const { result } = await renderStoreHook();

    act(() => result.current.addToCart(product));

    expect(result.current.cart).toHaveLength(1);
    expect(localStorage.getItem('mysouk_cart')).toBeNull();
  });
});

describe('P1 G17 storage after a successful order', () => {
  it('online: clears persisted cart and promo and stores the new order', async () => {
    localStorage.setItem('mysouk_promo', JSON.stringify('SOUK10'));
    goOnlineSignedIn();
    mocked.createOrder.mockResolvedValue({ order: makeOrder('ORD-1') });
    const { result } = await renderStoreHook();
    act(() => result.current.addToCart(product));
    expect(stored('mysouk_cart')).toHaveLength(1);

    await act(async () => {
      await result.current.placeOrder(orderParams);
    });

    expect(stored('mysouk_cart')).toEqual([]);
    expect(stored('mysouk_promo')).toBeNull();
    expect(stored('mysouk_orders').map((o: Order) => o.id)).toEqual(['ORD-1']);
  });

  it('offline: clears persisted cart and promo and stores the local order', async () => {
    localStorage.setItem('mysouk_promo', JSON.stringify('SOUK10'));
    const { result } = await renderStoreHook();
    act(() => result.current.addToCart(product));

    await act(async () => {
      await result.current.placeOrder(orderParams);
    });

    expect(stored('mysouk_cart')).toEqual([]);
    expect(stored('mysouk_promo')).toBeNull();
    const orders = stored('mysouk_orders');
    expect(orders).toHaveLength(1);
    expect(orders[0].id).toMatch(/^MS-\d{4}-\d{6}$/);
  });
});

describe('P1 G18 order restore on mount', () => {
  it('offline: restores persisted orders', async () => {
    localStorage.setItem('mysouk_orders', JSON.stringify([makeOrder('LOCAL-1'), makeOrder('LOCAL-2')]));
    const { result } = await renderStoreHook();
    expect(result.current.orders.map((o) => o.id)).toEqual(['LOCAL-1', 'LOCAL-2']);
  });

  it('signed in: the server order list replaces the persisted one', async () => {
    localStorage.setItem('mysouk_orders', JSON.stringify([makeOrder('LOCAL-1')]));
    goOnlineSignedIn();
    mocked.getOrders.mockResolvedValue({ orders: [makeOrder('SRV-1')] });
    const { result } = await renderStoreHook();
    expect(result.current.orders.map((o) => o.id)).toEqual(['SRV-1']);
  });
});

// ---------------------------------------------------------------------------
// P1 – hydration and auth variants
// ---------------------------------------------------------------------------

describe('P1 G6 empty catalogue response (characterization)', () => {
  it('leaves apiStatus at "checking" and keeps the bundled catalogue', async () => {
    mocked.getProducts.mockResolvedValue({ products: [], total: 0 });
    const { result } = await renderStoreHook();

    // Future decision: an empty list is neither "online" nor "offline".
    expect(result.current.apiStatus).toBe('checking');
    expect(result.current.products.length).toBeGreaterThan(1);
  });

  it('orders take the local path while the status is "checking"', async () => {
    mocked.getProducts.mockResolvedValue({ products: [], total: 0 });
    mocked.me.mockResolvedValue({ user: authResponse().user, cart: [], wishlist: [], addresses: [] });
    const { result } = await renderStoreHook();
    act(() => result.current.addToCart(product));

    let order: Order | null = null;
    await act(async () => {
      order = await result.current.placeOrder(orderParams);
    });

    expect((order as unknown as Order).id).toMatch(/^MS-\d{4}-\d{6}$/);
    expect(mocked.createOrder).not.toHaveBeenCalled();
  });
});

describe('P1 G8/G9 address fallbacks (characterization)', () => {
  it('G8: /me with no addresses falls back to the bundled defaults', async () => {
    goOnlineSignedIn({ addresses: [] });
    const { result } = await renderStoreHook();
    expect(result.current.addresses.map((a) => a.id)).toEqual(DEFAULT_ADDRESS_IDS);
  });

  it('G9: login with no addresses falls back to the bundled defaults', async () => {
    mocked.login.mockResolvedValue(authResponse({ addresses: [] }));
    const { result } = await renderStoreHook();
    await act(async () => {
      await result.current.loginWithApi('test@example.test', 'pw-for-test');
    });
    expect(result.current.addresses.map((a) => a.id)).toEqual(DEFAULT_ADDRESS_IDS);
  });

  it('G9: register with no addresses leaves an empty list', async () => {
    mocked.register.mockResolvedValue(authResponse({ addresses: [] }));
    const { result } = await renderStoreHook();
    await act(async () => {
      await result.current.registerWithApi('Test User', 'test@example.test', 'pw-for-test');
    });
    expect(result.current.addresses).toEqual([]);
  });
});

describe('P1 G11/G22 cart merge on register and login', () => {
  it('G11: register merges carts (higher quantity wins) and syncs the merged cart', async () => {
    localStorage.setItem('mysouk_cart', JSON.stringify([makeCartItem('a__', 1), makeCartItem('b__', 5)]));
    mocked.register.mockResolvedValue(authResponse({ cart: [makeCartItem('a__', 4), makeCartItem('c__', 1)] }));
    const { result } = await renderStoreHook();

    await act(async () => {
      await result.current.registerWithApi('Test User', 'test@example.test', 'pw-for-test');
    });

    const merged = Object.fromEntries(result.current.cart.map((i) => [i.key, i.quantity]));
    expect(merged).toEqual({ a__: 4, b__: 5, c__: 1 });
    const synced = mocked.syncCart.mock.calls[0][0] as Array<{ key: string; quantity: number }>;
    expect(Object.fromEntries(synced.map((i) => [i.key, i.quantity]))).toEqual(merged);
  });

  it('G22: equal quantities collapse into one line', async () => {
    localStorage.setItem('mysouk_cart', JSON.stringify([makeCartItem('a__', 3)]));
    mocked.login.mockResolvedValue(authResponse({ cart: [makeCartItem('a__', 3)] }));
    const { result } = await renderStoreHook();
    await act(async () => {
      await result.current.loginWithApi('test@example.test', 'pw-for-test');
    });
    expect(result.current.cart.map((i) => [i.key, i.quantity])).toEqual([['a__', 3]]);
  });

  it('G22: server lines come first, then local-only lines', async () => {
    localStorage.setItem('mysouk_cart', JSON.stringify([makeCartItem('b__', 1)]));
    mocked.login.mockResolvedValue(authResponse({ cart: [makeCartItem('a__', 1)] }));
    const { result } = await renderStoreHook();
    await act(async () => {
      await result.current.loginWithApi('test@example.test', 'pw-for-test');
    });
    expect(result.current.cart.map((i) => i.key)).toEqual(['a__', 'b__']);
  });
});

// ---------------------------------------------------------------------------
// P1 – orders and promo
// ---------------------------------------------------------------------------

describe('P1 G14 online order payload', () => {
  it('sends cart, address, methods, promo and currency only (no shipping or tax) ', async () => {
    localStorage.setItem('mysouk_promo', JSON.stringify('SOUK10'));
    goOnlineSignedIn();
    mocked.createOrder.mockResolvedValue({ order: makeOrder('ORD-1') });
    const { result } = await renderStoreHook();
    act(() => result.current.addToCart(product, 2));
    const cartBefore = result.current.cart;

    await act(async () => {
      await result.current.placeOrder(orderParams);
    });

    const payload = mocked.createOrder.mock.calls[0][0];
    expect(Object.keys(payload).sort()).toEqual(
      ['address', 'currency', 'deliveryMethod', 'items', 'paymentMethod', 'promoCode']
    );
    expect(payload).toEqual({
      items: cartBefore,
      address,
      deliveryMethod: 'standard',
      paymentMethod: 'cod',
      promoCode: 'SOUK10',
      currency: 'USD',
    });
  });

  it('prepends the new order to the existing history', async () => {
    goOnlineSignedIn();
    mocked.getOrders.mockResolvedValue({ orders: [makeOrder('SRV-1')] });
    mocked.createOrder.mockResolvedValue({ order: makeOrder('ORD-NEW') });
    const { result } = await renderStoreHook();
    act(() => result.current.addToCart(product));

    await act(async () => {
      await result.current.placeOrder(orderParams);
    });

    expect(result.current.orders.map((o) => o.id)).toEqual(['ORD-NEW', 'SRV-1']);
  });
});

describe('P1 G23 promo handling', () => {
  it('applies codes case-insensitively and trimmed, and removePromoCode clears the discount', async () => {
    const { result } = await renderStoreHook();
    act(() => result.current.addToCart(product));
    let ok = false;
    await act(async () => {
      ok = await result.current.applyPromoCode('  souk10 ');
    });
    expect(ok).toBe(true);
    expect(result.current.appliedPromo).toBe('SOUK10');
    expect(result.current.cartDiscount).toBe(10);

    act(() => result.current.removePromoCode());
    expect(result.current.appliedPromo).toBeNull();
    expect(result.current.cartDiscount).toBe(0);
  });

  it('FREESHIP is accepted but gives no percent discount', async () => {
    const { result } = await renderStoreHook();
    act(() => result.current.addToCart(product));
    await act(async () => {
      await result.current.applyPromoCode('FREESHIP');
    });
    expect(result.current.appliedPromo).toBe('FREESHIP');
    expect(result.current.cartDiscount).toBe(0);
  });

  it('rounds the discount to cents', async () => {
    localStorage.setItem('mysouk_cart', JSON.stringify([makeCartItem('x__', 1, 33.33)]));
    const { result } = await renderStoreHook();
    await act(async () => {
      await result.current.applyPromoCode('WELCOME20');
    });
    expect(result.current.cartDiscount).toBe(6.67);
  });

  it('clearCart empties the cart and the promo', async () => {
    const { result } = await renderStoreHook();
    act(() => result.current.addToCart(product));
    await act(async () => {
      await result.current.applyPromoCode('SOUK10');
    });

    act(() => result.current.clearCart());

    expect(result.current.cart).toEqual([]);
    expect(result.current.appliedPromo).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// P1 – addresses
// ---------------------------------------------------------------------------

describe('P1 G24 addresses', () => {
  const { id: _id, ...newAddress } = address;

  it('offline: appends a non-default address with a generated id', async () => {
    const { result } = await renderStoreHook();
    act(() => result.current.addAddress(newAddress));
    expect(result.current.addresses).toHaveLength(3);
    expect(result.current.addresses[2]).toMatchObject({ street: '1 Test St' });
    expect(result.current.addresses[2].id).toMatch(/^addr-\d+$/);
    expect(mocked.addAddress).not.toHaveBeenCalled();
  });

  it('offline: a new default address goes first and clears the other defaults', async () => {
    const { result } = await renderStoreHook();
    act(() => result.current.addAddress({ ...newAddress, isDefault: true }));
    expect(result.current.addresses[0]).toMatchObject({ street: '1 Test St', isDefault: true });
    expect(result.current.addresses.slice(1).every((a) => !a.isDefault)).toBe(true);
  });

  it('deleteAddress removes by id and setDefaultAddress marks exactly one default', async () => {
    const { result } = await renderStoreHook();
    act(() => result.current.deleteAddress('addr-1'));
    expect(result.current.addresses.map((a) => a.id)).toEqual(['addr-2']);

    act(() => result.current.setDefaultAddress('addr-2'));
    expect(result.current.addresses.map((a) => [a.id, a.isDefault])).toEqual([['addr-2', true]]);
  });

  it('online and signed in: sends the address to the API and adopts the server list', async () => {
    goOnlineSignedIn();
    mocked.addAddress.mockResolvedValue({ addresses: [{ ...address, id: 'srv-1' }] });
    const { result } = await renderStoreHook();

    act(() => result.current.addAddress(newAddress));
    expect(result.current.addresses).toHaveLength(2);
    await waitFor(() => expect(result.current.addresses.map((a) => a.id)).toEqual(['srv-1']));
    expect(mocked.addAddress).toHaveBeenCalledWith(newAddress);
  });

  it('online and signed in: a failing add request is swallowed and changes nothing', async () => {
    goOnlineSignedIn({ addresses: [address] });
    mocked.addAddress.mockRejectedValue(new ApiError('Server error', 500));
    const { result } = await renderStoreHook();

    await act(async () => {
      result.current.addAddress(newAddress);
    });

    expect(mocked.addAddress).toHaveBeenCalledTimes(1);
    expect(result.current.addresses).toEqual([address]);
  });

  it('online and signed in: delete and set-default apply locally first, then adopt the server list', async () => {
    goOnlineSignedIn({ addresses: [address, { ...address, id: 'a2' }] });
    mocked.deleteAddress.mockResolvedValue({ addresses: [{ ...address, id: 'srv-after-delete' }] });
    mocked.setDefaultAddress.mockResolvedValue({ addresses: [{ ...address, id: 'srv-after-default' }] });
    const { result } = await renderStoreHook();

    act(() => result.current.deleteAddress('a1'));
    expect(result.current.addresses.map((a) => a.id)).toEqual(['a2']);
    await waitFor(() => expect(result.current.addresses.map((a) => a.id)).toEqual(['srv-after-delete']));

    act(() => result.current.setDefaultAddress('srv-after-delete'));
    await waitFor(() => expect(result.current.addresses.map((a) => a.id)).toEqual(['srv-after-default']));
    expect(mocked.deleteAddress).toHaveBeenCalledWith('a1');
    expect(mocked.setDefaultAddress).toHaveBeenCalledWith('srv-after-delete');
  });
});

// ---------------------------------------------------------------------------
// P1 – navigation
// ---------------------------------------------------------------------------

describe('P1 G25 navigation and filters', () => {
  it('navigate sets the view and scrolls to the top smoothly', async () => {
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { result } = await renderStoreHook();
    act(() => result.current.navigate({ page: 'cart' }));
    expect(result.current.activeView).toEqual({ page: 'cart' });
    expect(scroll).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('openCategory resets every filter except the category', async () => {
    const { result } = await renderStoreHook();
    act(() => result.current.setFilters((f) => ({ ...f, minRating: 4, query: 'x', dealsOnly: true })));
    act(() => result.current.openCategory('electronics'));
    expect(result.current.filters).toEqual({ ...DEFAULT_FILTERS, category: 'electronics' });
    expect(result.current.activeView).toEqual({ page: 'catalog' });
  });

  it('openSearch trims the query and ignores the "all" category', async () => {
    const { result } = await renderStoreHook();
    act(() => result.current.openSearch('  phone  ', 'all'));
    expect(result.current.filters).toEqual({ ...DEFAULT_FILTERS, query: 'phone', category: 'all' });
    act(() => result.current.openSearch('case', 'electronics'));
    expect(result.current.filters).toEqual({ ...DEFAULT_FILTERS, query: 'case', category: 'electronics' });
    expect(result.current.activeView).toEqual({ page: 'catalog' });
  });

  it('openDeals resets filters, enables dealsOnly and shows the deals page', async () => {
    const { result } = await renderStoreHook();
    act(() => result.current.setFilters((f) => ({ ...f, minRating: 4 })));
    act(() => result.current.openDeals());
    expect(result.current.filters).toEqual({ ...DEFAULT_FILTERS, dealsOnly: true });
    expect(result.current.activeView).toEqual({ page: 'deals' });
  });

  it('goHome clears only the query and shows the home page', async () => {
    const { result } = await renderStoreHook();
    act(() => result.current.setFilters((f) => ({ ...f, query: 'phone', minRating: 4 })));
    act(() => result.current.navigate({ page: 'catalog' }));
    act(() => result.current.goHome());
    expect(result.current.filters).toEqual({ ...DEFAULT_FILTERS, query: '', minRating: 4 });
    expect(result.current.activeView).toEqual({ page: 'home' });
  });

  it('resetFilters restores the defaults without navigating', async () => {
    const { result } = await renderStoreHook();
    act(() => result.current.setFilters((f) => ({ ...f, minRating: 4 })));
    act(() => result.current.resetFilters());
    expect(result.current.filters).toEqual(DEFAULT_FILTERS);
    expect(result.current.activeView).toEqual({ page: 'home' });
  });

  it('openProduct records recently viewed items most-recent-first, without duplicates, capped at 10', async () => {
    const { result } = await renderStoreHook();
    for (let i = 0; i < 12; i++) act(() => result.current.openProduct(`p${i}`));
    expect(result.current.recentlyViewed).toHaveLength(10);
    expect(result.current.recentlyViewed[0]).toBe('p11');
    expect(result.current.recentlyViewed[9]).toBe('p2');

    act(() => result.current.openProduct('p5'));
    expect(result.current.recentlyViewed[0]).toBe('p5');
    expect(result.current.recentlyViewed.filter((id) => id === 'p5')).toHaveLength(1);
    expect(result.current.activeView).toEqual({ page: 'product', productId: 'p5' });
  });

  it('openProduct requests reviews only when online', async () => {
    const offline = await renderStoreHook();
    act(() => offline.result.current.openProduct('p-test'));
    expect(mocked.getReviews).not.toHaveBeenCalled();
    offline.unmount();

    goOnlineSignedIn();
    mocked.getReviews.mockResolvedValue({ reviews: [] });
    const online = await renderStoreHook();
    act(() => online.result.current.openProduct('p-test'));
    await waitFor(() => expect(mocked.getReviews).toHaveBeenCalledWith('p-test'));
  });
});

// ---------------------------------------------------------------------------
// P2 group – reviews, toasts, UI state, render behaviour
// ---------------------------------------------------------------------------

const review = (id: string, productId: string, over: Partial<ProductReview> = {}): ProductReview => ({
  id,
  productId,
  author: 'Seed',
  rating: 4,
  title: 'T',
  comment: 'C',
  date: '2024-01-01',
  verified: false,
  helpful: 0,
  ...over,
});
const newReview = { productId: 'p-test', author: 'Tester', rating: 5, title: 'Great', comment: 'Works', language: 'en' as const };

describe('P2 G26 reviews', () => {
  it('online: sends the review and prepends the server copy', async () => {
    goOnlineSignedIn();
    const serverReview = review('srv-1', 'p-test', { author: 'Tester' });
    mocked.addReview.mockResolvedValue({ review: serverReview });
    const { result } = await renderStoreHook();

    await act(async () => {
      await result.current.addReview(newReview);
    });

    expect(mocked.addReview).toHaveBeenCalledWith('p-test', {
      author: 'Tester', rating: 5, title: 'Great', comment: 'Works', language: 'en',
    });
    expect(result.current.reviews[0]).toBe(serverReview);
  });

  it('online failure falls back to a local review', async () => {
    goOnlineSignedIn();
    mocked.addReview.mockRejectedValue(new ApiError('Server error', 500));
    const { result } = await renderStoreHook();

    await act(async () => {
      await result.current.addReview(newReview);
    });

    expect(result.current.reviews[0]).toMatchObject({ author: 'Tester', helpful: 0, verified: true });
    expect(result.current.reviews[0].id).toMatch(/^rev-\d+$/);
  });

  it('offline and signed out: local review is unverified', async () => {
    const { result } = await renderStoreHook();
    await act(async () => {
      await result.current.addReview(newReview);
    });
    expect(result.current.reviews[0]).toMatchObject({ verified: false, productId: 'p-test' });
    expect(mocked.addReview).not.toHaveBeenCalled();
    expect(result.current.getProductReviews('p-test')[0].author).toBe('Tester');
  });

  it('markReviewHelpful counts a review once and does not call the API offline', async () => {
    localStorage.setItem('mysouk_reviews', JSON.stringify([review('r1', 'p-test')]));
    const { result } = await renderStoreHook();
    act(() => result.current.markReviewHelpful('r1'));
    act(() => result.current.markReviewHelpful('r1'));
    expect(result.current.reviews[0].helpful).toBe(1);
    expect(mocked.markReviewHelpful).not.toHaveBeenCalled();
  });

  it('online: markReviewHelpful replaces the review with the server copy', async () => {
    localStorage.setItem('mysouk_reviews', JSON.stringify([review('r1', 'p-test')]));
    goOnlineSignedIn();
    mocked.markReviewHelpful.mockResolvedValue({ review: review('r1', 'p-test', { helpful: 42 }) });
    const { result } = await renderStoreHook();
    act(() => result.current.markReviewHelpful('r1'));
    await waitFor(() => expect(result.current.reviews[0].helpful).toBe(42));
  });

  it('fetchProductReviews replaces only that product\'s reviews when online, and is a no-op offline', async () => {
    localStorage.setItem(
      'mysouk_reviews',
      JSON.stringify([review('keep', 'other'), review('old', 'p-test')])
    );
    const offline = await renderStoreHook();
    await act(async () => {
      await offline.result.current.fetchProductReviews('p-test');
    });
    expect(offline.result.current.reviews.map((r) => r.id)).toEqual(['keep', 'old']);
    offline.unmount();

    localStorage.setItem(
      'mysouk_reviews',
      JSON.stringify([review('keep', 'other'), review('old', 'p-test')])
    );
    goOnlineSignedIn();
    mocked.getReviews.mockResolvedValue({ reviews: [review('fresh', 'p-test')] });
    const online = await renderStoreHook();
    await act(async () => {
      await online.result.current.fetchProductReviews('p-test');
    });
    expect(online.result.current.reviews.map((r) => r.id)).toEqual(['fresh', 'keep']);
  });
});

describe('P2 G27 toasts', () => {
  async function ready() {
    const view = await renderStoreHook();
    vi.useFakeTimers();
    return view;
  }

  it('keeps at most four toasts, dropping the oldest', async () => {
    const { result } = await ready();
    act(() => {
      for (let i = 1; i <= 5; i++) result.current.addToast('info', `m${i}`);
    });
    expect(result.current.toasts.map((t) => t.message)).toEqual(['m2', 'm3', 'm4', 'm5']);
  });

  it('dismisses a toast automatically after 3400 ms', async () => {
    const { result } = await ready();
    act(() => result.current.addToast('success', 'hello'));
    act(() => {
      vi.advanceTimersByTime(3399);
    });
    expect(result.current.toasts).toHaveLength(1);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.toasts).toEqual([]);
  });

  it('dismissToast removes only the requested toast', async () => {
    const { result } = await ready();
    act(() => {
      result.current.addToast('info', 'a');
      result.current.addToast('error', 'b');
    });
    const [first, second] = result.current.toasts;
    act(() => result.current.dismissToast(first.id));
    expect(result.current.toasts.map((t) => t.id)).toEqual([second.id]);
    expect(second).toMatchObject({ type: 'error', message: 'b' });
  });
});

describe('P2 G28 UI state and location', () => {
  it('the four overlay flags start closed and toggle independently', async () => {
    const { result } = await renderStoreHook();
    const flags = () => [
      result.current.isCartDrawerOpen,
      result.current.isCategoryDrawerOpen,
      result.current.isLocationModalOpen,
      result.current.isAuthModalOpen,
    ];
    expect(flags()).toEqual([false, false, false, false]);
    act(() => result.current.setCategoryDrawerOpen(true));
    expect(flags()).toEqual([false, true, false, false]);
    act(() => result.current.setAuthModalOpen(true));
    act(() => result.current.setCategoryDrawerOpen(false));
    expect(flags()).toEqual([false, false, false, true]);
  });

  it('quickViewProduct can be set and cleared', async () => {
    const { result } = await renderStoreHook();
    expect(result.current.quickViewProduct).toBeNull();
    act(() => result.current.setQuickViewProduct(product));
    expect(result.current.quickViewProduct).toBe(product);
    act(() => result.current.setQuickViewProduct(null));
    expect(result.current.quickViewProduct).toBeNull();
  });

  it('addToCart pops the badge for 350 ms and opens the drawer only when asked', async () => {
    const { result } = await renderStoreHook();
    vi.useFakeTimers();
    act(() => result.current.addToCart(product));
    expect(result.current.cartBadgePop).toBe(true);
    expect(result.current.isCartDrawerOpen).toBe(false);
    act(() => {
      vi.advanceTimersByTime(350);
    });
    expect(result.current.cartBadgePop).toBe(false);

    act(() => result.current.addToCart(product, 1, {}, true));
    expect(result.current.isCartDrawerOpen).toBe(true);
  });

  it('setSelectedLocation updates the location, persists it and shows an info toast', async () => {
    const { result } = await renderStoreHook();
    expect(result.current.selectedLocation).toEqual({ city: 'Dubai', country: 'UAE' });
    act(() => result.current.setSelectedLocation({ city: 'Berlin', country: 'Germany' }));
    expect(result.current.selectedLocation).toEqual({ city: 'Berlin', country: 'Germany' });
    expect(stored('mysouk_location')).toEqual({ city: 'Berlin', country: 'Germany' });
    expect(result.current.toasts.at(-1)?.type).toBe('info');
  });

  it('restores a persisted location', async () => {
    localStorage.setItem('mysouk_location', JSON.stringify({ city: 'Paris', country: 'France' }));
    const { result } = await renderStoreHook();
    expect(result.current.selectedLocation).toEqual({ city: 'Paris', country: 'France' });
  });
});

describe('P2 G30 render and identity behaviour (characterization)', () => {
  function renderCounted() {
    let renders = 0;
    const view = renderHook(
      () => {
        renders += 1;
        return useStore();
      },
      { wrapper: storeWrapper }
    );
    return { ...view, renders: () => renders };
  }

  it('does not re-render once hydration has settled', async () => {
    const view = renderCounted();
    await waitFor(() => expect(view.result.current.authLoading).toBe(false));
    await new Promise((r) => setTimeout(r, 50));
    const settled = view.renders();
    await new Promise((r) => setTimeout(r, 100));
    expect(view.renders()).toBe(settled);
  });

  it('any state change re-renders every consumer and yields a new context value', async () => {
    const view = renderCounted();
    await waitFor(() => expect(view.result.current.authLoading).toBe(false));
    await new Promise((r) => setTimeout(r, 50));
    const before = view.result.current;
    const rendersBefore = view.renders();

    act(() => view.result.current.setLocationModalOpen(true));

    // Future decision: unrelated slices share one flat context value.
    expect(view.renders()).toBeGreaterThan(rendersBefore);
    expect(view.result.current).not.toBe(before);
  });

  it('keeps stable callbacks across an unrelated state change', async () => {
    const { result } = await renderStoreHook();
    await new Promise((r) => setTimeout(r, 50));
    const before = result.current;

    act(() => result.current.setLocationModalOpen(true));

    const stable = [
      'navigate', 'goHome', 'openCategory', 'openSearch', 'openDeals', 'openProduct', 'resetFilters',
      'setFilters', 'addToCart', 'updateCartQty', 'removeFromCart', 'clearCart', 'removeSaved',
      'removePromoCode', 'addToast', 'dismissToast', 'setAuthModalOpen', 'setCartDrawerOpen',
      'loginWithApi', 'registerWithApi', 'signOut',
    ] as const;
    for (const name of stable) expect(result.current[name], name).toBe(before[name]);
  });

  it('data identities that did not change stay identical', async () => {
    const { result } = await renderStoreHook();
    await new Promise((r) => setTimeout(r, 50));
    const before = result.current;
    act(() => result.current.setLocationModalOpen(true));
    for (const name of ['cart', 'orders', 'wishlist', 'addresses', 'products', 'filters', 'user'] as const) {
      expect(result.current[name], name).toBe(before[name]);
    }
  });
});
