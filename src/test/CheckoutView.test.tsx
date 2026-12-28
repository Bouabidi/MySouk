import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Address, Order } from '../types';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  const api = Object.fromEntries(Object.keys(actual.api).map((k) => [k, vi.fn()]));
  return { ...actual, api };
});

import { ApiError, api } from '../api/client';
import { CheckoutView } from '../components/checkout/CheckoutView';
import { FREE_SHIPPING_THRESHOLD } from '../store/StoreContext';
import { PRODUCTS } from '../data/products';
import { translations } from '../i18n/translations';
import { probeAttr, renderWithProviders, waitForStoreReady } from './test-utils';

const mocked = api as unknown as Record<keyof typeof api, ReturnType<typeof vi.fn>>;
const en = translations.en;

const home: Address = {
  id: 'addr-test-1',
  fullName: 'Test Buyer',
  phone: '+000 111 222',
  street: '1 Test Street',
  city: 'Testville',
  country: 'Testland',
  postalCode: '12345',
  isDefault: true,
};
const other: Address = { ...home, id: 'addr-test-2', fullName: 'Other Person', street: '2 Other Road', isDefault: false };

const productId = PRODUCTS[0].id;

function seedCart(subtotal: number) {
  localStorage.setItem(
    'mysouk_cart',
    JSON.stringify([{ key: `${productId}__`, productId, quantity: 1, selectedVariants: {}, unitPrice: subtotal }])
  );
}
function seedAddresses(addresses: Address[] = [home]) {
  localStorage.setItem('mysouk_addresses', JSON.stringify(addresses));
}

function goOffline() {
  mocked.getProducts.mockRejectedValue(new Error('offline'));
  mocked.me.mockRejectedValue(new ApiError('Unauthorized', 401));
}
function goOnlineSignedIn() {
  mocked.getProducts.mockResolvedValue({ products: PRODUCTS, total: PRODUCTS.length });
  mocked.me.mockResolvedValue({
    user: { id: 'u1', name: 'Test Buyer', email: 'buyer@example.test', role: 'CUSTOMER', createdAt: '2024-01-01' },
    cart: [],
    wishlist: [],
    addresses: [home],
  });
}

async function renderCheckout() {
  renderWithProviders(<CheckoutView />);
  await waitForStoreReady();
}

const field = (label: string) =>
  screen.getByText(`${label} *`).parentElement!.querySelector('input') as HTMLInputElement;
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

function toDelivery() {
  click(en.continueToDelivery);
  expect(screen.getByRole('heading', { name: en.deliveryMethod })).toBeInTheDocument();
}
function toReview() {
  toDelivery();
  click(en.continueToPayment);
  click(en.continueToReview);
  expect(screen.getByRole('heading', { name: en.stepReview })).toBeInTheDocument();
}
const deliveryOption = (name: RegExp) => screen.getByRole('radio', { name }).closest('label') as HTMLElement;

const serverOrder = {
  id: 'ORD-TEST-1',
  createdAt: '2024-01-01T00:00:00.000Z',
  status: 'processing',
  items: [],
  subtotal: 20,
  shipping: 12.99,
  discount: 0,
  tax: 1,
  total: 33.99,
  currency: 'USD',
  address: home,
  deliveryMethod: 'express',
  paymentMethod: 'card',
  estimatedDelivery: '2024-01-03T00:00:00.000Z',
} as unknown as Order;

const fetchSpy = vi.fn();

beforeEach(() => {
  Object.values(mocked).forEach((fn) => fn.mockReset());
  mocked.syncCart.mockResolvedValue({ cart: [] });
  mocked.getOrders.mockResolvedValue({ orders: [] });
  fetchSpy.mockReset();
  vi.stubGlobal('fetch', fetchSpy);
  goOffline();
});

afterEach(() => {
  vi.unstubAllGlobals();
  // Guard: nothing in these tests may reach the network.
  expect(fetchSpy).not.toHaveBeenCalled();
});

