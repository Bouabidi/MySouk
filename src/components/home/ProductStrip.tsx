import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Product } from '../../types';
import { ProductCard } from '../product/ProductCard';
import { useI18n } from '../../i18n/I18nContext';

interface ProductStripProps {
  title: string;
  products: Product[];
  onSeeAll?: () => void;
}

export const ProductStrip: React.FC<ProductStripProps> = ({ title, products, onSeeAll }) => {
  const { isRTL, t } = useI18n();
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (products.length === 0) return null;

  const scrollByDir = (direction: 'start' | 'end') => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = el.clientWidth * 0.8;
    const delta = direction === 'end' ? (isRTL ? -distance : distance) : isRTL ? distance : -distance;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <section className="max-w-[1520px] mx-auto px-3 sm:px-5 mt-5">
      <div className="bg-white rounded-lg border border-slate-200/80 shadow-xs p-4 sm:p-5 relative group/strip">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-base sm:text-xl font-extrabold text-[#0F1111]">{title}</h2>
          {onSeeAll && (
            <button
              onClick={onSeeAll}
              className="text-xs sm:text-sm font-semibold text-[#007185] hover:text-[#C7511F] hover:underline whitespace-nowrap"
            >
              {t('seeAll')}
            </button>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => scrollByDir('start')}
            className="hidden md:flex absolute start-0 top-1/2 -translate-y-1/2 z-20 w-10 h-16 rounded-e-md bg-white/95 hover:bg-white shadow-lg border border-slate-200 items-center justify-center text-slate-700 opacity-0 group-hover/strip:opacity-100 transition"
            aria-label="Scroll previous"
          >
            {isRTL ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          </button>

          <div
            ref={scrollerRef}
            className="flex gap-3 sm:gap-4 overflow-x-auto shelf-scroll pb-2 snap-x snap-mandatory"
          >
            {products.map((product) => (
              <div
                key={product.id}
                className="w-[185px] sm:w-[225px] lg:w-[240px] shrink-0 snap-start"
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>

          <button
            onClick={() => scrollByDir('end')}
            className="hidden md:flex absolute end-0 top-1/2 -translate-y-1/2 z-20 w-10 h-16 rounded-s-md bg-white/95 hover:bg-white shadow-lg border border-slate-200 items-center justify-center text-slate-700 opacity-0 group-hover/strip:opacity-100 transition"
            aria-label="Scroll next"
          >
            {isRTL ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </section>
  );
};
