export type Language = 'en' | 'ar' | 'fr' | 'de';

export type Currency = 'USD' | 'EUR' | 'AED' | 'GBP';

export interface LocalizedText {
  en: string;
  ar: string;
  fr: string;
  de: string;
}

export interface Category {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  image: string;
  badge?: LocalizedText;
  subcategories: string[];
}

export interface ProductVariant {
  id: string;
  label: string;
  type: 'color' | 'size' | 'storage';
  hex?: string;
  priceDelta?: number;
}

export interface ProductSpec {
  label: LocalizedText;
  value: LocalizedText;
}

export interface ProductReview {
  id: string;
  productId: string;
  author: string;
  rating: number;
  title: string;
  comment: string;
  date: string;
  verified: boolean;
  helpful: number;
  language?: Language;
}

export interface Product {
  id: string;
  sku: string;
  brand: string;
  category: string;
  title: LocalizedText;
  description: LocalizedText;
  highlights: {
    en: string[];
    ar: string[];
    fr: string[];
    de: string[];
  };
  price: number; // Base price in USD
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  stock: number;
  images: string[];
  badges?: ('bestseller' | 'choice' | 'deal' | 'new' | 'prime')[];
  dealClaimedPercent?: number;
  isFastDelivery: boolean;
  deliveryDays: number;
  seller: string;
  variants?: ProductVariant[];
  specs: ProductSpec[];
  frequentlyBoughtWith?: string[];
  createdAt: string;
}

export interface CartItem {
  key: string; // productId + variant combo
  productId: string;
  quantity: number;
  selectedVariants: Record<string, string>; // type -> variant id
  unitPrice: number;
}

export interface Address {
  id: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  country: string;
  postalCode: string;
  isDefault?: boolean;
}

export type OrderStatus = 'processing' | 'packed' | 'shipped' | 'delivered';

export interface Order {
  id: string;
  createdAt: string;
  status: OrderStatus;
  items: CartItem[];
  subtotal: number;
  shipping: number;
  discount: number;
  tax: number;
  total: number;
  currency: Currency;
  promoCode?: string;
  address: Address;
  deliveryMethod: 'standard' | 'express' | 'sameday';
  paymentMethod: 'card' | 'cod' | 'mysoukpay';
  estimatedDelivery: string;
}

export interface UserProfile {
  id?: string;
  name: string;
  email: string;
  role?: string;
  createdAt?: string;
  isSignedIn: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  message: string;
}

export type SortOption =
  | 'featured'
  | 'price-asc'
  | 'price-desc'
  | 'rating'
  | 'newest'
  | 'reviews';

export interface FilterState {
  query: string;
  category: string; // 'all' or category id
  minPrice: number;
  maxPrice: number;
  minRating: number;
  fastDeliveryOnly: boolean;
  inStockOnly: boolean;
  dealsOnly: boolean;
  brands: string[];
  sort: SortOption;
}

export type ActiveView =
  | { page: 'home' }
  | { page: 'catalog' }
  | { page: 'deals' }
  | { page: 'product'; productId: string }
  | { page: 'cart' }
  | { page: 'checkout' }
  | { page: 'account'; tab: 'orders' | 'wishlist' | 'addresses' | 'settings' };

export interface HeroBanner {
  id: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  ctaLabel: LocalizedText;
  badge: LocalizedText;
  image: string;
  accentGradient: string;
  targetCategory?: string;
  targetDeals?: boolean;
}
