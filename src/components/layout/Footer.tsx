import React from 'react';
import { Globe, ShieldCheck, CreditCard } from 'lucide-react';
import { Logo } from '../common/Logo';
import { useI18n, LANGUAGES, CURRENCIES } from '../../i18n/I18nContext';
import { useStore } from '../../store/StoreContext';

export const Footer: React.FC = () => {
  const { language, setLanguage, currency, setCurrency, t } = useI18n();
  const { openCategory, openDeals, navigate, apiStatus } = useStore();

  return (
    <footer className="mt-12 text-slate-200">
      {/* Back to top */}
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="w-full py-3.5 bg-[#37475A] hover:bg-[#485769] text-white text-sm font-medium transition"
      >
        {t('backToTop')}
      </button>

      {/* Main Links */}
      <div className="bg-[#232F3E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <h4 className="font-bold text-white text-sm mb-3">{t('footerGetToKnow')}</h4>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><button onClick={() => navigate({ page: 'home' })} className="hover:underline">{t('footerAbout')}</button></li>
              <li><button onClick={openDeals} className="hover:underline">{t('todaysDeals')}</button></li>
              <li><button onClick={() => openCategory('electronics')} className="hover:underline">{t('footerPress')}</button></li>
              <li><button onClick={() => openCategory('home')} className="hover:underline">{t('footerSustainability')}</button></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white text-sm mb-3">{t('footerMakeMoney')}</h4>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><button onClick={() => openCategory('all')} className="hover:underline">{t('footerSellProducts')}</button></li>
              <li><button onClick={() => openCategory('fashion')} className="hover:underline">{t('footerAffiliates')}</button></li>
              <li><button onClick={() => openCategory('beauty')} className="hover:underline">{t('footerAdvertise')}</button></li>
              <li><button onClick={() => openCategory('sports')} className="hover:underline">{t('footerLogistics')}</button></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white text-sm mb-3">{t('footerPayment')}</h4>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><button onClick={() => navigate({ page: 'cart' })} className="hover:underline">{t('footerBusinessCard')}</button></li>
              <li><button onClick={openDeals} className="hover:underline">{t('footerShopPoints')}</button></li>
              <li><button onClick={() => navigate({ page: 'checkout' })} className="hover:underline">{t('footerWallet')}</button></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white text-sm mb-3">{t('footerHelp')}</h4>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><button onClick={() => navigate({ page: 'account', tab: 'orders' })} className="hover:underline">{t('footerTrack')}</button></li>
              <li><button onClick={() => navigate({ page: 'account', tab: 'orders' })} className="hover:underline">{t('footerReturns')}</button></li>
              <li><button onClick={() => navigate({ page: 'account', tab: 'addresses' })} className="hover:underline">{t('footerShippingRates')}</button></li>
              <li><button onClick={() => navigate({ page: 'account', tab: 'settings' })} className="hover:underline">{t('footerSupport')}</button></li>
            </ul>
          </div>
        </div>

        {/* Regional Controls Bar */}
        <div className="border-t border-white/10 py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
            <button onClick={() => navigate({ page: 'home' })}>
              <Logo variant="light" size="md" />
            </button>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <div className="inline-flex items-center gap-2 border border-slate-500 rounded-md px-3 py-1.5 text-xs bg-white/5">
                <Globe className="w-3.5 h-3.5 text-slate-300" />
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as typeof language)}
                  className="bg-transparent text-white outline-none cursor-pointer"
                  aria-label={t('language')}
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code} className="text-[#0F1111]">
                      {l.label} — {l.nativeName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-flex items-center gap-2 border border-slate-500 rounded-md px-3 py-1.5 text-xs bg-white/5">
                <CreditCard className="w-3.5 h-3.5 text-slate-300" />
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as typeof currency)}
                  className="bg-transparent text-white outline-none cursor-pointer"
                  aria-label={t('currency')}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code} className="text-[#0F1111]">
                      {c.code} — {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                SSL 256-Bit
              </div>

              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border ${
                  apiStatus === 'online'
                    ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                    : 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    apiStatus === 'online' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                  }`}
                />
                {apiStatus === 'online' ? t('apiOnline') : t('apiOffline')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="bg-[#131921] py-5 px-4 text-center">
        <div className="flex flex-wrap items-center justify-center gap-5 text-[11px] text-slate-400 mb-2">
          <span>{t('conditions')}</span>
          <span>{t('privacy')}</span>
          <span>{t('cookies')}</span>
        </div>
        <p className="text-xs text-slate-400">{t('copyright')}</p>
      </div>
    </footer>
  );
};
