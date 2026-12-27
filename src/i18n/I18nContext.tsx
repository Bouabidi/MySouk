import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import { Currency, Language, LocalizedText } from '../types';
import { translations, TranslationKey } from './translations';

export const LANGUAGES: { code: Language; label: string; nativeName: string; flag: string; dir: 'ltr' | 'rtl' }[] = [
  { code: 'en', label: 'EN', nativeName: 'English', flag: '🇬🇧', dir: 'ltr' },
  { code: 'ar', label: 'AR', nativeName: 'العربية', flag: '🇦🇪', dir: 'rtl' },
  { code: 'fr', label: 'FR', nativeName: 'Français', flag: '🇫🇷', dir: 'ltr' },
  { code: 'de', label: 'DE', nativeName: 'Deutsch', flag: '🇩🇪', dir: 'ltr' },
];

export const CURRENCIES: { code: Currency; symbol: string; rate: number; label: string }[] = [
  { code: 'USD', symbol: '$', rate: 1, label: 'US Dollar' },
  { code: 'EUR', symbol: '€', rate: 0.92, label: 'Euro' },
  { code: 'AED', symbol: 'AED', rate: 3.67, label: 'UAE Dirham' },
  { code: 'GBP', symbol: '£', rate: 0.79, label: 'British Pound' },
];

const LOCALE_MAP: Record<Language, string> = {
  en: 'en-US',
  ar: 'ar-AE',
  fr: 'fr-FR',
  de: 'de-DE',
};

interface I18nContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  currency: Currency;
  setCurrency: (curr: Currency) => void;
  isRTL: boolean;
  dir: 'ltr' | 'rtl';
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  localize: (text: LocalizedText) => string;
  formatPrice: (usdAmount: number) => string;
  formatDate: (iso: string) => string;
  convertPrice: (usdAmount: number) => number;
  currencySymbol: string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const STORAGE_LANG_KEY = 'mysouk_lang';
const STORAGE_CURR_KEY = 'mysouk_currency';

function detectInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    if (saved === 'en' || saved === 'ar' || saved === 'fr' || saved === 'de') {
      return saved;
    }
    const browserLang = navigator.language.slice(0, 2).toLowerCase();
    if (browserLang === 'ar' || browserLang === 'fr' || browserLang === 'de') {
      return browserLang;
    }
  } catch {
    // ignore storage errors
  }
  return 'en';
}

function detectInitialCurrency(): Currency {
  try {
    const saved = localStorage.getItem(STORAGE_CURR_KEY);
    if (saved === 'USD' || saved === 'EUR' || saved === 'AED' || saved === 'GBP') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'USD';
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(detectInitialLanguage);
  const [currency, setCurrencyState] = useState<Currency>(detectInitialCurrency);

  const dir: 'ltr' | 'rtl' = language === 'ar' ? 'rtl' : 'ltr';
  const isRTL = dir === 'rtl';

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
    try {
      localStorage.setItem(STORAGE_LANG_KEY, language);
    } catch {
      // ignore
    }
  }, [language, dir]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CURR_KEY, currency);
    } catch {
      // ignore
    }
  }, [currency]);

  const setLanguage = useCallback((lang: Language) => setLanguageState(lang), []);
  const setCurrency = useCallback((curr: Currency) => setCurrencyState(curr), []);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      const dict = translations[language] ?? translations.en;
      let str = dict[key] ?? translations.en[key] ?? key;
      if (vars) {
        Object.entries(vars).forEach(([k, v]) => {
          str = str.replaceAll(`{${k}}`, String(v));
        });
      }
      return str;
    },
    [language]
  );

  const localize = useCallback(
    (text: LocalizedText) => text[language] || text.en,
    [language]
  );

  const currencyMeta = useMemo(
    () => CURRENCIES.find((c) => c.code === currency) ?? CURRENCIES[0],
    [currency]
  );

  const convertPrice = useCallback(
    (usdAmount: number) => Math.round(usdAmount * currencyMeta.rate * 100) / 100,
    [currencyMeta.rate]
  );

  const formatPrice = useCallback(
    (usdAmount: number) => {
      const converted = usdAmount * currencyMeta.rate;
      try {
        return new Intl.NumberFormat(LOCALE_MAP[language], {
          style: 'currency',
          currency: currencyMeta.code,
          minimumFractionDigits: converted % 1 === 0 ? 0 : 2,
          maximumFractionDigits: 2,
        }).format(converted);
      } catch {
        return `${currencyMeta.symbol}${converted.toFixed(2)}`;
      }
    },
    [language, currencyMeta]
  );

  const formatDate = useCallback(
    (iso: string) => {
      try {
        return new Intl.DateTimeFormat(LOCALE_MAP[language], {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }).format(new Date(iso));
      } catch {
        return iso.slice(0, 10);
      }
    },
    [language]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      setLanguage,
      currency,
      setCurrency,
      isRTL,
      dir,
      t,
      localize,
      formatPrice,
      formatDate,
      convertPrice,
      currencySymbol: currencyMeta.symbol,
    }),
    [language, setLanguage, currency, setCurrency, isRTL, dir, t, localize, formatPrice, formatDate, convertPrice, currencyMeta.symbol]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
