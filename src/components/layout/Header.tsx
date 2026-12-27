import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MapPin,
  Search,
  ShoppingCart,
  Menu,
  ChevronDown,
  Globe,
  Heart,
  Package,
  User,
  LogOut,
  Zap,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { Logo } from '../common/Logo';
import { useI18n, LANGUAGES, CURRENCIES } from '../../i18n/I18nContext';
import { useStore } from '../../store/StoreContext';
import { useTheme } from '../../theme/ThemeContext';
import { CATEGORIES } from '../../data/categories';

export const Header: React.FC = () => {
  const { language, setLanguage, currency, setCurrency, t, localize, formatPrice } = useI18n();
  const { isDark, toggleDarkMode } = useTheme();
  const {
    products,
    goHome,
    openCategory,
    openSearch,
    openDeals,
    openProduct,
    navigate,
    cartCount,
    cartSubtotal,
    cartBadgePop,
    wishlist,
    selectedLocation,
    setLocationModalOpen,
    setCartDrawerOpen,
    setCategoryDrawerOpen,
    setAuthModalOpen,
    user,
    signOut,
    filters,
  } = useStore();

  const [searchInput, setSearchInput] = useState(filters.query);
  const [searchCategory, setSearchCategory] = useState('all');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSearchInput(filters.query);
  }, [filters.query]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setShowLangMenu(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setShowAccountMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const suggestions = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => {
        if (searchCategory !== 'all' && p.category !== searchCategory) return false;
        const hay = `${p.brand} ${p.title.en} ${p.title.ar} ${p.title.fr} ${p.title.de} ${p.category}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6);
  }, [searchInput, searchCategory, products]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    openSearch(searchInput, searchCategory);
  };

  const activeLang = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0];

  const renderSearchBar = (compact = false) => (
    <form
      onSubmit={handleSearchSubmit}
      className="flex w-full items-stretch rounded-md overflow-hidden bg-white ring-0 focus-within:ring-2 focus-within:ring-[#FF9900] shadow-xs"
    >
      {!compact && (
        <select
          value={searchCategory}
          onChange={(e) => setSearchCategory(e.target.value)}
          aria-label={t('category')}
          className="hidden sm:block bg-[#F3F3F3] hover:bg-[#E7E9EC] text-[#333] text-xs font-medium px-2.5 border-e border-slate-300 outline-none cursor-pointer shrink-0 whitespace-nowrap max-w-[140px] truncate"
        >
          <option value="all">{t('allCategories')}</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {localize(c.name)}
            </option>
          ))}
        </select>
      )}
      <div className="relative flex-1 flex items-center">
        <input
          type="text"
          value={searchInput}
          onChange={(e) => {
            setSearchInput(e.target.value);
            setShowSuggestions(true);
          }}
          onFocus={() => setShowSuggestions(true)}
          placeholder={t('searchPlaceholder')}
          className="w-full h-10 px-3 text-sm text-[#0F1111] placeholder:text-slate-400 outline-none bg-transparent"
        />
        {searchInput && (
          <button
            type="button"
            onClick={() => setSearchInput('')}
            className="p-1.5 text-slate-400 hover:text-slate-700"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <button
        type="submit"
        className="bg-[#FEBD69] hover:bg-[#F3A847] text-[#131921] px-4 flex items-center justify-center transition shrink-0"
        aria-label={t('search')}
      >
        <Search className="w-5 h-5" />
      </button>
    </form>
  );

  return (
    <header className="sticky top-0 z-50 w-full shadow-md">
      {/* Main Top Navigation Bar */}
      <div className="bg-[#131921] text-white">
        <div className="max-w-[1520px] mx-auto px-2 sm:px-4 h-16 flex items-center gap-2 sm:gap-3 lg:gap-4">
          {/* Mobile menu trigger */}
          <button
            onClick={() => setCategoryDrawerOpen(true)}
            className="lg:hidden p-2 rounded border border-transparent hover:border-white/60 transition"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Brand Logo */}
          <button
            onClick={goHome}
            className="px-1.5 py-1 rounded border border-transparent hover:border-white/60 transition shrink-0"
            aria-label="MySouk Home"
          >
            <Logo variant="light" size="md" />
          </button>

          {/* Deliver to Location */}
          <button
            onClick={() => setLocationModalOpen(true)}
            className="hidden xl:flex items-center gap-1.5 px-2 py-1.5 rounded border border-transparent hover:border-white/60 transition shrink-0 text-start"
          >
            <MapPin className="w-4 h-4 text-slate-200 mt-2 shrink-0" />
            <div className="leading-tight">
              <div className="text-[11px] text-slate-300">{t('deliverTo')}</div>
              <div className="text-xs font-bold text-white whitespace-nowrap">
                {selectedLocation.city}, {selectedLocation.country}
              </div>
            </div>
          </button>

          {/* Unified Desktop Search */}
          <div ref={searchRef} className="hidden md:block flex-1 max-w-3xl relative">
            {renderSearchBar(false)}
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-full mt-1 inset-x-0 bg-white rounded-md shadow-2xl border border-slate-200 overflow-hidden z-[60] text-[#0F1111]">
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setShowSuggestions(false);
                      openProduct(item.id);
                    }}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 hover:bg-amber-50/70 transition text-start border-b border-slate-100 last:border-b-0"
                  >
                    <img
                      src={item.images[0]}
                      alt={localize(item.title)}
                      className="w-10 h-10 object-contain rounded bg-slate-50 p-0.5 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium truncate">{localize(item.title)}</div>
                      <div className="text-xs text-slate-500">{item.brand}</div>
                    </div>
                    <span className="text-sm font-bold text-[#B12704] shrink-0 tabular-nums">
                      {formatPrice(item.price)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex-1 md:hidden" />

          {/* Dark / Light Mode Toggle */}
          <button
            onClick={toggleDarkMode}
            className="p-2 rounded border border-transparent hover:border-white/60 transition text-amber-300 hover:text-amber-200 shrink-0"
            aria-label={t('toggleDarkMode')}
            title={t('toggleDarkMode')}
          >
            {isDark ? <Sun className="w-4 h-4 sm:w-5 sm:h-5" /> : <Moon className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>

          {/* Language & Currency Switcher */}
          <div ref={langRef} className="relative shrink-0">
            <button
              onClick={() => setShowLangMenu((v) => !v)}
              className="flex items-center gap-1.5 px-2 py-2 rounded border border-transparent hover:border-white/60 transition text-xs font-bold whitespace-nowrap"
              aria-label={t('language')}
            >
              <Globe className="w-4 h-4 text-slate-300 shrink-0" />
              <span>{activeLang.label}</span>
              <span className="hidden lg:inline text-[10px] font-semibold text-amber-300">
                {currency}
              </span>
              <ChevronDown className="w-3 h-3 text-slate-300 shrink-0" />
            </button>

            {showLangMenu && (
              <div className="absolute end-0 top-full mt-1.5 w-60 bg-white text-[#0F1111] rounded-lg shadow-2xl border border-slate-200 p-3 z-[65] animate-fade-in">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
                  <Globe className="w-3.5 h-3.5 text-[#FF9900]" />
                  {t('language')}
                </div>
                <div className="space-y-1 mb-3">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        setLanguage(lang.code);
                        setShowLangMenu(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-sm transition ${
                        language === lang.code
                          ? 'bg-amber-50 text-[#C7511F] font-bold border border-amber-200'
                          : 'hover:bg-slate-100 text-slate-800'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="inline-flex items-center justify-center w-6 h-5 rounded bg-slate-100 text-[10px] font-extrabold text-slate-700 border border-slate-200">
                          {lang.label}
                        </span>
                        <span>{lang.nativeName}</span>
                      </span>
                      <span className="text-[10px] uppercase text-slate-400 font-semibold">
                        {lang.dir === 'rtl' ? 'RTL' : 'LTR'}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="border-t border-slate-200 pt-2.5">
                  <div className="text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
                    {t('currency')}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {CURRENCIES.map((curr) => (
                      <button
                        key={curr.code}
                        onClick={() => {
                          setCurrency(curr.code);
                          setShowLangMenu(false);
                        }}
                        className={`px-2 py-1.5 rounded text-xs font-semibold border transition ${
                          currency === curr.code
                            ? 'bg-[#131921] text-white border-[#131921]'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {curr.code} ({curr.symbol})
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Account & Lists */}
          <div ref={accountRef} className="relative hidden sm:block shrink-0">
            <button
              onClick={() => setShowAccountMenu((v) => !v)}
              className="flex flex-col items-start leading-tight px-2 py-1.5 rounded border border-transparent hover:border-white/60 transition text-start whitespace-nowrap"
            >
              <span className="text-[11px] text-slate-300 truncate max-w-[120px]">
                {user.isSignedIn ? t('hello', { name: user.name.split(' ')[0] }) : t('hello', { name: t('signIn') })}
              </span>
              <span className="text-xs font-bold text-white inline-flex items-center gap-0.5 whitespace-nowrap">
                <span>{t('accountAndLists')}</span>
                <ChevronDown className="w-3 h-3 text-slate-300 shrink-0" />
              </span>
            </button>

            {showAccountMenu && (
              <div className="absolute end-0 top-full mt-1.5 w-60 bg-white text-[#0F1111] rounded-lg shadow-2xl border border-slate-200 p-3 z-[65] animate-fade-in">
                {!user.isSignedIn ? (
                  <div className="pb-3 mb-2 border-b border-slate-200 text-center">
                    <button
                      onClick={() => {
                        setShowAccountMenu(false);
                        setAuthModalOpen(true);
                      }}
                      className="w-full py-2 rounded-md bg-[#FFD814] hover:bg-[#F7CA00] text-[#0F1111] text-xs font-bold shadow-xs transition"
                    >
                      {t('signIn')}
                    </button>
                    <p className="text-[11px] text-slate-500 mt-1.5">
                      {t('newCustomer')}{' '}
                      <button
                        onClick={() => {
                          setShowAccountMenu(false);
                          setAuthModalOpen(true);
                        }}
                        className="text-[#007185] hover:underline font-medium"
                      >
                        {t('startHere')}
                      </button>
                    </p>
                  </div>
                ) : (
                  <div className="pb-2.5 mb-2 border-b border-slate-200 flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#232F3E] text-white flex items-center justify-center text-xs font-bold shrink-0">
                      {user.name.slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{user.name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
                    </div>
                  </div>
                )}

                <div className="space-y-0.5 text-sm">
                  <button
                    onClick={() => {
                      setShowAccountMenu(false);
                      navigate({ page: 'account', tab: 'orders' });
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded hover:bg-slate-100 text-start"
                  >
                    <Package className="w-4 h-4 text-slate-500" />
                    {t('yourOrders')}
                  </button>
                  <button
                    onClick={() => {
                      setShowAccountMenu(false);
                      navigate({ page: 'account', tab: 'wishlist' });
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded hover:bg-slate-100 text-start"
                  >
                    <span className="flex items-center gap-2">
                      <Heart className="w-4 h-4 text-slate-500" />
                      {t('yourWishlist')}
                    </span>
                    <span className="text-xs font-bold text-[#C7511F]">{wishlist.length}</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowAccountMenu(false);
                      navigate({ page: 'account', tab: 'addresses' });
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded hover:bg-slate-100 text-start"
                  >
                    <MapPin className="w-4 h-4 text-slate-500" />
                    {t('savedAddresses')}
                  </button>
                  <button
                    onClick={() => {
                      setShowAccountMenu(false);
                      navigate({ page: 'account', tab: 'settings' });
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded hover:bg-slate-100 text-start"
                  >
                    <User className="w-4 h-4 text-slate-500" />
                    {t('preferences')}
                  </button>
                  {user.isSignedIn && (
                    <button
                      onClick={() => {
                        setShowAccountMenu(false);
                        signOut();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded hover:bg-red-50 text-red-600 text-start border-t border-slate-100 mt-1 pt-2"
                    >
                      <LogOut className="w-4 h-4" />
                      {t('signOut')}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Returns & Orders */}
          <button
            onClick={() => navigate({ page: 'account', tab: 'orders' })}
            className="hidden lg:flex flex-col items-start leading-tight px-2 py-1.5 rounded border border-transparent hover:border-white/60 transition shrink-0"
          >
            <span className="text-[11px] text-slate-300">{t('returns')}</span>
            <span className="text-xs font-bold text-white">{t('orders')}</span>
          </button>

          {/* Wishlist shortcut (mobile/tablet) */}
          <button
            onClick={() => navigate({ page: 'account', tab: 'wishlist' })}
            className="relative sm:hidden p-2 rounded border border-transparent hover:border-white/60 transition"
            aria-label={t('wishlist')}
          >
            <Heart className="w-5 h-5" />
            {wishlist.length > 0 && (
              <span className="absolute top-1 end-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF9900] text-[#131921] text-[10px] font-extrabold flex items-center justify-center">
                {wishlist.length}
              </span>
            )}
          </button>

          {/* Cart Button */}
          <button
            onClick={() => setCartDrawerOpen(true)}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded border border-transparent hover:border-white/60 transition shrink-0"
            aria-label={t('cart')}
          >
            <span className="relative inline-flex">
              <ShoppingCart className="w-6 h-6 text-white" />
              <span
                className={`absolute -top-2 -end-2 min-w-[20px] h-5 px-1 rounded-full bg-[#FF9900] text-[#131921] text-[11px] font-extrabold flex items-center justify-center shadow ${
                  cartBadgePop ? 'animate-badge-pop' : ''
                }`}
              >
                {cartCount}
              </span>
            </span>
            <div className="hidden md:flex flex-col items-start leading-tight ms-1 whitespace-nowrap">
              {cartSubtotal > 0 && (
                <span className="text-[10px] text-amber-300 font-semibold tabular-nums">
                  {formatPrice(cartSubtotal)}
                </span>
              )}
              <span className="text-xs font-bold text-white">{t('cart')}</span>
            </div>
          </button>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden px-3 pb-2.5">
          {renderSearchBar(true)}
        </div>
      </div>

      {/* Secondary Department Navigation Bar */}
      <nav className="bg-[#232F3E] text-white text-xs sm:text-[13px] font-medium">
        <div className="max-w-[1520px] mx-auto px-2 sm:px-4 h-10 flex items-center gap-1 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setCategoryDrawerOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded hover:bg-white/10 font-bold whitespace-nowrap shrink-0 transition"
          >
            <Menu className="w-4 h-4" />
            {t('all')}
          </button>

          <button
            onClick={openDeals}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded hover:bg-white/10 text-[#FFBA4D] font-bold whitespace-nowrap shrink-0 transition"
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
            {t('todaysDeals')}
          </button>

          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => openCategory(cat.id)}
              className={`px-2.5 py-1.5 rounded hover:bg-white/10 whitespace-nowrap shrink-0 transition ${
                filters.category === cat.id ? 'bg-white/15 text-white font-semibold' : 'text-slate-100'
              }`}
            >
              {localize(cat.name)}
            </button>
          ))}

          <div className="ms-auto hidden xl:flex items-center gap-2 text-amber-300 text-xs font-semibold ps-4 whitespace-nowrap shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {t('freeShippingBanner')}
          </div>
        </div>
      </nav>
    </header>
  );
};
