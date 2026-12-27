import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight, ArrowLeft } from 'lucide-react';
import { HERO_BANNERS } from '../../data/banners';
import { useI18n } from '../../i18n/I18nContext';
import { useStore } from '../../store/StoreContext';

export const HeroCarousel: React.FC = () => {
  const { isRTL, localize } = useI18n();
  const { openCategory, openDeals } = useStore();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_BANNERS.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [paused]);

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + HERO_BANNERS.length) % HERO_BANNERS.length);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % HERO_BANNERS.length);

  const banner = HERO_BANNERS[activeIndex];
  const Arrow = isRTL ? ArrowLeft : ArrowRight;

  return (
    <section
      className="relative w-full h-[320px] sm:h-[400px] lg:h-[470px] overflow-hidden bg-[#131921]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
    >
      {/* Slides */}
      {HERO_BANNERS.map((slide, idx) => (
        <div
          key={slide.id}
          className={`absolute inset-0 transition-opacity duration-700 ${
            idx === activeIndex ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
          }`}
        >
          <img
            src={slide.image}
            alt={localize(slide.title)}
            className={`w-full h-full object-cover object-center ${
              isRTL ? 'scale-x-[-1]' : ''
            }`}
          />
          <div
            className={`absolute inset-0 ${
              isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
            } ${slide.accentGradient}`}
          />
          {/* Subtle bottom fade into marketplace canvas */}
          <div className="absolute inset-x-0 bottom-0 h-28 sm:h-36 bg-gradient-to-t from-[#EAEDED] via-[#EAEDED]/45 to-transparent" />
        </div>
      ))}

      {/* Content Overlay */}
      <div className="relative z-20 max-w-[1520px] mx-auto h-full px-6 sm:px-16 lg:px-20 flex items-center pb-10 sm:pb-16">
        <div key={banner.id} className="max-w-lg sm:max-w-xl animate-fade-in">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF9900] text-[#131921] text-[10px] sm:text-xs font-extrabold tracking-wider uppercase mb-3 shadow-sm">
            {localize(banner.badge)}
          </span>
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-[1.12] tracking-tight drop-shadow-sm">
            {localize(banner.title)}
          </h1>
          <p className="mt-3 text-xs sm:text-sm lg:text-base text-slate-200 leading-relaxed max-w-md drop-shadow-xs">
            {localize(banner.subtitle)}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              onClick={() =>
                banner.targetDeals
                  ? openDeals()
                  : openCategory(banner.targetCategory ?? 'all')
              }
              className="px-5 sm:px-6 py-2.5 sm:py-3 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-[#0F1111] text-xs sm:text-sm font-extrabold shadow-lg transition inline-flex items-center gap-2"
            >
              {localize(banner.ctaLabel)}
              <Arrow className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Left / Right Arrows */}
      <button
        onClick={goPrev}
        className="hidden sm:flex absolute start-3 top-1/2 -translate-y-1/2 z-30 w-10 h-14 items-center justify-center rounded-md bg-black/25 hover:bg-black/45 text-white transition"
        aria-label="Previous slide"
      >
        {isRTL ? <ChevronRight className="w-6 h-6" /> : <ChevronLeft className="w-6 h-6" />}
      </button>
      <button
        onClick={goNext}
        className="hidden sm:flex absolute end-3 top-1/2 -translate-y-1/2 z-30 w-10 h-14 items-center justify-center rounded-md bg-black/25 hover:bg-black/45 text-white transition"
        aria-label="Next slide"
      >
        {isRTL ? <ChevronLeft className="w-6 h-6" /> : <ChevronRight className="w-6 h-6" />}
      </button>

      {/* Dots */}
      <div className="absolute bottom-14 sm:bottom-20 inset-x-0 z-30 flex items-center justify-center gap-2">
        {HERO_BANNERS.map((s, idx) => (
          <button
            key={s.id}
            onClick={() => setActiveIndex(idx)}
            className={`h-2 rounded-full transition-all ${
              idx === activeIndex ? 'w-7 bg-[#FF9900]' : 'w-2 bg-white/60 hover:bg-white'
            }`}
            aria-label={`Slide ${idx + 1}`}
          />
        ))}
      </div>
    </section>
  );
};