describe('CheckoutView initial state', () => {
  it('shows the empty-cart message and navigates to the catalog', async () => {
    await renderCheckout();
    expect(screen.getByRole('heading', { name: en.emptyCartTitle })).toBeInTheDocument();
    click(en.continueShopping);
    expect(probeAttr('data-view')).toBe('catalog');
  });

  it('starts on the shipping step prefilled with the default address', async () => {
    seedCart(20);
    seedAddresses([other, home]);
    await renderCheckout();
    expect(screen.getByRole('heading', { name: en.checkout })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: en.shippingAddress })).toBeInTheDocument();
    expect(field(en.fullName)).toHaveValue('Test Buyer');
    expect(field(en.streetAddress)).toHaveValue('1 Test Street');
    expect(field(en.city)).toHaveValue('Testville');
    expect(field(en.country)).toHaveValue('Testland');
  });

  it('shows the order summary for the cart', async () => {
    seedCart(20);
    seedAddresses();
    await renderCheckout();
    const summary = screen.getByRole('complementary');
    expect(within(summary).getByText(en.orderSummary)).toBeInTheDocument();
    expect(within(summary).getByText(en.subtotal).nextElementSibling).toHaveTextContent('$20');
  });

  it('switching to another saved address replaces the form values', async () => {
    seedCart(20);
    seedAddresses([home, other]);
    await renderCheckout();
    fireEvent.click(screen.getByRole('button', { name: /Other Person/ }));
    expect(field(en.fullName)).toHaveValue('Other Person');
    expect(field(en.streetAddress)).toHaveValue('2 Other Road');
  });
});

describe('CheckoutView shipping validation', () => {
  beforeEach(() => {
    seedCart(20);
    seedAddresses();
  });

  it('accepts valid shipping data and moves to the delivery step', async () => {
    await renderCheckout();
    toDelivery();
    expect(screen.queryByText(en.validationRequired)).not.toBeInTheDocument();
  });

  it.each([
    ['fullName', en.fullName],
    ['street', en.streetAddress],
    ['city', en.city],
    ['country', en.country],
  ])('rejects a whitespace-only %s with the validation message', async (_key, label) => {
    await renderCheckout();
    fireEvent.change(field(label), { target: { value: '   ' } });
    click(en.continueToDelivery);
    expect(screen.getByText(en.validationRequired)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: en.shippingAddress })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: en.deliveryMethod })).not.toBeInTheDocument();
  });

  it.each([en.fullName, en.phone, en.streetAddress, en.city, en.country])(
    'blocks an empty %s through native required validation',
    async (label) => {
      await renderCheckout();
      fireEvent.change(field(label), { target: { value: '' } });
      click(en.continueToDelivery);
      expect(screen.getByRole('heading', { name: en.shippingAddress })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: en.deliveryMethod })).not.toBeInTheDocument();
    }
  );

  it('does not require a postal code', async () => {
    await renderCheckout();
    const postal = screen.getByText(en.postalCode).parentElement!.querySelector('input') as HTMLInputElement;
    fireEvent.change(postal, { target: { value: '' } });
    toDelivery();
  });

  it('currently accepts a whitespace-only phone number (only the native required check applies)', async () => {
    await renderCheckout();
    fireEvent.change(field(en.phone), { target: { value: '   ' } });
    toDelivery();
  });

  it('clears the error once corrected data is submitted', async () => {
    await renderCheckout();
    fireEvent.change(field(en.city), { target: { value: '  ' } });
    click(en.continueToDelivery);
    expect(screen.getByText(en.validationRequired)).toBeInTheDocument();
    fireEvent.change(field(en.city), { target: { value: 'Testville' } });
    toDelivery();
    click(en.back);
    expect(screen.queryByText(en.validationRequired)).not.toBeInTheDocument();
  });
});

