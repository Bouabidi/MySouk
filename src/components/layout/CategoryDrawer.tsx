import React from 'react';
import { X, ChevronRight, ChevronLeft, User, Zap, Heart, Package, MapPin, Globe, Sun, Moon } from 'lucide-react';
import { CATEGORIES } from '../../data/categories';
import { useI18n, LANGUAGES, CURRENCIES } from '../../i18n/I18nContext';
import { useStore } from '../../store/StoreContext';
import { useTheme } from '../../theme/ThemeContext';

export const CategoryDrawer: React.FC = () => {
  const { language, setLanguage, currency, setCurrency, isRTL, t, localize } = useI18n();
  const { isDark, toggleDarkMode } = useTheme();
  const {
    isCategoryDrawerOpen,
    setCategoryDrawerOpen,
    openCategory,
    openDeals,
    navigate,
    user,
    setAuthModalOpen,
    setLocationModalOpen,
    selectedLocation,
  } = useStore();

  if (!isCategoryDrawerOpen) return null;

  const Chevron = isRTL ? ChevronLeft : ChevronRight;

  const closeAnd = (fn: () => void) => {
    setCategoryDrawerOpen(false);
    fn();
  };

  return (
    <div className="fixed inset-0 z-[80] flex">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
        onClick={() => setCategoryDrawerOpen(false)}
      />
      <aside className="relative w-[84vw] max-w-sm bg-white h-full shadow-2xl flex flex-col animate-slide-start z-10 overflow-hidden">
        {/* Drawer Header */}
        <div className="bg-[#232F3E] text-white px-5 py-4 flex items-center justify-between shrink-0">
          <button
            onClick={() => closeAnd(() => (user.isSignedIn ? navigate({ page: 'account', tab: 'orders' }) : setAuthModalOpen(true)))}
            className="flex items-center gap-2.5 text-start"
          >
            <span className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center">
              <User className="w-4 h-4" />
            </span>
            <span className="text-base font-bold">
              {user.isSignedIn ? t('hello', { name: user.name.split(' ')[0] }) : t('hello', { name: t('signIn') })}
            </span>
          </button>
          <button
            onClick={() => setCategoryDrawerOpen(false)}
            className="p-1.5 rounded-full hover:bg-white/15 transition"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-200 text-[#0F1111]">
          <section className="py-3">
            <h3 className="px-5 py-1.5 text-sm font-extrabold text-[#131921]">{t('trending')}</h3>
            <button
              onClick={() => closeAnd(openDeals)}
              className="w-full px-5 py-2.5 flex items-center justify-between hover:bg-amber-50 text-sm font-semibold text-[#C7511F]"
            >
              <span className="flex items-center gap-2.5">
                <Zap className="w-4 h-4 fill-current" />
                {t('todaysDeals')}
              </span>
              <Chevron className="w-4 h-4" />
            </button>
            <button
              onClick={() => closeAnd(() => openCategory('all'))}
              className="w-full px-5 py-2.5 flex items-center justify-between hover:bg-slate-100 text-sm"
            >
              <span>{t('bestSellers')}</span>
              <Chevron className="w-4 h-4 text-slate-400" />
            </button>
          </section>

          <section className="py-3">
            <h3 className="px-5 py-1.5 text-sm font-extrabold text-[#131921]">{t('shopByCategory')}</h3>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => closeAnd(() => openCategory(cat.id))}
                className="w-full px-5 py-2.5 flex items-center justify-between hover:bg-slate-100 text-sm transition"
              >
                <span className="flex items-center gap-3">
                  <img
                    src={cat.image}
                    alt={localize(cat.name)}
                    className="w-7 h-7 rounded object-contain bg-slate-50 p-0.5"
                  />
                  <span>{localize(cat.name)}</span>
                </span>
                <Chevron className="w-4 h-4 text-slate-400" />
              </button>
            ))}
          </section>

          <section className="py-3">
            <h3 className="px-5 py-1.5 text-sm font-extrabold text-[#131921]">{t('helpAndSettings')}</h3>
            <button
              onClick={() => closeAnd(() => navigate({ page: 'account', tab: 'orders' }))}
              className="w-full px-5 py-2.5 flex items-center gap-2.5 hover:bg-slate-100 text-sm"
            >
              <Package className="w-4 h-4 text-slate-500" />
              {t('yourOrders')}
            </button>
            <button
              onClick={() => closeAnd(() => navigate({ page: 'account', tab: 'wishlist' }))}
              className="w-full px-5 py-2.5 flex items-center gap-2.5 hover:bg-slate-100 text-sm"
            >
              <Heart className="w-4 h-4 text-slate-500" />
              {t('yourWishlist')}
            </button>
            <button
              onClick={() => closeAnd(() => setLocationModalOpen(true))}
              className="w-full px-5 py-2.5 flex items-center gap-2.5 hover:bg-slate-100 text-sm"
            >
              <MapPin className="w-4 h-4 text-slate-500" />
              {t('deliverTo')}: {selectedLocation.city}
            </button>

            <button
              onClick={toggleDarkMode}
              className="w-full px-5 py-2.5 flex items-center justify-between hover:bg-slate-100 text-sm font-medium"
            >
              <span className="flex items-center gap-2.5">
                {isDark ? <Sun className="w-4 h-4 text-[#FF9900]" /> : <Moon className="w-4 h-4 text-slate-500" />}
                {t('theme')}
              </span>
              <span className="text-xs font-bold text-[#007185]">
                {isDark ? t('themeDark') : t('themeLight')}
              </span>
            </button>

            <div className="px-5 pt-3 pb-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase mb-2">
                <Globe className="w-3.5 h-3.5" />
                {t('language')}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => setLanguage(l.code)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border transition flex items-center gap-1.5 ${
                      language === l.code
                        ? 'bg-[#131921] text-white border-[#131921]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span className={`text-[10px] font-extrabold px-1 rounded ${language === l.code ? 'bg-white/20 text-amber-300' : 'bg-slate-200 text-slate-600'}`}>
                      {l.label}
                    </span>
                    <span className="truncate">{l.nativeName}</span>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {CURRENCIES.map((c) => (
                  <button
                    key={c.code}
                    onClick={() => setCurrency(c.code)}
                    className={`px-2 py-1 rounded text-[11px] font-bold border transition ${
                      currency === c.code
                        ? 'bg-[#FF9900] text-[#131921] border-[#E47911]'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {c.code}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
};
