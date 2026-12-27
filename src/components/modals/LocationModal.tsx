import React, { useState } from 'react';
import { X, MapPin } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useStore } from '../../store/StoreContext';

const PRESET_LOCATIONS = [
  { city: 'Dubai', country: 'UAE' },
  { city: 'Casablanca', country: 'Morocco' },
  { city: 'Berlin', country: 'Germany' },
  { city: 'Paris', country: 'France' },
  { city: 'London', country: 'UK' },
  { city: 'New York', country: 'USA' },
  { city: 'Riyadh', country: 'Saudi Arabia' },
  { city: 'Cairo', country: 'Egypt' },
];

export const LocationModal: React.FC = () => {
  const { t } = useI18n();
  const { isLocationModalOpen, setLocationModalOpen, selectedLocation, setSelectedLocation } = useStore();
  const [city, setCity] = useState(selectedLocation.city);
  const [country, setCountry] = useState(selectedLocation.country);

  if (!isLocationModalOpen) return null;

  const handleCustomSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!city.trim() || !country.trim()) return;
    setSelectedLocation({ city: city.trim(), country: country.trim() });
    setLocationModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/55 backdrop-blur-[1px]" onClick={() => setLocationModalOpen(false)} />
      <div className="relative z-10 w-full max-w-md bg-white rounded-xl shadow-2xl overflow-hidden animate-fade-in">
        <div className="px-5 py-3.5 bg-[#F0F2F2] border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-[#0F1111]">{t('chooseLocationTitle')}</h2>
          <button onClick={() => setLocationModalOpen(false)} className="p-1 text-slate-500 hover:text-[#0F1111]">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-500">{t('chooseLocationSub')}</p>

          <div className="grid grid-cols-2 gap-2">
            {PRESET_LOCATIONS.map((loc) => {
              const active = selectedLocation.city === loc.city;
              return (
                <button
                  key={loc.city}
                  onClick={() => {
                    setSelectedLocation(loc);
                    setLocationModalOpen(false);
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold text-start transition ${
                    active
                      ? 'border-[#FF9900] bg-amber-50 text-[#131921]'
                      : 'border-slate-200 hover:border-slate-400 text-slate-700'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5 text-[#E47911] shrink-0" />
                  <span className="truncate">
                    {loc.city}, {loc.country}
                  </span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleCustomSave} className="border-t border-slate-200 pt-4 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={t('city')}
                className="rounded-md border border-slate-300 px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-[#FF9900]"
              />
              <input
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder={t('country')}
                className="rounded-md border border-slate-300 px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-[#FF9900]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-xs font-bold text-[#0F1111]"
            >
              {t('done')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
