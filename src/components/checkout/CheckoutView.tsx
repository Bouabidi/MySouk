import React, { useState } from 'react';
import {
  Check,
  CreditCard,
  Truck,
  MapPin,
  ShieldCheck,
  Banknote,
  Wallet,
  Printer,
  CheckCircle2,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useStore, FREE_SHIPPING_THRESHOLD } from '../../store/StoreContext';
import { Address, Order } from '../../types';

type Step = 1 | 2 | 3 | 4;

export const CheckoutView: React.FC = () => {
  const { t, localize, formatPrice, formatDate } = useI18n();
  const {
    products,
    cart,
    cartSubtotal,
    cartDiscount,
    appliedPromo,
    addresses,
    placeOrder,
    navigate,
  } = useStore();

  const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0];

  const [step, setStep] = useState<Step>(1);
  const [address, setAddress] = useState<Address>(
    defaultAddr ?? {
      id: 'temp',
      fullName: '',
      phone: '',
      street: '',
      city: '',
      country: '',
      postalCode: '',
    }
  );
  const [deliveryMethod, setDeliveryMethod] = useState<'standard' | 'express' | 'sameday'>('express');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cod' | 'mysoukpay'>('card');
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8842');
  const [cardName, setCardName] = useState(defaultAddr?.fullName ?? '');
  const [cardExpiry, setCardExpiry] = useState('09/29');
  const [cardCvc, setCardCvc] = useState('418');
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const deliveryOptions = [
    {
      id: 'standard' as const,
      title: t('deliveryStandard'),
      sub: t('deliveryStandardSub'),
      cost: cartSubtotal >= FREE_SHIPPING_THRESHOLD || appliedPromo === 'FREESHIP' ? 0 : 7.99,
    },
    {
      id: 'express' as const,
      title: t('deliveryExpress'),
      sub: t('deliveryExpressSub'),
      cost: cartSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 12.99,
    },
    {
      id: 'sameday' as const,
      title: t('deliverySameDay'),
      sub: t('deliverySameDaySub'),
      cost: 18.99,
    },
  ];

  const selectedDelivery = deliveryOptions.find((d) => d.id === deliveryMethod) ?? deliveryOptions[0];
  const taxCost = Math.round((cartSubtotal - cartDiscount) * 0.05 * 100) / 100;
  const total = Math.max(0, cartSubtotal - cartDiscount + selectedDelivery.cost + taxCost);

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 animate-fade-in">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-md text-center">
          <span className="w-16 h-16 rounded-full bg-emerald-100 text-[#067D62] inline-flex items-center justify-center mb-4">
            <CheckCircle2 className="w-9 h-9" />
          </span>
          <h1 className="text-2xl font-extrabold text-[#0F1111]">{t('orderConfirmedTitle')}</h1>
          <p className="text-sm text-slate-500 mt-1.5">{t('orderConfirmedSub')}</p>

          <div className="mt-6 rounded-xl bg-[#F7F8F8] border border-slate-200 p-4 text-start grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-xs text-slate-500">{t('orderNumber')}</div>
              <div className="font-mono font-bold text-[#131921]">{confirmedOrder.id}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{t('estimatedArrival')}</div>
              <div className="font-bold text-[#067D62]">
                {formatDate(confirmedOrder.estimatedDelivery)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{t('shippingAddress')}</div>
              <div className="text-xs font-medium text-slate-700 mt-0.5">
                {confirmedOrder.address.fullName} — {confirmedOrder.address.street}, {confirmedOrder.address.city}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{t('orderTotal')}</div>
              <div className="font-extrabold text-[#B12704] tabular-nums">
                {formatPrice(confirmedOrder.total)}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => navigate({ page: 'account', tab: 'orders' })}
              className="px-6 py-2.5 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-sm font-bold text-[#0F1111]"
            >
              {t('viewOrder')}
            </button>
            <button
              onClick={() => window.print()}
              className="px-5 py-2.5 rounded-full border border-slate-300 hover:bg-slate-50 text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              {t('printReceipt')}
            </button>
            <button
              onClick={() => navigate({ page: 'home' })}
              className="px-5 py-2.5 rounded-full border border-slate-300 hover:bg-slate-50 text-sm font-semibold"
            >
              {t('continueShopping')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-xl border border-slate-200 p-8 shadow-xs">
          <h1 className="text-lg font-bold mb-2">{t('emptyCartTitle')}</h1>
          <p className="text-sm text-slate-500 mb-5">{t('emptyCartHint')}</p>
          <button
            onClick={() => navigate({ page: 'catalog' })}
            className="px-6 py-2.5 rounded-full bg-[#FFD814] font-bold text-sm"
          >
            {t('continueShopping')}
          </button>
        </div>
      </div>
    );
  }

  const steps = [
    { num: 1 as Step, label: t('stepShipping'), icon: MapPin },
    { num: 2 as Step, label: t('stepDelivery'), icon: Truck },
    { num: 3 as Step, label: t('stepPayment'), icon: CreditCard },
    { num: 4 as Step, label: t('stepReview'), icon: Check },
  ];

  const handleNextShipping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!address.fullName.trim() || !address.street.trim() || !address.city.trim() || !address.country.trim()) {
      setError(t('validationRequired'));
      return;
    }
    setError('');
    setStep(2);
  };

  const handlePlaceOrder = async () => {
    const order = await placeOrder({
      address,
      deliveryMethod,
      paymentMethod,
      shippingCost: selectedDelivery.cost,
      taxCost,
    });
    if (order) {
      setConfirmedOrder(order);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-3 sm:px-5 py-6 animate-fade-in">
      <h1 className="text-2xl font-extrabold text-[#0F1111] mb-4">{t('checkout')}</h1>

      {/* Progress Stepper */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 mb-5 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        {steps.map(({ num, label, icon: Icon }, idx) => {
          const active = step === num;
          const completed = step > num;
          return (
            <React.Fragment key={num}>
              <button
                onClick={() => completed && setStep(num)}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                  active
                    ? 'bg-[#131921] text-white'
                    : completed
                    ? 'bg-emerald-50 text-[#067D62] hover:bg-emerald-100'
                    : 'text-slate-400'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] ${
                    active ? 'bg-[#FF9900] text-[#131921]' : completed ? 'bg-[#067D62] text-white' : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {completed ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                </span>
                <span>{label}</span>
              </button>
              {idx < steps.length - 1 && (
                <div className={`flex-1 h-0.5 min-w-[20px] ${completed ? 'bg-[#067D62]' : 'bg-slate-200'}`} />
              )}
            </React.Fragment>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs">
          {/* Step 1: Shipping */}
          {step === 1 && (
            <form onSubmit={handleNextShipping} className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#0F1111]">{t('shippingAddress')}</h2>

              {addresses.length > 0 && (
                <div className="flex flex-wrap gap-2 pb-2">
                  {addresses.map((addr) => (
                    <button
                      type="button"
                      key={addr.id}
                      onClick={() => setAddress(addr)}
                      className={`text-start p-3 rounded-lg border text-xs transition max-w-xs ${
                        address.id === addr.id
                          ? 'border-[#FF9900] bg-amber-50 ring-1 ring-[#FF9900]'
                          : 'border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div className="font-bold text-[#0F1111]">{addr.fullName}</div>
                      <div className="text-slate-600 mt-0.5">{addr.street}, {addr.city}</div>
                    </button>
                  ))}
                </div>
              )}

              {error && (
                <div className="p-2.5 rounded-md bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                <div>
                  <label className="block text-xs font-bold mb-1">{t('fullName')} *</label>
                  <input
                    required
                    value={address.fullName}
                    onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t('phone')} *</label>
                  <input
                    required
                    value={address.phone}
                    onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold mb-1">{t('streetAddress')} *</label>
                  <input
                    required
                    value={address.street}
                    onChange={(e) => setAddress({ ...address, street: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t('city')} *</label>
                  <input
                    required
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t('country')} *</label>
                  <input
                    required
                    value={address.country}
                    onChange={(e) => setAddress({ ...address, country: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">{t('postalCode')}</label>
                  <input
                    value={address.postalCode}
                    onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-[#FF9900]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-sm font-bold text-[#0F1111]"
              >
                {t('continueToDelivery')}
              </button>
            </form>
          )}

          {/* Step 2: Delivery */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#0F1111]">{t('deliveryMethod')}</h2>
              <div className="space-y-3">
                {deliveryOptions.map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition ${
                      deliveryMethod === opt.id
                        ? 'border-[#FF9900] bg-amber-50/50'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="delivery"
                        checked={deliveryMethod === opt.id}
                        onChange={() => setDeliveryMethod(opt.id)}
                        className="accent-[#E47911]"
                      />
                      <div>
                        <div className="text-sm font-bold text-[#0F1111]">{opt.title}</div>
                        <div className="text-xs text-slate-500">{opt.sub}</div>
                      </div>
                    </div>
                    <span className="text-sm font-extrabold text-[#067D62] tabular-nums">
                      {opt.cost === 0 ? t('free') : formatPrice(opt.cost)}
                    </span>
                  </label>
                ))}
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setStep(1)}
                  className="px-5 py-2.5 rounded-full border border-slate-300 text-sm font-semibold"
                >
                  {t('back')}
                </button>
                <button
                  onClick={() => setStep(3)}
                  className="px-6 py-2.5 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-sm font-bold text-[#0F1111]"
                >
                  {t('continueToPayment')}
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Payment */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#0F1111]">{t('paymentMethod')}</h2>
              <div className="space-y-2.5">
                {[
                  { id: 'card' as const, title: t('payCard'), sub: t('payCardSub'), icon: CreditCard },
                  { id: 'cod' as const, title: t('payCOD'), sub: t('payCODSub'), icon: Banknote },
                  { id: 'mysoukpay' as const, title: t('payMySouk'), sub: t('payMySoukSub'), icon: Wallet },
                ].map(({ id, title, sub, icon: Icon }) => (
                  <label
                    key={id}
                    className={`flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition ${
                      paymentMethod === id
                        ? 'border-[#FF9900] bg-amber-50/50'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === id}
                      onChange={() => setPaymentMethod(id)}
                      className="accent-[#E47911]"
                    />
                    <Icon className="w-5 h-5 text-[#232F3E]" />
                    <div>
                      <div className="text-sm font-bold text-[#0F1111]">{title}</div>
                      <div className="text-xs text-slate-500">{sub}</div>
                    </div>
                  </label>
                ))}
              </div>

              {paymentMethod === 'card' && (
                <div className="p-4 rounded-xl bg-[#F7F8F8] border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold mb-1">{t('cardNumber')}</label>
                    <input
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold mb-1">{t('cardName')}</label>
                    <input
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">{t('cardExpiry')}</label>
                    <input
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">{t('cardCvc')}</label>
                    <input
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value)}
                      className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono"
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setStep(2)}
                  className="px-5 py-2.5 rounded-full border border-slate-300 text-sm font-semibold"
                >
                  {t('back')}
                </button>
                <button
                  onClick={() => setStep(4)}
                  className="px-6 py-2.5 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-sm font-bold text-[#0F1111]"
                >
                  {t('continueToReview')}
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Review */}
          {step === 4 && (
            <div className="space-y-5">
              <h2 className="text-lg font-extrabold text-[#0F1111]">{t('stepReview')}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#F7F8F8] rounded-xl p-4 border border-slate-200">
                <div>
                  <div className="font-bold text-[#0F1111] mb-1">{t('shippingAddress')}</div>
                  <p className="text-slate-600 leading-relaxed">
                    {address.fullName}<br />
                    {address.street}<br />
                    {address.city}, {address.country} {address.postalCode}<br />
                    {address.phone}
                  </p>
                </div>
                <div>
                  <div className="font-bold text-[#0F1111] mb-1">{t('deliveryMethod')} & {t('paymentMethod')}</div>
                  <p className="text-slate-600 leading-relaxed">
                    {selectedDelivery.title}<br />
                    {paymentMethod === 'card' ? t('payCard') : paymentMethod === 'cod' ? t('payCOD') : t('payMySouk')}
                  </p>
                </div>
              </div>

              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                {cart.map((item) => {
                  const p = products.find((x) => x.id === item.productId);
                  if (!p) return null;
                  return (
                    <div key={item.key} className="p-3 flex items-center gap-3 bg-white">
                      <img src={p.images[0]} alt={localize(p.title)} className="w-14 h-14 object-contain bg-slate-50 rounded p-1" />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold truncate">{localize(p.title)}</div>
                        <div className="text-[11px] text-slate-500">Qty: {item.quantity}</div>
                      </div>
                      <div className="text-sm font-bold tabular-nums">{formatPrice(item.unitPrice * item.quantity)}</div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => setStep(3)}
                  className="px-5 py-2.5 rounded-full border border-slate-300 text-sm font-semibold"
                >
                  {t('back')}
                </button>
                <button
                  onClick={handlePlaceOrder}
                  className="flex-1 sm:flex-none px-8 py-3 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-sm font-extrabold text-[#0F1111] shadow-sm"
                >
                  {t('placeOrder')} — {formatPrice(total)}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3 sticky top-[116px]">
          <h2 className="text-base font-extrabold text-[#0F1111]">{t('orderSummary')}</h2>
          <div className="space-y-2 text-sm border-b border-slate-200 pb-3">
            <div className="flex justify-between text-slate-600">
              <span>{t('subtotal')}</span>
              <span className="tabular-nums">{formatPrice(cartSubtotal)}</span>
            </div>
            {cartDiscount > 0 && (
              <div className="flex justify-between text-[#067D62] font-semibold">
                <span>{t('discount')}</span>
                <span className="tabular-nums">-{formatPrice(cartDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>{t('shipping')}</span>
              <span className="tabular-nums text-[#067D62] font-medium">
                {selectedDelivery.cost === 0 ? t('free') : formatPrice(selectedDelivery.cost)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>{t('estimatedTax')}</span>
              <span className="tabular-nums">{formatPrice(taxCost)}</span>
            </div>
          </div>
          <div className="flex justify-between text-lg font-extrabold text-[#B12704]">
            <span>{t('orderTotal')}</span>
            <span className="tabular-nums">{formatPrice(total)}</span>
          </div>
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#067D62]" />
            {t('secureCheckoutBanner')}
          </div>
        </aside>
      </div>
    </div>
  );
};