describe('CheckoutView delivery selection and shipping cost', () => {
  const standard = /Standard Delivery/;
  const express = /MySouk Express/;
  const sameDay = /Same-Day Courier/;

  it('defaults to express and lists the paid rates below the threshold', async () => {
    seedCart(20);
    seedAddresses();
    await renderCheckout();
    toDelivery();
    expect(screen.getByRole('radio', { name: express })).toBeChecked();
    expect(deliveryOption(standard)).toHaveTextContent('$7.99');
    expect(deliveryOption(express)).toHaveTextContent('$12.99');
    expect(deliveryOption(sameDay)).toHaveTextContent('$18.99');
  });

  it('updates shipping, tax and total in the summary when the method changes', async () => {
    seedCart(20);
    seedAddresses();
    await renderCheckout();
    toDelivery();
    const summary = screen.getByRole('complementary');
    const row = (label: string) => within(summary).getByText(label).nextElementSibling as HTMLElement;

    // express: 20 + 12.99 + 5% tax (1.00)
    expect(row(en.shipping)).toHaveTextContent('$12.99');
    expect(row(en.estimatedTax)).toHaveTextContent('$1');
    expect(row(en.orderTotal)).toHaveTextContent('$33.99');

    fireEvent.click(screen.getByRole('radio', { name: standard }));
    expect(row(en.shipping)).toHaveTextContent('$7.99');
    expect(row(en.orderTotal)).toHaveTextContent('$28.99');

    fireEvent.click(screen.getByRole('radio', { name: sameDay }));
    expect(row(en.shipping)).toHaveTextContent('$18.99');
    expect(row(en.orderTotal)).toHaveTextContent('$39.99');
  });

  it('uses the exported free-shipping threshold of 50 USD', () => {
    expect(FREE_SHIPPING_THRESHOLD).toBe(50);
  });

  it('charges shipping just below the threshold', async () => {
    seedCart(FREE_SHIPPING_THRESHOLD - 0.01);
    seedAddresses();
    await renderCheckout();
    toDelivery();
    expect(deliveryOption(standard)).toHaveTextContent('$7.99');
    expect(deliveryOption(express)).toHaveTextContent('$12.99');
  });

  it('makes standard and express free at exactly the threshold; same-day stays paid', async () => {
    seedCart(FREE_SHIPPING_THRESHOLD);
    seedAddresses();
    await renderCheckout();
    toDelivery();
    expect(deliveryOption(standard)).toHaveTextContent(en.free);
    expect(deliveryOption(express)).toHaveTextContent(en.free);
    expect(deliveryOption(sameDay)).toHaveTextContent('$18.99');
    const summary = screen.getByRole('complementary');
    expect(within(summary).getByText(en.shipping).nextElementSibling).toHaveTextContent(en.free);
  });

  it('the FREESHIP promo makes standard free but not express', async () => {
    seedCart(20);
    seedAddresses();
    localStorage.setItem('mysouk_promo', JSON.stringify('FREESHIP'));
    await renderCheckout();
    toDelivery();
    expect(deliveryOption(standard)).toHaveTextContent(en.free);
    expect(deliveryOption(express)).toHaveTextContent('$12.99');
  });

  it('applies a percentage promo to the summary discount and tax base', async () => {
    seedCart(100);
    seedAddresses();
    localStorage.setItem('mysouk_promo', JSON.stringify('SOUK10'));
    await renderCheckout();
    toDelivery();
    const summary = screen.getByRole('complementary');
    // 100 - 10 discount, free shipping (>= 50), tax 5% of 90 = 4.50
    expect(within(summary).getByText(en.discount).nextElementSibling).toHaveTextContent('-$10');
    expect(within(summary).getByText(en.estimatedTax).nextElementSibling).toHaveTextContent('$4.50');
    expect(within(summary).getByText(en.orderTotal).nextElementSibling).toHaveTextContent('$94.50');
  });

  it('returns to the previous step with the back button', async () => {
    seedCart(20);
    seedAddresses();
    await renderCheckout();
    toDelivery();
    click(en.back);
    expect(screen.getByRole('heading', { name: en.shippingAddress })).toBeInTheDocument();
  });
});

