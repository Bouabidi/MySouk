import React, { useState } from 'react';
import { Trash2, Plus, Minus, Tag, ShieldCheck, CheckCircle2, ShoppingBag, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useStore, FREE_SHIPPING_THRESHOLD } from '../../store/StoreContext';
import { ProductStrip } from '../home/ProductStrip';

export const CartPage: React.FC = () => {
  const { t, localize, formatPrice } = useI18n();
  const {
    products,
    cart,
    savedForLater,
    cartCount,
    cartSubtotal,
    cartDiscount,
    appliedPromo,
    applyPromoCode,
    removePromoCode,
    updateCartQty,
    removeFromCart,
    saveForLater,
    moveToCart,
    removeSaved,
    clearCart,
    navigate,
    openProduct,
  } = useStore();

  const [promoInput, setPromoInput] = useState('');

  const shippingCost =
    cart.length === 0 || cartSubtotal >= FREE_SHIPPING_THRESHOLD || appliedPromo === 'FREESHIP'
      ? 0
      : 7.99;
  const taxCost = Math.round((cartSubtotal - cartDiscount) * 0.05 * 100) / 100;
  const total = Math.max(0, cartSubtotal - cartDiscount + shippingCost + taxCost);

  const recommended = products.filter((p) => !cart.some((c) => c.productId === p.id)).slice(0, 8);

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    const ok = await applyPromoCode(promoInput);
    if (ok) {
      setPromoInput('');
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-6 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Cart Items */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-xs">
            <div className="flex items-end justify-between border-b border-slate-200 pb-3 mb-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F1111]">
                {t('shoppingCart')}
              </h1>
              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="text-xs text-[#007185] hover:text-red-600 hover:underline font-medium"
                >
                  {t('clearCart')}
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="py-14 text-center">
                <span className="w-16 h-16 rounded-full bg-slate-100 inline-flex items-center justify-center mb-4">
                  <ShoppingBag className="w-8 h-8 text-slate-400" />
                </span>
                <h2 className="text-lg font-bold text-[#0F1111] mb-1">{t('emptyCartTitle')}</h2>
                <p className="text-sm text-slate-500 mb-5">{t('emptyCartHint')}</p>
                <button
                  onClick={() => navigate({ page: 'catalog' })}
                  className="px-6 py-2.5 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-sm font-bold text-[#0F1111]"
                >
                  {t('continueShopping')}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {cart.map((item) => {
                  const product = products.find((p) => p.id === item.productId);
                  if (!product) return null;
                  const variantLabels = Object.values(item.selectedVariants)
                    .map((vid) => product.variants?.find((v) => v.id === vid)?.label)
                    .filter(Boolean);

                  return (
                    <div key={item.key} className="py-5 flex flex-col sm:flex-row gap-4">
                      <button
                        onClick={() => openProduct(product.id)}
                        className="w-28 h-28 bg-[#F7F8F8] product-img-pad rounded-lg border border-slate-200 p-2 shrink-0 self-start"
                      >
                        <img
                          src={product.images[0]}
                          alt={localize(product.title)}
                          className="w-full h-full object-contain"
                        />
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <button
                            onClick={() => openProduct(product.id)}
                            className="text-sm sm:text-base font-semibold text-[#0F1111] hover:text-[#C7511F] text-start line-clamp-2"
                          >
                            {localize(product.title)}
                          </button>
                          <div className="text-base sm:text-lg font-extrabold text-[#0F1111] tabular-nums shrink-0">
                            {formatPrice(item.unitPrice * item.quantity)}
                          </div>
                        </div>

                        <div className="text-xs text-[#067D62] font-semibold mt-1">{t('inStock')}</div>
                        {variantLabels.length > 0 && (
                          <div className="text-xs text-slate-500 mt-0.5">
                            {variantLabels.join(' • ')}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-3 mt-3">
                          <div className="inline-flex items-center rounded-full border border-slate-300 bg-[#F0F2F2]">
                            <button
                              onClick={() => updateCartQty(item.key, item.quantity - 1)}
                              className="p-1.5 hover:bg-slate-200 rounded-s-full"
                              aria-label="Decrease"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-3 text-xs font-bold tabular-nums">{item.quantity}</span>
                            <button
                              onClick={() => updateCartQty(item.key, Math.min(product.stock, item.quantity + 1))}
                              className="p-1.5 hover:bg-slate-200 rounded-e-full"
                              aria-label="Increase"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="text-slate-300">|</span>
                          <button
                            onClick={() => removeFromCart(item.key)}
                            className="text-xs text-[#007185] hover:text-red-600 hover:underline inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {t('remove')}
                          </button>
                          <span className="text-slate-300">|</span>
                          <button
                            onClick={() => saveForLater(item.key)}
                            className="text-xs text-[#007185] hover:underline"
                          >
                            {t('saveForLater')}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Saved For Later */}
          {savedForLater.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-6 shadow-xs">
              <h2 className="text-base sm:text-lg font-extrabold text-[#0F1111] mb-4">
                {t('savedForLater')} ({savedForLater.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {savedForLater.map((item) => {
                  const product = products.find((p) => p.id === item.productId);
                  if (!product) return null;
                  return (
                    <div key={item.key} className="border border-slate-200 rounded-lg p-3 flex flex-col">
                      <img
                        src={product.images[0]}
                        alt={localize(product.title)}
                        className="w-full h-32 object-contain bg-[#F7F8F8] rounded p-2 mb-2"
                      />
                      <div className="text-xs font-semibold line-clamp-2 mb-1">{localize(product.title)}</div>
                      <div className="text-sm font-extrabold text-[#B12704] mb-2 tabular-nums">
                        {formatPrice(item.unitPrice)}
                      </div>
                      <div className="mt-auto flex items-center gap-2">
                        <button
                          onClick={() => moveToCart(item.key)}
                          className="flex-1 py-1.5 rounded-full border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                        >
                          {t('moveToCart')}
                        </button>
                        <button
                          onClick={() => removeSaved(item.key)}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right: Summary */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4 sticky top-[116px]">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            {cartSubtotal >= FREE_SHIPPING_THRESHOLD && cart.length > 0 && (
              <div className="flex items-start gap-2 text-xs text-[#067D62] font-semibold bg-emerald-50 p-2.5 rounded-lg border border-emerald-200">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{t('freeShippingUnlocked')}</span>
              </div>
            )}

            <h2 className="text-base font-extrabold text-[#0F1111]">{t('orderSummary')}</h2>

            {/* Promo code */}
            <form onSubmit={handleApplyPromo} className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 text-[#E47911]" />
                {t('promoCode')}
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder={t('promoPlaceholder')}
                  className="flex-1 min-w-0 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-md bg-[#232F3E] hover:bg-[#131921] text-white text-xs font-bold shrink-0"
                >
                  {t('applyCode')}
                </button>
              </div>
              {appliedPromo && (
                <div className="inline-flex items-center gap-1.5 text-[11px] bg-emerald-50 text-[#067D62] font-bold px-2.5 py-1 rounded-full border border-emerald-200 mt-1">
                  <span>{appliedPromo}</span>
                  <button type="button" onClick={removePromoCode} aria-label={t('removePromo')}>
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </form>

            <div className="border-t border-slate-200 pt-3 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>
                  {t('subtotal')} ({cartCount})
                </span>
                <span className="tabular-nums font-medium">{formatPrice(cartSubtotal)}</span>
              </div>
              {cartDiscount > 0 && (
                <div className="flex justify-between text-[#067D62] font-semibold">
                  <span>{t('discount')} ({appliedPromo})</span>
                  <span className="tabular-nums">-{formatPrice(cartDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>{t('shipping')}</span>
                <span className="tabular-nums font-medium text-[#067D62]">
                  {shippingCost === 0 ? t('free') : formatPrice(shippingCost)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t('estimatedTax')}</span>
                <span className="tabular-nums font-medium">{formatPrice(taxCost)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-[#B12704]">
                <span>{t('orderTotal')}</span>
                <span className="tabular-nums">{formatPrice(total)}</span>
              </div>
            </div>

            <button
              onClick={() => navigate({ page: 'checkout' })}
              disabled={cart.length === 0}
              className="w-full py-2.5 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] disabled:opacity-50 text-[#0F1111] text-sm font-bold shadow-xs transition"
            >
              {t('proceedToCheckout')}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-[#067D62]" />
              {t('secureTransaction')}
            </div>
          </div>
        </aside>
      </div>

      {/* Recommendations */}
      <div className="mt-6">
        <ProductStrip
          title={t('relatedProducts')}
          products={recommended}
          onSeeAll={() => navigate({ page: 'catalog' })}
        />
      </div>
    </div>
  );
};
