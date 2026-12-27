import { HeroBanner } from '../types';

export const HERO_BANNERS: HeroBanner[] = [
  {
    id: 'banner-tech',
    badge: {
      en: 'MYSOUK MEGA TECH EVENT',
      ar: 'مهرجان ماي سوق للتقنية',
      fr: 'ÉVÉNEMENT HIGH-TECH MYSOUK',
      de: 'MYSOUK TECH-HIGHLIGHTS',
    },
    title: {
      en: 'Flagship Tech. Unbeatable Prices.',
      ar: 'أحدث التقنيات بأفضل الأسعار.',
      fr: 'La Tech d’exception. À prix réduit.',
      de: 'Flaggschiff-Technik. Zum Top-Preis.',
    },
    subtitle: {
      en: 'Save up to 28% on MacBook Pro, iPhone 13 Pro, AirPods Max & smart wearables with Express Free Delivery.',
      ar: 'وفر حتى 28% على MacBook Pro و iPhone 13 Pro و AirPods Max مع توصيل سريع مجاني.',
      fr: 'Économisez jusqu’à 28 % sur MacBook Pro, iPhone 13 Pro et AirPods Max avec livraison Express gratuite.',
      de: 'Sparen Sie bis zu 28 % auf MacBook Pro, iPhone 13 Pro & AirPods Max mit kostenlosem Expressversand.',
    },
    ctaLabel: {
      en: 'Shop Electronics',
      ar: 'تسوق الإلكترونيات',
      fr: 'Voir le High-Tech',
      de: 'Elektronik entdecken',
    },
    image: '/images/banners/hero-tech.jpg',
    accentGradient: 'from-[#131921]/95 via-[#131921]/75 to-transparent',
    targetCategory: 'electronics',
  },
  {
    id: 'banner-style',
    badge: {
      en: 'CURATED STYLE & BEAUTY',
      ar: 'مختارات الأناقة والجمال',
      fr: 'SÉLECTION MODE & BEAUTÉ',
      de: 'STIL & BEAUTY KOLLEKTION',
    },
    title: {
      en: 'Iconic Fashion & Signature Scents',
      ar: 'أزياء أيقونية وعطور فاخرة',
      fr: 'Mode iconique & parfums signatures',
      de: 'Ikonische Mode & Luxusdüfte',
    },
    subtitle: {
      en: 'Discover authentic Chanel, Dior, Nike & handcrafted leather bags shipped directly to your door.',
      ar: 'اكتشف عطور Chanel و Dior وأحذية Nike وحقائب الجلد الأصلية بتوصيل حتى باب منزلك.',
      fr: 'Découvrez Chanel, Dior, Nike et nos sacs en cuir authentiques livrés chez vous.',
      de: 'Entdecken Sie Chanel, Dior, Nike & echte Ledertaschen direkt zu Ihnen nach Hause.',
    },
    ctaLabel: {
      en: 'Explore Deals',
      ar: 'استكشف العروض',
      fr: 'Voir les offres',
      de: 'Angebote ansehen',
    },
    image: '/images/banners/hero-style.jpg',
    accentGradient: 'from-[#1f1612]/95 via-[#1f1612]/70 to-transparent',
    targetDeals: true,
  },
  {
    id: 'banner-home',
    badge: {
      en: 'MODERN LIVING',
      ar: 'حياة عصرية أنيقة',
      fr: 'MAISON MODERNE',
      de: 'MODERNES WOHNEN',
    },
    title: {
      en: 'Elevate Your Home & Kitchen',
      ar: 'ارتقِ بجمال منزلك ومطبخك',
      fr: 'Sublimez votre maison & cuisine',
      de: 'Verwandeln Sie Ihr Zuhause',
    },
    subtitle: {
      en: 'Designer seating, ambient lighting, high-power blenders & essential cookware — backed by 30-day free returns.',
      ar: 'مقاعد مصممة بعناية وإضاءة دافئة وأجهزة مطبخ عالية الأداء مع ضمان الإرجاع المجاني خلال 30 يوماً.',
      fr: 'Assises design, éclairage d’ambiance, blenders puissants et ustensiles — retours gratuits 30 jours.',
      de: 'Design-Möbel, warmes Licht & starke Küchengeräte — mit 30 Tagen kostenloser Rückgabe.',
    },
    ctaLabel: {
      en: 'Shop Home & Kitchen',
      ar: 'تسوق المنزل والمطبخ',
      fr: 'Voir Maison & Cuisine',
      de: 'Haus & Küche shoppen',
    },
    image: '/images/banners/hero-home.jpg',
    accentGradient: 'from-[#102427]/95 via-[#102427]/70 to-transparent',
    targetCategory: 'home',
  },
];