describe('CheckoutView submission (mocked API)', () => {
  async function signedInAtReview() {
    goOnlineSignedIn();
    seedCart(20);
    seedAddresses();
    renderWithProviders(<CheckoutView />);
    await waitFor(() => expect(probeAttr('data-signed-in')).toBe('true'));
    await waitFor(() => expect(probeAttr('data-api-status')).toBe('online'));
    toReview();
  }

  it('sends the chosen address, methods and currency to the API and shows the confirmation', async () => {
    mocked.createOrder.mockResolvedValue({ order: serverOrder });
    await signedInAtReview();
    click(new RegExp(en.placeOrder));

    expect(await screen.findByRole('heading', { name: en.orderConfirmedTitle })).toBeInTheDocument();
    expect(screen.getByText('ORD-TEST-1')).toBeInTheDocument();
    expect(mocked.createOrder).toHaveBeenCalledTimes(1);
    expect(mocked.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        address: expect.objectContaining({ fullName: 'Test Buyer', street: '1 Test Street' }),
        deliveryMethod: 'express',
        paymentMethod: 'card',
        currency: 'USD',
        promoCode: null,
        items: [expect.objectContaining({ productId, quantity: 1 })],
      })
    );
    expect(probeAttr('data-cart-count')).toBe('0');
  });

  it('sends the selected delivery and payment method', async () => {
    mocked.createOrder.mockResolvedValue({ order: serverOrder });
    goOnlineSignedIn();
    seedCart(20);
    renderWithProviders(<CheckoutView />);
    await waitFor(() => expect(probeAttr('data-api-status')).toBe('online'));
    await waitFor(() => expect(probeAttr('data-signed-in')).toBe('true'));
    toDelivery();
    fireEvent.click(screen.getByRole('radio', { name: /Standard Delivery/ }));
    click(en.continueToPayment);
    fireEvent.click(screen.getByRole('radio', { name: new RegExp(en.payCOD) }));
    click(en.continueToReview);
    click(new RegExp(en.placeOrder));
    await screen.findByRole('heading', { name: en.orderConfirmedTitle });
    expect(mocked.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({ deliveryMethod: 'standard', paymentMethod: 'cod' })
    );
  });

  it('keeps the user on the review step with the cart intact when the API fails', async () => {
    mocked.createOrder.mockRejectedValue(new ApiError('Out of stock', 409));
    await signedInAtReview();
    click(new RegExp(en.placeOrder));

    await waitFor(() => expect(screen.getByTestId('toast')).toHaveTextContent('Out of stock'));
    expect(screen.queryByRole('heading', { name: en.orderConfirmedTitle })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: en.stepReview })).toBeInTheDocument();
    expect(probeAttr('data-cart-count')).toBe('1');
    expect(probeAttr('data-orders')).toBe('0');
  });

  it('online but signed out: opens the auth modal and sends no order', async () => {
    mocked.getProducts.mockResolvedValue({ products: PRODUCTS, total: PRODUCTS.length });
    seedCart(20);
    seedAddresses();
    renderWithProviders(<CheckoutView />);
    await waitFor(() => expect(probeAttr('data-api-status')).toBe('online'));
    await waitForStoreReady();
    toReview();
    click(new RegExp(en.placeOrder));
    await waitFor(() => expect(probeAttr('data-auth-open')).toBe('true'));
    expect(mocked.createOrder).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: en.stepReview })).toBeInTheDocument();
  });

  it('offline: places a local order without calling the API', async () => {
    seedCart(20);
    seedAddresses();
    await renderCheckout();
    toReview();
    click(new RegExp(en.placeOrder));
    expect(await screen.findByRole('heading', { name: en.orderConfirmedTitle })).toBeInTheDocument();
    expect(screen.getByText(/^MS-\d{4}-\d{6}$/)).toBeInTheDocument();
    expect(mocked.createOrder).not.toHaveBeenCalled();
    expect(probeAttr('data-cart-count')).toBe('0');
  });

  // KNOWN GAP: the place-order button is never disabled and handlePlaceOrder has no
  // in-flight guard, so a double click sends two requests. `it.fails` documents the
  // desired behaviour and will start failing (prompting an update) once it is fixed.
  it.fails('prevents duplicate submission while the order request is pending', async () => {
    mocked.createOrder.mockReturnValue(new Promise(() => {}));
    await signedInAtReview();
    const button = screen.getByRole('button', { name: new RegExp(en.placeOrder) });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(mocked.createOrder).toHaveBeenCalledTimes(1);
  });
});
