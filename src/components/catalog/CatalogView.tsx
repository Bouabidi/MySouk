import React, { useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  X,
  LayoutGrid,
  List,
  Star,
  Zap,
  RotateCcw,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useStore } from '../../store/StoreContext';
import { CATEGORIES } from '../../data/categories';
import { ProductCard } from '../product/ProductCard';
import { SortOption } from '../../types';

interface CatalogViewProps {
  isDealsMode?: boolean;
}

export const CatalogView: React.FC<CatalogViewProps> = ({ isDealsMode = false }) => {
  const { t, localize } = useI18n();
  const { products, filters, setFilters, resetFilters } = useStore();

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const availableBrands = useMemo(() => {
    const scope =
      filters.category === 'all'
        ? products
        : products.filter((p) => p.category === filters.category);
    return Array.from(new Set(scope.map((p) => p.brand))).sort();
  }, [products, filters.category]);

  const filteredProducts = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const list = products.filter((p) => {
      if ((isDealsMode || filters.dealsOnly) && !p.badges?.includes('deal') && !(p.originalPrice && p.originalPrice > p.price)) {
        return false;
      }
      if (filters.category !== 'all' && p.category !== filters.category) return false;
      if (q) {
        const hay = `${p.brand} ${p.title.en} ${p.title.ar} ${p.title.fr} ${p.title.de} ${p.description.en} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (p.price < filters.minPrice || p.price > filters.maxPrice) return false;
      if (p.rating < filters.minRating) return false;
      if (filters.fastDeliveryOnly && !p.isFastDelivery) return false;
      if (filters.inStockOnly && p.stock <= 0) return false;
      if (filters.brands.length > 0 && !filters.brands.includes(p.brand)) return false;
      return true;
    });

    const sorted = [...list];
    switch (filters.sort) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        sorted.sort((a, b) => b.rating - a.rating);
        break;
      case 'newest':
        sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
      case 'reviews':
        sorted.sort((a, b) => b.reviewCount - a.reviewCount);
        break;
      default:
        sorted.sort((a, b) => {
          const scoreA = (a.badges?.includes('bestseller') ? 2 : 0) + (a.badges?.includes('choice') ? 1 : 0);
          const scoreB = (b.badges?.includes('bestseller') ? 2 : 0) + (b.badges?.includes('choice') ? 1 : 0);
          return scoreB - scoreA || b.reviewCount - a.reviewCount;
        });
    }
    return sorted;
  }, [products, filters, isDealsMode]);

  const toggleBrand = (brand: string) => {
    setFilters((prev) => ({
      ...prev,
      brands: prev.brands.includes(brand)
        ? prev.brands.filter((b) => b !== brand)
        : [...prev.brands, brand],
    }));
  };

  const pricePresets = [
    { label: t('under25'), min: 0, max: 25 },
    { label: t('from25to100'), min: 25, max: 100 },
    { label: t('from100to300'), min: 100, max: 300 },
    { label: t('over300'), min: 300, max: 5000 },
  ];

  const hasActiveFilters =
    filters.category !== 'all' ||
    filters.minPrice > 0 ||
    filters.maxPrice < 5000 ||
    filters.minRating > 0 ||
    filters.fastDeliveryOnly ||
    filters.inStockOnly ||
    filters.brands.length > 0 ||
    (filters.dealsOnly && !isDealsMode);

  const filterPanel = (
    <div className="space-y-6 text-sm">
      {/* Category */}
      <div>
        <h3 className="font-extrabold text-[#0F1111] mb-2">{t('category')}</h3>
        <ul className="space-y-1">
          <li>
            <button
              onClick={() => setFilters((p) => ({ ...p, category: 'all', brands: [] }))}
              className={`w-full text-start px-2 py-1.5 rounded text-xs transition ${
                filters.category === 'all'
                  ? 'bg-amber-50 text-[#C7511F] font-bold'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {t('allDepartments')}
            </button>
          </li>
          {CATEGORIES.map((cat) => (
            <li key={cat.id}>
              <button
                onClick={() => setFilters((p) => ({ ...p, category: cat.id, brands: [] }))}
                className={`w-full text-start px-2 py-1.5 rounded text-xs transition ${
                  filters.category === cat.id
                    ? 'bg-amber-50 text-[#C7511F] font-bold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {localize(cat.name)}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Price Range */}
      <div className="border-t border-slate-200 pt-4">
        <h3 className="font-extrabold text-[#0F1111] mb-2">{t('priceRange')}</h3>
        <div className="space-y-1">
          {pricePresets.map((preset) => {
            const active = filters.minPrice === preset.min && filters.maxPrice === preset.max;
            return (
              <button
                key={preset.label}
                onClick={() =>
                  setFilters((p) => ({
                    ...p,
                    minPrice: active ? 0 : preset.min,
                    maxPrice: active ? 5000 : preset.max,
                  }))
                }
                className={`w-full text-start px-2 py-1.5 rounded text-xs transition ${
                  active
                    ? 'bg-amber-50 text-[#C7511F] font-bold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Customer Rating */}
      <div className="border-t border-slate-200 pt-4">
        <h3 className="font-extrabold text-[#0F1111] mb-2">{t('customerRating')}</h3>
        <div className="space-y-1">
          {[4, 3, 2].map((minR) => (
            <button
              key={minR}
              onClick={() =>
                setFilters((p) => ({ ...p, minRating: p.minRating === minR ? 0 : minR }))
              }
              className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded text-xs transition ${
                filters.minRating === minR
                  ? 'bg-amber-50 text-[#C7511F] font-bold'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="inline-flex">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-3.5 h-3.5 ${
                      s <= minR ? 'fill-[#FFA41C] text-[#E47911]' : 'fill-slate-100 text-slate-300'
                    }`}
                  />
                ))}
              </span>
              <span>{t('andUp')}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Delivery & Availability */}
      <div className="border-t border-slate-200 pt-4 space-y-2.5">
        <h3 className="font-extrabold text-[#0F1111]">{t('deliveryOptions')}</h3>
        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={filters.fastDeliveryOnly}
            onChange={(e) => setFilters((p) => ({ ...p, fastDeliveryOnly: e.target.checked }))}
            className="rounded accent-[#FF9900]"
          />
          <Zap className="w-3.5 h-3.5 fill-[#FF9900] text-[#FF9900]" />
          <span className="font-semibold text-[#007185]">{t('fastDeliveryOnly')}</span>
        </label>
        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={filters.inStockOnly}
            onChange={(e) => setFilters((p) => ({ ...p, inStockOnly: e.target.checked }))}
            className="rounded accent-[#FF9900]"
          />
          <span>{t('inStockOnly')}</span>
        </label>
        {!isDealsMode && (
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.dealsOnly}
              onChange={(e) => setFilters((p) => ({ ...p, dealsOnly: e.target.checked }))}
              className="rounded accent-[#FF9900]"
            />
            <span className="font-semibold text-[#CC0C39]">{t('dealsOnly')}</span>
          </label>
        )}
      </div>

      {/* Brands */}
      {availableBrands.length > 0 && (
        <div className="border-t border-slate-200 pt-4">
          <h3 className="font-extrabold text-[#0F1111] mb-2">{t('brands')}</h3>
          <div className="space-y-1.5 max-h-52 overflow-y-auto pe-1">
            {availableBrands.map((brand) => (
              <label key={brand} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.brands.includes(brand)}
                  onChange={() => toggleBrand(brand)}
                  className="rounded accent-[#FF9900]"
                />
                <span>{brand}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {hasActiveFilters && (
        <button
          onClick={() => {
            resetFilters();
            if (isDealsMode) setFilters((p) => ({ ...p, dealsOnly: true }));
          }}
          className="w-full py-2 rounded-md border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {t('clearFilters')}
        </button>
      )}
    </div>
  );

  const activeCategoryObj = CATEGORIES.find((c) => c.id === filters.category);

  return (
    <div className="max-w-[1520px] mx-auto px-3 sm:px-5 py-4 sm:py-6 animate-fade-in">
      {/* Top Deals Hero Strip */}
      {isDealsMode && (
        <div className="mb-5 rounded-xl bg-gradient-to-r from-[#CC0C39] via-[#9E0B2D] to-[#131921] text-white p-5 sm:p-7 flex flex-wrap items-center justify-between gap-4 shadow-md">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFD814] text-[#131921] text-[10px] font-extrabold uppercase tracking-wider mb-2">
              <Zap className="w-3 h-3 fill-current" />
              {t('todaysDeals')}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold">{t('flashDeals')}</h1>
            <p className="text-xs sm:text-sm text-rose-100 mt-1 max-w-xl">{t('flashDealsSub')}</p>
          </div>
        </div>
      )}

      {/* Results Toolbar */}
      <div className="bg-white rounded-lg border border-slate-200 px-4 py-3 mb-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-slate-50 text-xs font-bold text-[#0F1111]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {t('filters')}
          </button>

          <p className="text-xs sm:text-sm text-slate-700 font-medium">
            {filters.query
              ? t('resultsForQuery', { count: filteredProducts.length, query: filters.query })
              : t('resultsFor', { count: filteredProducts.length })}
            {activeCategoryObj && (
              <span className="ms-1.5 font-bold text-[#C7511F]">
                • {localize(activeCategoryObj.name)}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 hidden sm:inline">{t('sortBy')}:</span>
            <select
              value={filters.sort}
              onChange={(e) => setFilters((p) => ({ ...p, sort: e.target.value as SortOption }))}
              className="rounded-md border border-slate-300 bg-[#F0F2F2] hover:bg-[#E3E6E6] px-2.5 py-1.5 text-xs font-semibold text-[#0F1111] outline-none cursor-pointer"
            >
              <option value="featured">{t('sortFeatured')}</option>
              <option value="price-asc">{t('sortPriceAsc')}</option>
              <option value="price-desc">{t('sortPriceDesc')}</option>
              <option value="rating">{t('sortRating')}</option>
              <option value="newest">{t('sortNewest')}</option>
              <option value="reviews">{t('sortReviews')}</option>
            </select>
          </div>

          <div className="hidden sm:inline-flex items-center rounded-md border border-slate-300 overflow-hidden bg-white">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 transition ${
                viewMode === 'grid' ? 'bg-[#131921] text-white' : 'text-slate-500 hover:bg-slate-100'
              }`}
              aria-label={t('gridView')}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 transition ${
                viewMode === 'list' ? 'bg-[#131921] text-white' : 'text-slate-500 hover:bg-slate-100'
              }`}
              aria-label={t('listView')}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Active Filter Chips */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {filters.category !== 'all' && activeCategoryObj && (
            <button
              onClick={() => setFilters((p) => ({ ...p, category: 'all' }))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#232F3E] text-white text-xs font-medium"
            >
              {localize(activeCategoryObj.name)}
              <X className="w-3 h-3" />
            </button>
          )}
          {filters.brands.map((brand) => (
            <button
              key={brand}
              onClick={() => toggleBrand(brand)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-[#131921] text-xs font-medium border border-amber-300"
            >
              {brand}
              <X className="w-3 h-3" />
            </button>
          ))}
          {filters.minRating > 0 && (
            <button
              onClick={() => setFilters((p) => ({ ...p, minRating: 0 }))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-[#131921] text-xs font-medium border border-amber-300"
            >
              {filters.minRating}★ {t('andUp')}
              <X className="w-3 h-3" />
            </button>
          )}
          {filters.fastDeliveryOnly && (
            <button
              onClick={() => setFilters((p) => ({ ...p, fastDeliveryOnly: false }))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-50 text-[#007185] text-xs font-semibold border border-cyan-200"
            >
              {t('fastDeliveryOnly')}
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Main Content Layout */}
      <div className="flex gap-5 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-60 xl:w-64 shrink-0 bg-white rounded-lg border border-slate-200 p-4 sticky top-[116px] shadow-xs">
          {filterPanel}
        </aside>

        {/* Results */}
        <div className="flex-1 min-w-0">
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center shadow-xs">
              <h2 className="text-lg font-bold text-[#0F1111] mb-2">{t('noProductsFound')}</h2>
              <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">{t('noProductsHint')}</p>
              <button
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-[#0F1111] text-sm font-bold transition"
              >
                {t('clearFilters')}
              </button>
            </div>
          ) : viewMode === 'list' ? (
            <div className="space-y-3">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  variant="list"
                  showDealProgress={isDealsMode}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  showDealProgress={isDealsMode}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-[80] lg:hidden flex">
          <div className="fixed inset-0 bg-black/55" onClick={() => setMobileFilterOpen(false)} />
          <div className="relative z-10 w-[82vw] max-w-xs bg-white h-full shadow-2xl flex flex-col animate-slide-start">
            <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between bg-[#232F3E] text-white">
              <span className="font-bold flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4" />
                {t('filters')}
              </span>
              <button onClick={() => setMobileFilterOpen(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">{filterPanel}</div>
            <div className="p-3 border-t border-slate-200 bg-white">
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="w-full py-2.5 rounded-full bg-[#FFD814] font-bold text-sm text-[#0F1111]"
              >
                {t('apply')} ({filteredProducts.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
