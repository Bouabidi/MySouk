import { Category } from '../types';

export const CATEGORIES: Category[] = [
  {
    id: 'smartphones',
    name: { en: 'Smartphones', ar: 'الهواتف الذكية', fr: 'Smartphones', de: 'Smartphones' },
    description: {
      en: 'Flagship phones & 5G powerhouses',
      ar: 'أحدث الهواتف الرائدة وتقنية الجيل الخامس',
      fr: 'Téléphones phares et puissance 5G',
      de: 'Top-Smartphones & 5G-Power',
    },
    image: '/images/products/123-1.webp',
    subcategories: ['Apple', 'Samsung', 'Oppo'],
  },
  {
    id: 'electronics',
    name: { en: 'Laptops & Tablets', ar: 'اللابتوبات والأجهزة اللوحية', fr: 'PC & Tablettes', de: 'Laptops & Tablets' },
    description: {
      en: 'Pro workstations & ultraportable displays',
      ar: 'أجهزة عمل احترافية وشاشات محمولة فائقة',
      fr: 'Stations pro et écrans ultra-portables',
      de: 'Profi-Notebooks & mobile Displays',
    },
    image: '/images/products/78-1.webp',
    subcategories: ['Laptops', 'Tablets', 'Workstations'],
  },
  {
    id: 'audio',
    name: { en: 'Audio & Wearables', ar: 'الصوتيات والساعات الذكية', fr: 'Audio & Connecté', de: 'Audio & Wearables' },
    description: {
      en: 'Studio sound, speakers & smartwatches',
      ar: 'صوت نقي وسماعات وساعات ذكية',
      fr: 'Son studio, enceintes et montres connectées',
      de: 'Studio-Sound, Lautsprecher & Smartwatches',
    },
    image: '/images/products/101-1.webp',
    subcategories: ['Headphones', 'Speakers', 'Smartwatches'],
  },
  {
    id: 'fashion',
    name: { en: 'Fashion & Bags', ar: 'الأزياء والحقائب', fr: 'Mode & Sacs', de: 'Mode & Taschen' },
    description: {
      en: 'Iconic sneakers, leather bags & backpacks',
      ar: 'أحذية عصرية وحقائب جلدية أنيقة',
      fr: 'Baskets iconiques, sacs en cuir et sacs à dos',
      de: 'Sneaker-Ikonen, Ledertaschen & Rucksäcke',
    },
    image: '/images/products/88-1.webp',
    subcategories: ['Sneakers', 'Handbags', 'Backpacks'],
  },
  {
    id: 'watches',
    name: { en: 'Watches & Eyewear', ar: 'الساعات والنظارات', fr: 'Montres & Lunettes', de: 'Uhren & Brillen' },
    description: {
      en: 'Timeless craftsmanship & polarized lenses',
      ar: 'تصاميم كلاسيكية ونظارات شمسية فاخرة',
      fr: 'Horlogerie intemporelle et verres polarisés',
      de: 'Zeitlose Uhren & polarisierte Brillen',
    },
    image: '/images/products/93-1.webp',
    subcategories: ['Men Watches', 'Women Watches', 'Sunglasses'],
  },
  {
    id: 'home',
    name: { en: 'Home & Kitchen', ar: 'المنزل والمطبخ', fr: 'Maison & Cuisine', de: 'Haus & Küche' },
    description: {
      en: 'Modern furniture, lighting & smart appliances',
      ar: 'أثاث عصري وإضاءة وأجهزة مطبخ ذكية',
      fr: 'Mobilier moderne, éclairage et électroménager',
      de: 'Moderne Möbel, Licht & Küchengeräte',
    },
    image: '/images/products/51-1.webp',
    subcategories: ['Furniture', 'Appliances', 'Cookware', 'Lighting'],
  },
  {
    id: 'beauty',
    name: { en: 'Beauty & Fragrances', ar: 'العطور والجمال', fr: 'Beauté & Parfums', de: 'Beauty & Düfte' },
    description: {
      en: 'Signature perfumes & luxury scents',
      ar: 'أرقى العطور العالمية الفاخرة',
      fr: 'Parfums signatures et essences de luxe',
      de: 'Exklusive Parfums & Luxusdüfte',
    },
    image: '/images/products/7-1.webp',
    subcategories: ['Perfumes', 'Eau de Parfum', 'Unisex'],
  },
  {
    id: 'sports',
    name: { en: 'Sports & Outdoors', ar: 'الرياضة والهواء الطلق', fr: 'Sport & Plein air', de: 'Sport & Outdoor' },
    description: {
      en: 'Pro-grade rackets, balls & match gear',
      ar: 'معدات احترافية للتنس وكرة القدم والسلة',
      fr: 'Raquettes, ballons et équipements pro',
      de: 'Profi-Schläger, Bälle & Sportausrüstung',
    },
    image: '/images/products/152-1.webp',
    subcategories: ['Tennis', 'Basketball', 'Football'],
  },
];
