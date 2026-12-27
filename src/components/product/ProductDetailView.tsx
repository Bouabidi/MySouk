import React, { useMemo, useState } from 'react';
import {
  Heart,
  ShoppingCart,
  ShieldCheck,
  RotateCcw,
  Truck,
  Zap,
  Check,
  ThumbsUp,
  ChevronRight,
  ChevronLeft,
  Star,
  Plus,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useStore } from '../../store/StoreContext';
import { CATEGORIES } from '../../data/categories';
import { RatingStars } from '../common/RatingStars';
import { ProductStrip } from '../home/ProductStrip';

interface ProductDetailViewProps {
  productId: string;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({ productId }) => {
  const { isRTL, t, localize, formatPrice, formatDate, language } = useI18n();
  const {
    products,
    goHome,
    openCategory,
    openProduct,
    addToCart,
    toggleWishlist,
    isWishlisted,
    navigate,
    getProductReviews,
    addReview,
    markReviewHelpful,
    user,
  } = useStore();

  const product = products.find((p) => p.id === productId) ?? products[0];

  const [selectedImage, setSelectedImage] = useState(0);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number } | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    if (product.variants) {
      product.variants.forEach((v) => {
        if (!init[v.type]) init[v.type] = v.id;
      });
    }
    return init;
  });

  // Reset local state when product changes
  React.useEffect(() => {
    setSelectedImage(0);
    setQuantity(1);
    const init: Record<string, string> = {};
    if (product.variants) {
      product.variants.forEach((v) => {
        if (!init[v.type]) init[v.type] = v.id;
      });
    }
    setSelectedVariants(init);
  }, [product.id, product.variants]);

  // Review state
  const [ratingFilter, setRatingFilter] = useState<number>(0);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [revAuthor, setRevAuthor] = useState(user.name || '');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revBody, setRevBody] = useState('');

  const productReviews = getProductReviews(product.id);
  const filteredReviews = ratingFilter
    ? productReviews.filter((r) => r.rating === ratingFilter)
    : productReviews;

  const variantTypes = useMemo(
    () => (product.variants ? Array.from(new Set(product.variants.map((v) => v.type))) : []),
    [product.variants]
  );

  const priceDelta = useMemo(() => {
    if (!product.variants) return 0;
    return Object.values(selectedVariants).reduce((sum, vid) => {
      const found = product.variants!.find((v) => v.id === vid);
      return sum + (found?.priceDelta ?? 0);
    }, 0);
  }, [product.variants, selectedVariants]);

  const finalUnitPrice = Math.max(1, product.price + priceDelta);
  const discountPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const categoryObj = CATEGORIES.find((c) => c.id === product.category);
  const wishlisted = isWishlisted(product.id);

  const relatedProducts = products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .concat(products.filter((p) => p.category !== product.category).slice(0, 4))
    .slice(0, 8);

  const bundleProducts = (product.frequentlyBoughtWith ?? [])
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const bundleTotal = finalUnitPrice + bundleProducts.reduce((s, b) => s + b.price, 0);

  const histogram = [
    { star: 5, pct: Math.round(62 + (product.rating - 4.4) * 40) },
    { star: 4, pct: 21 },
    { star: 3, pct: 9 },
    { star: 2, pct: 4 },
    { star: 1, pct: 2 },
  ];

  const Chevron = isRTL ? ChevronLeft : ChevronRight;

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revTitle.trim() || !revBody.trim()) return;
    addReview({
      productId: product.id,
      author: revAuthor.trim() || 'MySouk Customer',
      rating: revRating,
      title: revTitle.trim(),
      comment: revBody.trim(),
      language,
    });
    setRevTitle('');
    setRevBody('');
    setShowReviewForm(false);
  };

  return (
    <div className="bg-white pb-8 animate-fade-in">
      {/* Breadcrumb Bar */}
      <div className="bg-[#F7F8F8] border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-1.5 text-xs text-slate-500 overflow-x-auto no-scrollbar">
          <button onClick={goHome} className="hover:text-[#C7511F] hover:underline whitespace-nowrap">
            MySouk
          </button>
          <Chevron className="w-3.5 h-3.5 shrink-0" />
          {categoryObj && (
            <>
              <button
                onClick={() => openCategory(categoryObj.id)}
                className="hover:text-[#C7511F] hover:underline whitespace-nowrap"
              >
                {localize(categoryObj.name)}
              </button>
              <Chevron className="w-3.5 h-3.5 shrink-0" />
            </>
          )}
          <span className="text-[#0F1111] font-medium truncate max-w-md">
            {localize(product.title)}
          </span>
        </div>
      </div>

      {/* Main Product Grid */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8">
        {/* Left: Image Gallery */}
        <div className="lg:col-span-5">
          <div className="sticky top-[120px] flex flex-col-reverse sm:flex-row gap-3">
            {product.images.length > 1 && (
              <div className="flex sm:flex-col gap-2 overflow-x-auto sm:overflow-visible pb-1">
                {product.images.map((img, idx) => (
                  <button
                    key={img}
                    onClick={() => setSelectedImage(idx)}
                    className={`w-16 h-16 shrink-0 rounded-lg border-2 p-1 bg-[#F7F8F8] product-img-pad transition ${
                      selectedImage === idx
                        ? 'border-[#FF9900] shadow-sm'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${localize(product.title)} ${idx + 1}`}
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}

            <div
              className="flex-1 aspect-square bg-[#F7F8F8] product-img-pad rounded-xl border border-slate-200 p-6 flex items-center justify-center relative overflow-hidden cursor-zoom-in"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 100;
                const y = ((e.clientY - rect.top) / rect.height) * 100;
                setZoomOrigin({ x, y });
              }}
              onMouseLeave={() => setZoomOrigin(null)}
            >
              <img
                src={product.images[selectedImage] ?? product.images[0]}
                alt={localize(product.title)}
                style={
                  zoomOrigin
                    ? { transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`, transform: 'scale(1.65)' }
                    : undefined
                }
                className="w-full h-full object-contain transition-transform duration-200"
              />
              {discountPct > 0 && (
                <span className="absolute top-3 start-3 px-2.5 py-1 rounded bg-[#CC0C39] text-white text-xs font-extrabold shadow">
                  {t('savePercent', { percent: discountPct })}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center: Details & Options */}
        <div className="lg:col-span-4 space-y-4">
          <div>
            <button
              onClick={() => openCategory(product.category)}
              className="text-xs font-semibold text-[#007185] hover:text-[#C7511F] hover:underline"
            >
              {product.brand}
            </button>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F1111] mt-1 leading-snug">
              {localize(product.title)}
            </h1>
            <div className="flex flex-wrap items-center gap-3 mt-2">
              <RatingStars rating={product.rating} count={product.reviewCount} size="md" showNumber />
              {product.badges?.includes('bestseller') && (
                <span className="px-2 py-0.5 rounded bg-[#E67A00] text-white text-[10px] font-bold uppercase">
                  {t('badgeBestseller')}
                </span>
              )}
              {product.badges?.includes('choice') && (
                <span className="px-2 py-0.5 rounded bg-[#232F3E] text-white text-[10px] font-bold uppercase">
                  {t('badgeChoice')}
                </span>
              )}
            </div>
          </div>

          <div className="border-t border-b border-slate-200 py-3.5">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              {discountPct > 0 && (
                <span className="text-2xl font-light text-[#CC0C39]">-{discountPct}%</span>
              )}
              <span className="text-3xl font-extrabold text-[#0F1111] tabular-nums">
                {formatPrice(finalUnitPrice)}
              </span>
            </div>
            {product.originalPrice && product.originalPrice > product.price && (
              <div className="text-xs text-slate-500 mt-1">
                {t('listPrice')}:{' '}
                <span className="line-through tabular-nums">{formatPrice(product.originalPrice + priceDelta)}</span>
              </div>
            )}
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">{localize(product.description)}</p>
          </div>

          {/* Variants */}
          {variantTypes.map((vType) => {
            const options = product.variants!.filter((v) => v.type === vType);
            const selectedId = selectedVariants[vType];
            const selectedObj = options.find((o) => o.id === selectedId);
            const labelKey = vType === 'color' ? 'color' : vType === 'size' ? 'size' : 'storage';
            return (
              <div key={vType}>
                <div className="text-xs text-slate-600 mb-2">
                  <span className="font-bold text-[#0F1111]">{t(labelKey)}:</span>{' '}
                  {selectedObj?.label}
                </div>
                <div className="flex flex-wrap gap-2">
                  {options.map((opt) => {
                    const active = selectedId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => setSelectedVariants((prev) => ({ ...prev, [vType]: opt.id }))}
                        className={`px-3 py-1.5 rounded-md border text-xs font-semibold flex items-center gap-2 transition ${
                          active
                            ? 'border-[#E47911] bg-amber-50 ring-1 ring-[#E47911] text-[#0F1111]'
                            : 'border-slate-300 hover:border-slate-500 bg-white text-slate-700'
                        }`}
                      >
                        {opt.hex && (
                          <span
                            className="w-4 h-4 rounded-full border border-slate-300 shrink-0"
                            style={{ backgroundColor: opt.hex }}
                          />
                        )}
                        <span>{opt.label}</span>
                        {opt.priceDelta ? (
                          <span className="text-[10px] text-slate-500">
                            +{formatPrice(opt.priceDelta)}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Highlights */}
          <div className="pt-1">
            <h2 className="text-sm font-extrabold text-[#0F1111] mb-2">{t('aboutThisItem')}</h2>
            <ul className="space-y-1.5 text-sm text-slate-700">
              {product.highlights[language].map((bullet, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-snug">
                  <Check className="w-4 h-4 text-[#067D62] shrink-0 mt-0.5" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Specs Table */}
          {product.specs.length > 0 && (
            <div className="pt-2">
              <h2 className="text-sm font-extrabold text-[#0F1111] mb-2">{t('specifications')}</h2>
              <div className="rounded-lg border border-slate-200 overflow-hidden divide-y divide-slate-200 text-xs">
                {product.specs.map((spec, idx) => (
                  <div key={idx} className="grid grid-cols-2">
                    <div className="bg-[#F7F8F8] px-3 py-2 font-semibold text-slate-600">
                      {localize(spec.label)}
                    </div>
                    <div className="px-3 py-2 text-[#0F1111]">{localize(spec.value)}</div>
                  </div>
                ))}
                <div className="grid grid-cols-2">
                  <div className="bg-[#F7F8F8] px-3 py-2 font-semibold text-slate-600">SKU</div>
                  <div className="px-3 py-2 font-mono text-slate-700">{product.sku}</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Buy Box */}
        <div className="lg:col-span-3">
          <div className="sticky top-[120px] rounded-xl border border-slate-300 p-4 sm:p-5 space-y-3.5 bg-white shadow-sm">
            <div className="text-2xl font-extrabold text-[#0F1111] tabular-nums">
              {formatPrice(finalUnitPrice)}
            </div>

            <div className="text-xs space-y-1">
              {product.isFastDelivery ? (
                <div className="flex items-center gap-1.5 text-[#067D62] font-semibold">
                  <Zap className="w-3.5 h-3.5 fill-[#FF9900] text-[#FF9900]" />
                  <span>
                    {t('freeDelivery')} —{' '}
                    {product.deliveryDays <= 1
                      ? t('tomorrowDelivery')
                      : t('arrivesIn', { days: product.deliveryDays })}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-slate-600">
                  <Truck className="w-3.5 h-3.5" />
                  <span>{t('arrivesIn', { days: product.deliveryDays })}</span>
                </div>
              )}

              <div className={`text-sm font-bold pt-1 ${product.stock > 10 ? 'text-[#067D62]' : product.stock > 0 ? 'text-[#B12704]' : 'text-red-600'}`}>
                {product.stock === 0
                  ? t('outOfStock')
                  : product.stock <= 12
                  ? t('lowStock', { count: product.stock })
                  : t('inStock')}
              </div>
            </div>

            {/* Quantity */}
            <div className="flex items-center justify-between pt-1">
              <label htmlFor="qty-select" className="text-xs font-bold text-slate-700">
                {t('quantity')}
              </label>
              <select
                id="qty-select"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="rounded-md border border-slate-300 bg-[#F0F2F2] px-3 py-1.5 text-sm font-semibold outline-none cursor-pointer"
              >
                {Array.from({ length: Math.min(10, Math.max(1, product.stock)) }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-1">
              <button
                onClick={() => addToCart(product, quantity, selectedVariants, true)}
                disabled={product.stock === 0}
                className="w-full py-2.5 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-[#0F1111] text-sm font-bold shadow-xs transition flex items-center justify-center gap-2"
              >
                <ShoppingCart className="w-4 h-4" />
                {t('addToCart')}
              </button>

              <button
                onClick={() => {
                  addToCart(product, quantity, selectedVariants, false);
                  navigate({ page: 'checkout' });
                }}
                disabled={product.stock === 0}
                className="w-full py-2.5 rounded-full bg-[#FFA41C] hover:bg-[#FA8900] text-[#0F1111] text-sm font-bold shadow-xs transition"
              >
                {t('buyNow')}
              </button>

              <button
                onClick={() => toggleWishlist(product.id)}
                className="w-full py-2 rounded-full border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition flex items-center justify-center gap-1.5"
              >
                <Heart
                  className={`w-4 h-4 ${
                    wishlisted ? 'fill-rose-500 text-rose-500' : 'text-slate-500'
                  }`}
                />
                {wishlisted ? t('removeFromWishlist') : t('addToWishlist')}
              </button>
            </div>

            {/* Guarantees */}
            <div className="border-t border-slate-200 pt-3 space-y-2 text-[11px] text-slate-600">
              <div className="flex justify-between">
                <span className="text-slate-400">{t('soldBy')}</span>
                <span className="font-semibold text-[#007185]">{product.seller}</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#067D62] shrink-0" />
                <span>{t('secureTransaction')}</span>
              </div>
              <div className="flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-[#007185] shrink-0" />
                <span>{t('returnPolicy')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Frequently Bought Together */}
      {bundleProducts.length > 0 && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 mt-6">
          <div className="rounded-xl border border-slate-200 bg-[#FBFBFB] p-5">
            <h2 className="text-base sm:text-lg font-extrabold text-[#0F1111] mb-4">
              {t('frequentlyBought')}
            </h2>
            <div className="flex flex-col md:flex-row items-center gap-5">
              <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-center">
                {[product, ...bundleProducts].map((item, idx) => (
                  <React.Fragment key={item.id}>
                    {idx > 0 && <Plus className="w-5 h-5 text-slate-400 shrink-0" />}
                    <button
                      onClick={() => openProduct(item.id)}
                      className="w-24 sm:w-28 h-24 sm:h-28 bg-white rounded-lg border border-slate-200 p-2 hover:border-[#FF9900] transition"
                    >
                      <img
                        src={item.images[0]}
                        alt={localize(item.title)}
                        className="w-full h-full object-contain"
                      />
                    </button>
                  </React.Fragment>
                ))}
              </div>
              <div className="md:ms-auto text-center md:text-start">
                <div className="text-xs text-slate-500">{t('bundleTotal')}</div>
                <div className="text-xl font-extrabold text-[#B12704] tabular-nums mb-2">
                  {formatPrice(bundleTotal)}
                </div>
                <button
                  onClick={() => {
                    addToCart(product, 1, selectedVariants, false);
                    bundleProducts.forEach((b) => addToCart(b, 1, {}, false));
                  }}
                  className="px-5 py-2 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-xs font-bold text-[#0F1111] shadow-xs transition"
                >
                  {t('addBundle')}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Customer Reviews Section */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 mt-10 pt-8 border-t border-slate-200">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Ratings Breakdown */}
          <div className="lg:col-span-4 space-y-4">
            <h2 className="text-xl font-extrabold text-[#0F1111]">{t('customerReviews')}</h2>
            <div className="flex items-center gap-2">
              <RatingStars rating={product.rating} size="md" />
              <span className="text-base font-bold">{t('outOf5', { rating: product.rating.toFixed(1) })}</span>
            </div>
            <div className="text-xs text-slate-500">
              {t('globalRatings', { count: (product.reviewCount + productReviews.length).toLocaleString() })}
            </div>

            <div className="space-y-2 pt-2">
              {histogram.map((row) => (
                <button
                  key={row.star}
                  onClick={() => setRatingFilter((prev) => (prev === row.star ? 0 : row.star))}
                  className={`w-full flex items-center gap-2.5 text-xs hover:opacity-90 transition ${
                    ratingFilter === row.star ? 'font-bold text-[#C7511F]' : 'text-[#007185]'
                  }`}
                >
                  <span className="w-14 text-start">{row.star === 1 ? t('star', { n: 1 }) : t('stars', { n: row.star })}</span>
                  <div className="flex-1 h-4 bg-slate-100 rounded-xs overflow-hidden border border-slate-200">
                    <div
                      className="h-full bg-[#FFA41C]"
                      style={{ width: `${Math.min(100, row.pct)}%` }}
                    />
                  </div>
                  <span className="w-9 text-end tabular-nums">{Math.min(99, row.pct)}%</span>
                </button>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-200">
              <button
                onClick={() => setShowReviewForm((v) => !v)}
                className="w-full py-2.5 rounded-full border border-slate-300 hover:bg-slate-50 text-xs font-bold text-[#0F1111] transition"
              >
                {t('writeReview')}
              </button>
            </div>
          </div>

          {/* Reviews List + Form */}
          <div className="lg:col-span-8 space-y-5">
            {showReviewForm && (
              <form
                onSubmit={handleSubmitReview}
                className="rounded-xl border border-amber-300 bg-amber-50/40 p-4 sm:p-5 space-y-3 animate-fade-in"
              >
                <h3 className="font-bold text-sm text-[#0F1111]">{t('writeReview')}</h3>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => setRevRating(s)}
                      className="p-0.5"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          s <= revRating ? 'fill-[#FFA41C] text-[#E47911]' : 'fill-white text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={revAuthor}
                  onChange={(e) => setRevAuthor(e.target.value)}
                  placeholder={t('yourName')}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
                <input
                  type="text"
                  required
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  placeholder={t('reviewTitle')}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
                <textarea
                  required
                  rows={3}
                  value={revBody}
                  onChange={(e) => setRevBody(e.target.value)}
                  placeholder={t('reviewBody')}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#FF9900]"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-xs font-bold text-[#0F1111]"
                  >
                    {t('submitReview')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowReviewForm(false)}
                    className="px-4 py-2 rounded-full border border-slate-300 bg-white text-xs font-medium"
                  >
                    {t('back')}
                  </button>
                </div>
              </form>
            )}

            {filteredReviews.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                {t('noReviewsFilter')}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredReviews.map((rev) => (
                  <article key={rev.id} className="border-b border-slate-200 pb-4 last:border-b-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-7 h-7 rounded-full bg-[#232F3E] text-white text-xs font-bold flex items-center justify-center">
                        {rev.author.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="text-xs font-bold text-[#0F1111]">{rev.author}</span>
                      {rev.verified && (
                        <span className="text-[11px] font-semibold text-[#C7511F]">
                          {t('verifiedPurchase')}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                      <RatingStars rating={rev.rating} size="xs" />
                      <h4 className="text-sm font-bold text-[#0F1111]">{rev.title}</h4>
                    </div>
                    <div className="text-[11px] text-slate-400 mb-2">{formatDate(rev.date)}</div>
                    <p className="text-sm text-slate-700 leading-relaxed mb-2.5">{rev.comment}</p>
                    <button
                      onClick={() => markReviewHelpful(rev.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-slate-300 hover:bg-slate-50 text-xs text-slate-600 transition"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      {t('helpful', { count: rev.helpful })}
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related Products Shelf */}
      <div className="bg-[#EAEDED] pt-4 pb-6 mt-8">
        <ProductStrip
          title={t('relatedProducts')}
          products={relatedProducts}
          onSeeAll={() => openCategory(product.category)}
        />
      </div>
    </div>
  );
};
