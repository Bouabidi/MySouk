import React from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, Truck, CheckCircle2 } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useStore, FREE_SHIPPING_THRESHOLD } from '../../store/StoreContext';

export const CartDrawer: React.FC = () => {
  const { t, localize, formatPrice } = useI18n();
  const {
    products,
    cart,
    cartCount,
    cartSubtotal,
    isCartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeFromCart,
    navigate,
    openProduct,
  } = useStore();

  if (!isCartDrawerOpen) return null;

  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - cartSubtotal);
  const progress = Math.min(100, (cartSubtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
        onClick={() => setCartDrawerOpen(false)}
      />
      <aside className="relative z-10 w-[90vw] max-w-md bg-white h-full shadow-2xl flex flex-col animate-slide-end">
        {/* Header */}
        <div className="px-5 py-4 bg-[#131921] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#FF9900]" />
            <h2 className="font-extrabold text-base">{t('shoppingCart')}</h2>
            <span className="text-xs px-2 py-0.5 rounded-full bg-[#FF9900] text-[#131921] font-bold">
              {cartCount}
            </span>
          </div>
          <button
            onClick={() => setCartDrawerOpen(false)}
            className="p-1.5 rounded-full hover:bg-white/15 transition"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Bar */}
        {cart.length > 0 && (
          <div className="px-5 py-3 bg-[#F7F8F8] border-b border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold mb-1.5">
              {remaining === 0 ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#067D62] shrink-0" />
                  <span className="text-[#067D62]">{t('freeShippingUnlocked')}</span>
                </>
              ) : (
                <>
                  <Truck className="w-4 h-4 text-[#007185] shrink-0" />
                  <span className="text-slate-700">
                    {t('freeShippingProgress', { amount: formatPrice(remaining) })}
                  </span>
                </>
              )}
            </div>
            <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  remaining === 0 ? 'bg-[#067D62]' : 'bg-[#FF9900]'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-200 px-5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <span className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-4">
                <ShoppingBag className="w-8 h-8 text-slate-400" />
              </span>
              <h3 className="font-bold text-[#0F1111] mb-1">{t('emptyCartTitle')}</h3>
              <p className="text-xs text-slate-500 max-w-xs mb-5">{t('emptyCartHint')}</p>
              <button
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate({ page: 'catalog' });
                }}
                className="px-5 py-2.5 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-xs font-bold text-[#0F1111]"
              >
                {t('continueShopping')}
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const product = products.find((p) => p.id === item.productId);
              if (!product) return null;
              const variantLabels = Object.values(item.selectedVariants)
                .map((vid) => product.variants?.find((v) => v.id === vid)?.label)
                .filter(Boolean);

              return (
                <div key={item.key} className="py-4 flex gap-3">
                  <button
                    onClick={() => {
                      setCartDrawerOpen(false);
                      openProduct(product.id);
                    }}
                    className="w-20 h-20 rounded-lg bg-[#F7F8F8] product-img-pad border border-slate-200 p-1.5 shrink-0"
                  >
                    <img
                      src={product.images[0]}
                      alt={localize(product.title)}
                      className="w-full h-full object-contain"
                    />
                  </button>
                  <div className="flex-1 min-w-0">
                    <button
                      onClick={() => {
                        setCartDrawerOpen(false);
                        openProduct(product.id);
                      }}
                      className="text-xs font-semibold text-[#0F1111] hover:text-[#C7511F] line-clamp-2 text-start leading-snug"
                    >
                      {localize(product.title)}
                    </button>
                    {variantLabels.length > 0 && (
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {variantLabels.join(' • ')}
                      </div>
                    )}
                    <div className="text-sm font-extrabold text-[#B12704] mt-1 tabular-nums">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <div className="inline-flex items-center rounded-full border border-slate-300 bg-[#F7F8F8]">
                        <button
                          onClick={() => updateCartQty(item.key, item.quantity - 1)}
                          className="p-1.5 hover:bg-slate-200 rounded-s-full transition"
                          aria-label="Decrease"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-bold tabular-nums">{item.quantity}</span>
                        <button
                          onClick={() => updateCartQty(item.key, Math.min(product.stock, item.quantity + 1))}
                          className="p-1.5 hover:bg-slate-200 rounded-e-full transition"
                          aria-label="Increase"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.key)}
                        className="p-1.5 text-slate-400 hover:text-red-600 transition"
                        aria-label={t('remove')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-[#F7F8F8] space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-slate-700">
                {t('subtotal')} ({cartCount === 1 ? t('itemInCart') : t('itemsInCart', { count: cartCount })})
              </span>
              <span className="text-xl font-extrabold text-[#0F1111] tabular-nums">
                {formatPrice(cartSubtotal)}
              </span>
            </div>
            <button
              onClick={() => {
                setCartDrawerOpen(false);
                navigate({ page: 'checkout' });
              }}
              className="w-full py-2.5 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-[#0F1111] text-sm font-bold shadow-xs transition"
            >
              {t('proceedToCheckout')}
            </button>
            <button
              onClick={() => {
                setCartDrawerOpen(false);
                navigate({ page: 'cart' });
              }}
              className="w-full py-2 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-[#0F1111] transition"
            >
              {t('viewFullCart')}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
