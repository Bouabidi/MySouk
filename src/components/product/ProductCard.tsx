import React from 'react';
import { Heart, Eye, ShoppingCart, Truck, Zap, Check } from 'lucide-react';
import { Product } from '../../types';
import { useI18n } from '../../i18n/I18nContext';
import { useStore } from '../../store/StoreContext';
import { RatingStars } from '../common/RatingStars';

interface ProductCardProps {
  product: Product;
  variant?: 'grid' | 'list';
  showDealProgress?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  variant = 'grid',
  showDealProgress = false,
}) => {
  const { t, localize, formatPrice } = useI18n();
  const { openProduct, addToCart, toggleWishlist, isWishlisted, setQuickViewProduct } = useStore();

  const [justAdded, setJustAdded] = React.useState(false);

  const wishlisted = isWishlisted(product.id);
  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  const renderBadge = () => {
    if (product.badges?.includes('deal') && discountPct > 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#CC0C39] text-white text-[10px] font-bold uppercase tracking-wide shadow-xs">
          {t('savePercent', { percent: discountPct })}
        </span>
      );
    }
    if (product.badges?.includes('bestseller')) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#E67A00] text-white text-[10px] font-bold uppercase tracking-wide shadow-xs">
          {t('badgeBestseller')}
        </span>
      );
    }
    if (product.badges?.includes('choice')) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#232F3E] text-white text-[10px] font-bold uppercase tracking-wide shadow-xs">
          {t('badgeChoice')}
        </span>
      );
    }
    if (product.badges?.includes('new')) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#007185] text-white text-[10px] font-bold uppercase tracking-wide shadow-xs">
          {t('badgeNew')}
        </span>
      );
    }
    return null;
  };

  if (variant === 'list') {
    return (
      <article
        onClick={() => openProduct(product.id)}
        className="group bg-white rounded-lg border border-slate-200 hover:border-[#FF9900]/70 hover:shadow-md transition-all p-3 sm:p-4 flex gap-4 cursor-pointer"
      >
        <div className="relative w-32 sm:w-44 h-32 sm:h-44 shrink-0 bg-[#F7F8F8] product-img-pad rounded-md flex items-center justify-center p-2 overflow-hidden">
          <img
            src={product.images[0]}
            alt={localize(product.title)}
            loading="lazy"
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute top-2 start-2">{renderBadge()}</div>
        </div>

        <div className="flex-1 min-w-0 flex flex-col">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-0.5">
                {product.brand}
              </div>
              <h3 className="text-sm sm:text-base font-semibold text-[#0F1111] group-hover:text-[#C7511F] transition line-clamp-2 leading-snug">
                {localize(product.title)}
              </h3>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleWishlist(product.id);
              }}
              className="p-2 rounded-full hover:bg-slate-100 transition shrink-0"
              aria-label={wishlisted ? t('removeFromWishlist') : t('addToWishlist')}
            >
              <Heart
                className={`w-4 h-4 ${
                  wishlisted ? 'fill-rose-500 text-rose-500' : 'text-slate-400'
                }`}
              />
            </button>
          </div>

          <div className="mt-1.5">
            <RatingStars rating={product.rating} count={product.reviewCount} showNumber />
          </div>

          <p className="hidden sm:block text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
            {localize(product.description)}
          </p>

          <div className="mt-auto pt-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-lg sm:text-xl font-extrabold text-[#0F1111] tabular-nums">
                  {formatPrice(product.price)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-xs text-slate-500 line-through tabular-nums">
                    {formatPrice(product.originalPrice)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-600">
                {product.isFastDelivery ? (
                  <>
                    <span className="inline-flex items-center gap-0.5 font-bold text-[#007185]">
                      <Zap className="w-3 h-3 fill-[#FF9900] text-[#FF9900]" />
                      {t('badgePrime')}
                    </span>
                    <span>•</span>
                    <span className="font-medium text-[#067D62]">
                      {product.deliveryDays <= 1
                        ? `${t('freeDelivery')} ${t('tomorrowDelivery')}`
                        : t('arrivesIn', { days: product.deliveryDays })}
                    </span>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <Truck className="w-3 h-3 text-slate-400" />
                    {t('arrivesIn', { days: product.deliveryDays })}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setQuickViewProduct(product);
                }}
                className="px-3 py-2 rounded-full border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition inline-flex items-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" />
                {t('quickView')}
              </button>
              <button
                onClick={handleAdd}
                disabled={product.stock === 0}
                className={`px-4 py-2 rounded-full text-xs font-bold shadow-xs transition inline-flex items-center gap-1.5 ${
                  justAdded
                    ? 'bg-[#067D62] text-white'
                    : 'bg-[#FFD814] hover:bg-[#F7CA00] text-[#0F1111]'
                }`}
              >
                {justAdded ? <Check className="w-3.5 h-3.5" /> : <ShoppingCart className="w-3.5 h-3.5" />}
                {justAdded ? t('addedToCart') : t('addToCart')}
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      onClick={() => openProduct(product.id)}
      className="group bg-white rounded-lg border border-slate-200/90 hover:border-[#FF9900]/70 hover:shadow-lg transition-all duration-200 flex flex-col overflow-hidden cursor-pointer h-full"
    >
      {/* Image Area */}
      <div className="relative aspect-[4/3] bg-[#F7F8F8] product-img-pad flex items-center justify-center p-3 overflow-hidden">
        <img
          src={product.images[0]}
          alt={localize(product.title)}
          loading="lazy"
          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
        />

        {/* Top Badge */}
        <div className="absolute top-2.5 start-2.5 z-10">{renderBadge()}</div>

        {/* Wishlist Heart */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          className="absolute top-2 end-2 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow-sm flex items-center justify-center transition"
          aria-label={wishlisted ? t('removeFromWishlist') : t('addToWishlist')}
        >
          <Heart
            className={`w-4 h-4 transition ${
              wishlisted ? 'fill-rose-500 text-rose-500 scale-110' : 'text-slate-500 hover:text-rose-500'
            }`}
          />
        </button>

        {/* Quick View Hover Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setQuickViewProduct(product);
          }}
          className="absolute bottom-2.5 inset-x-3 py-1.5 rounded-md bg-[#131921]/85 hover:bg-[#131921] text-white text-xs font-semibold opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 flex items-center justify-center gap-1.5 backdrop-blur-xs"
        >
          <Eye className="w-3.5 h-3.5" />
          {t('quickView')}
        </button>
      </div>

      {/* Info Area */}
      <div className="p-3 sm:p-3.5 flex flex-col flex-1">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5 truncate">
          {product.brand}
        </div>
        <h3 className="text-xs sm:text-sm font-semibold text-[#0F1111] group-hover:text-[#C7511F] transition line-clamp-2 leading-snug min-h-[2.45rem]">
          {localize(product.title)}
        </h3>

        <div className="mt-1.5">
          <RatingStars rating={product.rating} count={product.reviewCount} size="xs" />
        </div>

        {/* Price Block */}
        <div className="mt-2 flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
          <span className="text-base sm:text-lg font-extrabold text-[#0F1111] tabular-nums">
            {formatPrice(product.price)}
          </span>
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="text-xs text-slate-400 line-through tabular-nums">
              {formatPrice(product.originalPrice)}
            </span>
          )}
        </div>

        {/* Optional Deal Progress Bar */}
        {showDealProgress && typeof product.dealClaimedPercent === 'number' && (
          <div className="mt-2">
            <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#CC0C39] to-[#FF9900]"
                style={{ width: `${product.dealClaimedPercent}%` }}
              />
            </div>
            <div className="text-[10px] font-semibold text-[#CC0C39] mt-0.5">
              {t('claimed', { percent: product.dealClaimedPercent })}
            </div>
          </div>
        )}

        {/* Delivery Info */}
        <div className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-600 mb-3">
          {product.isFastDelivery ? (
            <>
              <span className="inline-flex items-center gap-0.5 font-extrabold text-[#007185]">
                <Zap className="w-3 h-3 fill-[#FF9900] text-[#FF9900]" />
                {t('badgePrime')}
              </span>
              <span className="text-[#067D62] font-medium truncate">
                {product.deliveryDays <= 1 ? t('tomorrowDelivery') : t('arrivesIn', { days: product.deliveryDays })}
              </span>
            </>
          ) : (
            <span className="truncate text-slate-500">
              {t('arrivesIn', { days: product.deliveryDays })}
            </span>
          )}
        </div>

        {/* Add to Cart Button */}
        <button
          onClick={handleAdd}
          disabled={product.stock === 0}
          className={`mt-auto w-full py-2 rounded-full text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 ${
            justAdded
              ? 'bg-[#067D62] text-white'
              : 'bg-[#FFD814] hover:bg-[#F7CA00] active:scale-[0.98] text-[#0F1111]'
          }`}
        >
          {justAdded ? <Check className="w-3.5 h-3.5" /> : <ShoppingCart className="w-3.5 h-3.5" />}
          {justAdded ? t('addedToCart') : t('addToCart')}
        </button>
      </div>
    </article>
  );
};
