import React from 'react';
import { useI18n } from '../../i18n/I18nContext';
import { useStore } from '../../store/StoreContext';
import { CATEGORIES } from '../../data/categories';

export const CategoryCards: React.FC = () => {
  const { t, localize } = useI18n();
  const { products, openCategory, openProduct } = useStore();

  const showcases = [
    {
      id: 'sc-tech',
      category: 'electronics',
      title: {
        en: 'Tech & Computing Essentials',
        ar: 'أساسيات التقنية والحواسيب',
        fr: 'Essentiels High-Tech',
        de: 'Technik & Computer-Highlights',
      },
      items: products.filter((p) => p.category === 'electronics' || p.category === 'smartphones').slice(0, 4),
    },
    {
      id: 'sc-audio',
      category: 'audio',
      title: {
        en: 'Audio & Smart Wearables',
        ar: 'الصوتيات والساعات الذكية',
        fr: 'Audio & Montres connectées',
        de: 'Audio & Smartwatches',
      },
      items: products.filter((p) => p.category === 'audio').slice(0, 4),
    },
    {
      id: 'sc-fashion',
      category: 'fashion',
      title: {
        en: 'Sneakers, Bags & Everyday Style',
        ar: 'الأحذية والحقائب والأناقة اليومية',
        fr: 'Baskets, Sacs & Style',
        de: 'Sneaker, Taschen & Mode',
      },
      items: products.filter((p) => p.category === 'fashion').slice(0, 4),
    },
    {
      id: 'sc-home',
      category: 'home',
      title: {
        en: 'Refresh Your Home & Kitchen',
        ar: 'جدد منزلك ومطبخك',
        fr: 'Maison & Cuisine modernes',
        de: 'Haus & Küche neu entdecken',
      },
      items: products.filter((p) => p.category === 'home').slice(0, 4),
    },
  ];

  return (
    <section className="relative z-20 max-w-[1520px] mx-auto px-3 sm:px-5 -mt-12 sm:-mt-16">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {showcases.map((card) => (
          <div
            key={card.id}
            className="bg-white rounded-lg p-4 shadow-sm hover:shadow-md transition flex flex-col border border-slate-200/70"
          >
            <h2 className="text-base sm:text-lg font-extrabold text-[#0F1111] mb-3 leading-snug">
              {localize(card.title)}
            </h2>
            <div className="grid grid-cols-2 gap-2.5 flex-1">
              {card.items.map((prod) => (
                <button
                  key={prod.id}
                  onClick={() => openProduct(prod.id)}
                  className="group text-start flex flex-col"
                >
                  <div className="aspect-square bg-[#F7F8F8] product-img-pad rounded-md p-2 flex items-center justify-center overflow-hidden">
                    <img
                      src={prod.images[0]}
                      alt={localize(prod.title)}
                      loading="lazy"
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <span className="mt-1 text-[11px] font-medium text-slate-700 group-hover:text-[#C7511F] line-clamp-1">
                    {localize(prod.title).split('—')[0].trim()}
                  </span>
                </button>
              ))}
            </div>
            <button
              onClick={() => openCategory(card.category)}
              className="mt-3 text-xs font-semibold text-[#007185] hover:text-[#C7511F] hover:underline self-start"
            >
              {t('seeMore')}
            </button>
          </div>
        ))}
      </div>

      {/* Circular Department Quick Strip */}
      <div className="mt-5 bg-white rounded-lg border border-slate-200/70 p-4 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm sm:text-base font-extrabold text-[#0F1111]">
            {t('topPicksByCategory')}
          </h2>
          <button
            onClick={() => openCategory('all')}
            className="text-xs font-semibold text-[#007185] hover:text-[#C7511F] hover:underline"
          >
            {t('seeAll')}
          </button>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => openCategory(cat.id)}
              className="group flex flex-col items-center gap-2 text-center"
            >
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#F7F8F8] product-img-pad border border-slate-200 group-hover:border-[#FF9900] group-hover:shadow-md p-2.5 flex items-center justify-center transition-all overflow-hidden">
                <img
                  src={cat.image}
                  alt={localize(cat.name)}
                  loading="lazy"
                  className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-300"
                />
              </div>
              <span className="text-[11px] sm:text-xs font-semibold text-slate-800 group-hover:text-[#C7511F] leading-tight line-clamp-2">
                {localize(cat.name)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
