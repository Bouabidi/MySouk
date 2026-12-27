import React from 'react';
import { X, ShoppingCart, Heart, ExternalLink, Zap } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useStore } from '../../store/StoreContext';
import { RatingStars } from '../common/RatingStars';

export const QuickViewModal: React.FC = () => {
  const { t, localize, formatPrice, language } = useI18n();
  const {
    quickViewProduct,
    setQuickViewProduct,
    addToCart,
    toggleWishlist,
    isWishlisted,
    openProduct,
  } = useStore();

  if (!quickViewProduct) return null;

  const wishlisted = isWishlisted(quickViewProduct.id);
  const discountPct =
    quickViewProduct.originalPrice && quickViewProduct.originalPrice > quickViewProduct.price
      ? Math.round(((quickViewProduct.originalPrice - quickViewProduct.price) / quickViewProduct.originalPrice) * 100)
      : 0;

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
        onClick={() => setQuickViewProduct(null)}
      />
      <div className="relative z-10 w-full max-w-3xl bg-white rounded-2xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2 animate-fade-in max-h-[90vh] overflow-y-auto">
        <button
          onClick={() => setQuickViewProduct(null)}
          className="absolute top-3 end-3 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow flex items-center justify-center text-slate-600"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Image */}
        <div className="bg-[#F7F8F8] product-img-pad p-8 flex items-center justify-center relative min-h-[260px]">
          <img
            src={quickViewProduct.images[0]}
            alt={localize(quickViewProduct.title)}
            className="max-h-72 w-full object-contain"
          />
          {discountPct > 0 && (
            <span className="absolute top-3 start-3 px-2.5 py-1 rounded bg-[#CC0C39] text-white text-xs font-extrabold">
              {t('savePercent', { percent: discountPct })}
            </span>
          )}
        </div>

        {/* Details */}
        <div className="p-5 sm:p-6 flex flex-col">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {quickViewProduct.brand}
          </div>
          <h2 className="text-lg font-extrabold text-[#0F1111] mt-1 leading-snug">
            {localize(quickViewProduct.title)}
          </h2>
          <div className="mt-2">
            <RatingStars rating={quickViewProduct.rating} count={quickViewProduct.reviewCount} showNumber />
          </div>

          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="text-2xl font-extrabold text-[#B12704] tabular-nums">
              {formatPrice(quickViewProduct.price)}
            </span>
            {quickViewProduct.originalPrice && quickViewProduct.originalPrice > quickViewProduct.price && (
              <span className="text-sm text-slate-400 line-through tabular-nums">
                {formatPrice(quickViewProduct.originalPrice)}
              </span>
            )}
          </div>

          {quickViewProduct.isFastDelivery && (
            <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-[#007185]">
              <Zap className="w-3.5 h-3.5 fill-[#FF9900] text-[#FF9900]" />
              {t('badgePrime')} • {t('freeDelivery')}
            </div>
          )}

          <p className="text-xs text-slate-600 mt-3 leading-relaxed">
            {localize(quickViewProduct.description)}
          </p>

          <ul className="mt-3 space-y-1 text-xs text-slate-700 list-disc list-inside">
            {quickViewProduct.highlights[language].slice(0, 3).map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>

          <div className="mt-auto pt-5 space-y-2">
            <div className="flex gap-2">
              <button
                onClick={() => {
                  addToCart(quickViewProduct, 1, {}, true);
                  setQuickViewProduct(null);
                }}
                className="flex-1 py-2.5 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-[#0F1111] text-sm font-bold flex items-center justify-center gap-2 shadow-xs"
              >
                <ShoppingCart className="w-4 h-4" />
                {t('addToCart')}
              </button>
              <button
                onClick={() => toggleWishlist(quickViewProduct.id)}
                className="w-11 h-10 rounded-full border border-slate-300 hover:bg-slate-50 flex items-center justify-center"
                aria-label={t('addToWishlist')}
              >
                <Heart
                  className={`w-4 h-4 ${
                    wishlisted ? 'fill-rose-500 text-rose-500' : 'text-slate-500'
                  }`}
                />
              </button>
            </div>
            <button
              onClick={() => {
                const id = quickViewProduct.id;
                setQuickViewProduct(null);
                openProduct(id);
              }}
              className="w-full py-2 rounded-full border border-slate-300 hover:bg-slate-50 text-xs font-bold text-[#007185] flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {t('seeMore')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
