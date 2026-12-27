import React, { useEffect, useState } from 'react';
import { Zap, Clock, ChevronRight, ChevronLeft } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useStore } from '../../store/StoreContext';
import { ProductCard } from '../product/ProductCard';

export const DealsSection: React.FC = () => {
  const { isRTL, t } = useI18n();
  const { products, openDeals } = useStore();

  const [secondsLeft, setSecondsLeft] = useState(5 * 3600 + 42 * 60 + 18);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 8 * 3600));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const hours = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const mins = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const dealProducts = products.filter((p) => p.badges?.includes('deal'));

  return (
    <section className="max-w-[1520px] mx-auto px-3 sm:px-5 mt-5">
      <div className="bg-white rounded-lg border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Header Bar */}
        <div className="bg-gradient-to-r from-[#131921] via-[#232F3E] to-[#131921] text-white px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-[#CC0C39] flex items-center justify-center shadow shrink-0">
              <Zap className="w-5 h-5 fill-white text-white" />
            </span>
            <div>
              <h2 className="text-base sm:text-xl font-extrabold leading-tight">
                {t('flashDeals')}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5">
                {t('flashDealsSub')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Clock className="w-4 h-4 text-[#FF9900]" />
              <span className="text-slate-300 hidden sm:inline">{t('dealsEndsIn')}</span>
              <span
                className="inline-flex items-center gap-1 font-mono text-sm font-bold"
                dir="ltr"
              >
                <span className="px-1.5 py-0.5 rounded bg-[#CC0C39] text-white">{hours}</span>:
                <span className="px-1.5 py-0.5 rounded bg-[#CC0C39] text-white">{mins}</span>:
                <span className="px-1.5 py-0.5 rounded bg-[#CC0C39] text-white">{secs}</span>
              </span>
            </div>

            <button
              onClick={openDeals}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-[#FFBA4D] hover:text-white transition"
            >
              {t('exploreDeals')}
              {isRTL ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Product Grid / Shelf */}
        <div className="p-4 sm:p-5">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
            {dealProducts.slice(0, 5).map((product) => (
              <ProductCard key={product.id} product={product} showDealProgress />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
