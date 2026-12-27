import React from 'react';
import { Truck, ShieldCheck, RotateCcw, Globe2 } from 'lucide-react';
import { HeroCarousel } from './HeroCarousel';
import { CategoryCards } from './CategoryCards';
import { DealsSection } from './DealsSection';
import { ProductStrip } from './ProductStrip';
import { useI18n } from '../../i18n/I18nContext';
import { useStore } from '../../store/StoreContext';

export const HomeView: React.FC = () => {
  const { t } = useI18n();
  const { products, recentlyViewed, openCategory } = useStore();

  const bestSellers = products.filter((p) => p.badges?.includes('bestseller'));
  const topRated = [...products].sort((a, b) => b.rating - a.rating).slice(0, 10);
  const techPicks = products.filter((p) =>
    ['smartphones', 'electronics', 'audio'].includes(p.category)
  );
  const styleAndHome = products.filter((p) =>
    ['fashion', 'watches', 'beauty', 'home'].includes(p.category)
  );
  const recentProducts = recentlyViewed
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const trustPillars = [
    { icon: Truck, label: t('freeShippingBanner') },
    { icon: Globe2, label: t('globalDeliveryBanner') },
    { icon: ShieldCheck, label: t('secureCheckoutBanner') },
    { icon: RotateCcw, label: t('easyReturnsBanner') },
  ];

  return (
    <div className="pb-4">
      <HeroCarousel />
      <CategoryCards />
      <DealsSection />

      <ProductStrip
        title={t('bestSellersTitle')}
        products={bestSellers}
        onSeeAll={() => openCategory('all')}
      />

      {/* Mid-page Editorial Value Strip */}
      <section className="max-w-[1520px] mx-auto px-3 sm:px-5 mt-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {trustPillars.map(({ icon: Icon, label }, idx) => (
            <div
              key={idx}
              className="bg-white rounded-lg border border-slate-200/80 px-4 py-3.5 flex items-center gap-3 shadow-xs"
            >
              <span className="w-10 h-10 rounded-full bg-amber-50 border border-amber-200/70 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 text-[#E47911]" />
              </span>
              <span className="text-xs sm:text-sm font-semibold text-[#0F1111] leading-snug">
                {label}
              </span>
            </div>
          ))}
        </div>
      </section>

      <ProductStrip
        title={t('electronicsPicks')}
        products={techPicks}
        onSeeAll={() => openCategory('electronics')}
      />

      <ProductStrip
        title={t('homeAndBeauty')}
        products={styleAndHome}
        onSeeAll={() => openCategory('fashion')}
      />

      <ProductStrip
        title={t('topRatedTitle')}
        products={topRated}
        onSeeAll={() => openCategory('all')}
      />

      {recentProducts.length > 0 && (
        <ProductStrip title={t('recentlyViewed')} products={recentProducts} />
      )}
    </div>
  );
};
