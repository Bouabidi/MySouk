import React, { useState } from 'react';
import { Package, Heart, MapPin, Settings, Plus, Trash2, CheckCircle2, Sun, Moon, Monitor, ShieldCheck } from 'lucide-react';
import { useI18n, LANGUAGES, CURRENCIES } from '../../i18n/I18nContext';
import { useStore } from '../../store/StoreContext';
import { useTheme, ThemeMode } from '../../theme/ThemeContext';
import { ProductCard } from '../product/ProductCard';
import { OrderStatus } from '../../types';

interface AccountViewProps {
  tab: 'orders' | 'wishlist' | 'addresses' | 'settings';
}

export const AccountView: React.FC<AccountViewProps> = ({ tab }) => {
  const { language, setLanguage, currency, setCurrency, t, localize, formatPrice, formatDate } = useI18n();
  const { mode: themeMode, setMode: setThemeMode } = useTheme();
  const {
    products,
    orders,
    wishlist,
    addresses,
    addAddress,
    deleteAddress,
    setDefaultAddress,
    navigate,
    openProduct,
    user,
    apiStatus,
  } = useStore();

  const [showAddrForm, setShowAddrForm] = useState(false);
  const [newAddr, setNewAddr] = useState({
    fullName: '',
    phone: '',
    street: '',
    city: '',
    country: '',
    postalCode: '',
  });

  const tabs = [
    { id: 'orders' as const, label: t('yourOrders'), icon: Package, badge: orders.length },
    { id: 'wishlist' as const, label: t('yourWishlist'), icon: Heart, badge: wishlist.length },
    { id: 'addresses' as const, label: t('savedAddresses'), icon: MapPin, badge: addresses.length },
    { id: 'settings' as const, label: t('preferences'), icon: Settings },
  ];

  const statusSteps: { id: OrderStatus; label: string }[] = [
    { id: 'processing', label: t('statusProcessing') },
    { id: 'packed', label: t('statusPacked') },
    { id: 'shipped', label: t('statusShipped') },
    { id: 'delivered', label: t('statusDelivered') },
  ];

  const wishlistProducts = wishlist
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const handleSaveAddr = (e: React.FormEvent) => {
    e.preventDefault();
    addAddress({ ...newAddr, isDefault: addresses.length === 0 });
    setNewAddr({ fullName: '', phone: '', street: '', city: '', country: '', postalCode: '' });
    setShowAddrForm(false);
  };

  return (
    <div className="max-w-[1320px] mx-auto px-3 sm:px-5 py-6 animate-fade-in">
      <h1 className="text-2xl font-extrabold text-[#0F1111] mb-4">{t('accountOverview')}</h1>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 mb-5">
        {tabs.map(({ id, label, icon: Icon, badge }) => (
          <button
            key={id}
            onClick={() => navigate({ page: 'account', tab: id })}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap border transition ${
              tab === id
                ? 'bg-[#131921] text-white border-[#131921]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
            {typeof badge === 'number' && badge > 0 && (
              <span className={`text-[11px] px-1.5 rounded-full ${tab === id ? 'bg-[#FF9900] text-[#131921]' : 'bg-slate-200 text-slate-700'}`}>
                {badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-xs">
              <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h2 className="font-bold text-lg text-[#0F1111]">{t('noOrdersTitle')}</h2>
              <p className="text-sm text-slate-500 mt-1 mb-5">{t('noOrdersHint')}</p>
              <button
                onClick={() => navigate({ page: 'catalog' })}
                className="px-6 py-2.5 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-sm font-bold"
              >
                {t('startShopping')}
              </button>
            </div>
          ) : (
            orders.map((order) => {
              const activeIdx = statusSteps.findIndex((s) => s.id === order.status);
              return (
                <div key={order.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                  <div className="bg-[#F0F2F2] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-xs border-b border-slate-200">
                    <div className="flex flex-wrap gap-5">
                      <div>
                        <div className="text-slate-500 uppercase text-[10px]">{t('orderPlaced')}</div>
                        <div className="font-bold text-[#0F1111]">{formatDate(order.createdAt)}</div>
                      </div>
                      <div>
                        <div className="text-slate-500 uppercase text-[10px]">{t('orderTotal')}</div>
                        <div className="font-bold text-[#0F1111] tabular-nums">{formatPrice(order.total)}</div>
                      </div>
                      <div>
                        <div className="text-slate-500 uppercase text-[10px]">{t('deliverTo')}</div>
                        <div className="font-bold text-[#0F1111]">{order.address.city}, {order.address.country}</div>
                      </div>
                    </div>
                    <div className="font-mono font-bold text-[#007185]">{order.id}</div>
                  </div>

                  <div className="p-4 sm:p-6 space-y-5">
                    {/* Tracking Progress */}
                    <div className="grid grid-cols-4 gap-2">
                      {statusSteps.map((st, idx) => (
                        <div key={st.id} className="text-center">
                          <div className="flex items-center justify-center mb-1.5">
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                                idx <= activeIdx ? 'bg-[#067D62] text-white' : 'bg-slate-200 text-slate-500'
                              }`}
                            >
                              {idx <= activeIdx ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                            </span>
                          </div>
                          <div className={`text-[10px] sm:text-xs font-semibold ${idx <= activeIdx ? 'text-[#067D62]' : 'text-slate-400'}`}>
                            {st.label}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="divide-y divide-slate-100">
                      {order.items.map((item) => {
                        const prod = products.find((p) => p.id === item.productId);
                        if (!prod) return null;
                        return (
                          <div key={item.key} className="py-3 flex items-center gap-3">
                            <button onClick={() => openProduct(prod.id)} className="w-16 h-16 bg-[#F7F8F8] rounded-md border border-slate-200 p-1 shrink-0">
                              <img src={prod.images[0]} alt={localize(prod.title)} className="w-full h-full object-contain" />
                            </button>
                            <div className="flex-1 min-w-0">
                              <button onClick={() => openProduct(prod.id)} className="text-sm font-semibold text-[#007185] hover:underline truncate block max-w-full text-start">
                                {localize(prod.title)}
                              </button>
                              <div className="text-xs text-slate-500">Qty: {item.quantity}</div>
                            </div>
                            <div className="text-sm font-bold tabular-nums">{formatPrice(item.unitPrice * item.quantity)}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Wishlist Tab */}
      {tab === 'wishlist' && (
        <div>
          {wishlistProducts.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-xs">
              <Heart className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h2 className="font-bold text-lg text-[#0F1111]">{t('emptyWishlistTitle')}</h2>
              <p className="text-sm text-slate-500 mt-1 mb-5">{t('emptyWishlistHint')}</p>
              <button
                onClick={() => navigate({ page: 'catalog' })}
                className="px-6 py-2.5 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-sm font-bold"
              >
                {t('startShopping')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {wishlistProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Addresses Tab */}
      {tab === 'addresses' && (
        <div className="space-y-4">
          <button
            onClick={() => setShowAddrForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-xs font-bold text-[#0F1111]"
          >
            <Plus className="w-4 h-4" />
            {t('addNewAddress')}
          </button>

          {showAddrForm && (
            <form onSubmit={handleSaveAddr} className="bg-white rounded-xl border border-amber-300 p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm shadow-xs">
              <input required placeholder={t('fullName')} value={newAddr.fullName} onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })} className="rounded-md border border-slate-300 px-3 py-2" />
              <input required placeholder={t('phone')} value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} className="rounded-md border border-slate-300 px-3 py-2" />
              <input required placeholder={t('streetAddress')} value={newAddr.street} onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })} className="sm:col-span-2 rounded-md border border-slate-300 px-3 py-2" />
              <input required placeholder={t('city')} value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} className="rounded-md border border-slate-300 px-3 py-2" />
              <input required placeholder={t('country')} value={newAddr.country} onChange={(e) => setNewAddr({ ...newAddr, country: e.target.value })} className="rounded-md border border-slate-300 px-3 py-2" />
              <input placeholder={t('postalCode')} value={newAddr.postalCode} onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })} className="rounded-md border border-slate-300 px-3 py-2" />
              <div className="sm:col-span-2 flex gap-2">
                <button type="submit" className="px-5 py-2 rounded-full bg-[#131921] text-white text-xs font-bold">{t('apply')}</button>
                <button type="button" onClick={() => setShowAddrForm(false)} className="px-4 py-2 rounded-full border border-slate-300 text-xs">{t('back')}</button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {addresses.map((addr) => (
              <div key={addr.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="font-bold text-sm text-[#0F1111]">{addr.fullName}</span>
                  {addr.isDefault && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#067D62] border border-emerald-200">
                      {t('defaultLabel')}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed flex-1">
                  {addr.street}<br />
                  {addr.city}, {addr.country} {addr.postalCode}<br />
                  {addr.phone}
                </p>
                <div className="flex items-center gap-3 mt-4 pt-3 border-t border-slate-100 text-xs">
                  {!addr.isDefault && (
                    <button onClick={() => setDefaultAddress(addr.id)} className="text-[#007185] hover:underline font-semibold">
                      {t('setDefault')}
                    </button>
                  )}
                  <button onClick={() => deleteAddress(addr.id)} className="ms-auto text-slate-400 hover:text-red-600 inline-flex items-center gap-1">
                    <Trash2 className="w-3.5 h-3.5" />
                    {t('delete')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Settings Tab */}
      {tab === 'settings' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs max-w-2xl space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#0F1111]">{t('accountSettings')}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{t('settingsHint')}</p>
            </div>
            {user.isSignedIn && apiStatus === 'online' && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#067D62] text-[11px] font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                {t('syncedWithServer')}
              </span>
            )}
          </div>

          {user.isSignedIn && (
            <div className="rounded-xl bg-[#F7F8F8] border border-slate-200 p-4 flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#131921] text-[#FF9900] flex items-center justify-center font-extrabold text-base shrink-0">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm text-[#0F1111] truncate">{user.name}</div>
                <div className="text-xs text-slate-500 truncate">{user.email}</div>
                {user.createdAt && (
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {t('memberSince', { date: formatDate(user.createdAt) })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Appearance / Dark Mode */}
          <div>
            <div className="text-xs font-bold uppercase text-slate-500 mb-2">{t('theme')}</div>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'light' as ThemeMode, label: t('themeLight'), icon: Sun },
                  { id: 'dark' as ThemeMode, label: t('themeDark'), icon: Moon },
                  { id: 'system' as ThemeMode, label: t('themeSystem'), icon: Monitor },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setThemeMode(id)}
                  className={`p-3 rounded-xl border-2 flex flex-col items-center gap-1.5 transition ${
                    themeMode === id
                      ? 'border-[#FF9900] bg-amber-50 font-bold text-[#0F1111]'
                      : 'border-slate-200 hover:border-slate-400 text-slate-600'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-xs">{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-bold uppercase text-slate-500 mb-2">{t('language')}</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => setLanguage(l.code)}
                  className={`p-3 rounded-xl border-2 text-center transition ${
                    language === l.code
                      ? 'border-[#FF9900] bg-amber-50 font-bold'
                      : 'border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <div className="inline-flex items-center justify-center px-2 py-0.5 rounded bg-[#131921] text-[#FF9900] text-xs font-extrabold mb-1.5">
                    {l.label}
                  </div>
                  <div className="text-xs text-[#0F1111]">{l.nativeName}</div>
                  <div className="text-[10px] text-slate-400">{l.dir.toUpperCase()}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-bold uppercase text-slate-500 mb-2">{t('currency')}</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {CURRENCIES.map((c) => (
                <button
                  key={c.code}
                  onClick={() => setCurrency(c.code)}
                  className={`p-3 rounded-xl border-2 text-center transition ${
                    currency === c.code
                      ? 'border-[#131921] bg-[#131921] text-white font-bold'
                      : 'border-slate-200 hover:border-slate-400 text-[#0F1111]'
                  }`}
                >
                  <div className="text-sm font-extrabold">{c.symbol}</div>
                  <div className="text-xs mt-0.5">{c.code}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
