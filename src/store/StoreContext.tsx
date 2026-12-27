import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveView,
  Address,
  CartItem,
  FilterState,
  Order,
  Product,
  ProductReview,
  ToastMessage,
  UserProfile,
} from '../types';
import { PRODUCTS } from '../data/products';
import { SEED_REVIEWS } from '../data/reviews';
import { useI18n } from '../i18n/I18nContext';
import { api, ApiError, getStoredToken, setStoredToken } from '../api/client';

const PROMO_CODES: Record<string, { type: 'percent' | 'shipping'; value: number }> = {
  SOUK10: { type: 'percent', value: 10 },
  WELCOME20: { type: 'percent', value: 20 },
  MYSOUK15: { type: 'percent', value: 15 },
  FREESHIP: { type: 'shipping', value: 100 },
};

export const FREE_SHIPPING_THRESHOLD = 50; // USD

export const DEFAULT_FILTERS: FilterState = {
  query: '',
  category: 'all',
  minPrice: 0,
  maxPrice: 5000,
  minRating: 0,
  fastDeliveryOnly: false,
  inStockOnly: false,
  dealsOnly: false,
  brands: [],
  sort: 'featured',
};

const DEFAULT_ADDRESSES: Address[] = [
  {
    id: 'addr-1',
    fullName: 'Layla Hassan',
    phone: '+971 50 482 1920',
    street: 'Downtown Boulevard, Tower B, Apt 1402',
    city: 'Dubai',
    country: 'United Arab Emirates',
    postalCode: '00000',
    isDefault: true,
  },
  {
    id: 'addr-2',
    fullName: 'Max Weber',
    phone: '+49 170 9821344',
    street: 'Friedrichstraße 114',
    city: 'Berlin',
    country: 'Germany',
    postalCode: '10117',
  },
];

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mergeCarts(local: CartItem[], remote: CartItem[]): CartItem[] {
  const map = new Map<string, CartItem>();
  for (const item of remote) {
    map.set(item.key, { ...item });
  }
  for (const item of local) {
    const existing = map.get(item.key);
    if (existing) {
      map.set(item.key, { ...existing, quantity: Math.max(existing.quantity, item.quantity) });
    } else {
      map.set(item.key, { ...item });
    }
  }
  return Array.from(map.values());
}

interface StoreContextValue {
  products: Product[];
  apiStatus: 'checking' | 'online' | 'offline';
  activeView: ActiveView;
  navigate: (view: ActiveView) => void;
  goHome: () => void;
  openCategory: (category: string) => void;
  openSearch: (query: string, category?: string) => void;
  openDeals: () => void;
  openProduct: (productId: string) => void;

  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  resetFilters: () => void;

  cart: CartItem[];
  savedForLater: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartDiscount: number;
  appliedPromo: string | null;
  applyPromoCode: (code: string) => Promise<boolean>;
  removePromoCode: () => void;
  addToCart: (product: Product, quantity?: number, selectedVariants?: Record<string, string>, openDrawer?: boolean) => void;
  updateCartQty: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  saveForLater: (key: string) => void;
  moveToCart: (key: string) => void;
  removeSaved: (key: string) => void;

  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;

  recentlyViewed: string[];

  orders: Order[];
  placeOrder: (params: {
    address: Address;
    deliveryMethod: 'standard' | 'express' | 'sameday';
    paymentMethod: 'card' | 'cod' | 'mysoukpay';
    shippingCost: number;
    taxCost: number;
  }) => Promise<Order | null>;

  addresses: Address[];
  selectedLocation: { city: string; country: string };
  setSelectedLocation: (loc: { city: string; country: string }) => void;
  addAddress: (addr: Omit<Address, 'id'>) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;

  user: UserProfile;
  authLoading: boolean;
  loginWithApi: (email: string, password: string) => Promise<void>;
  registerWithApi: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;

  reviews: ProductReview[];
  fetchProductReviews: (productId: string) => Promise<void>;
  addReview: (review: Omit<ProductReview, 'id' | 'date' | 'verified' | 'helpful'>) => Promise<void>;
  markReviewHelpful: (reviewId: string) => void;
  getProductReviews: (productId: string) => ProductReview[];

  isCartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  isCategoryDrawerOpen: boolean;
  setCategoryDrawerOpen: (open: boolean) => void;
  isLocationModalOpen: boolean;
  setLocationModalOpen: (open: boolean) => void;
  isAuthModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;

  toasts: ToastMessage[];
  addToast: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;
  cartBadgePop: boolean;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t, localize, currency } = useI18n();

  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [activeView, setActiveView] = useState<ActiveView>({ page: 'home' });
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  const [cart, setCart] = useState<CartItem[]>(() => loadStorage('mysouk_cart', []));
  const [savedForLater, setSavedForLater] = useState<CartItem[]>(() => loadStorage('mysouk_saved', []));
  const [appliedPromo, setAppliedPromo] = useState<string | null>(() => loadStorage('mysouk_promo', null));
  const [wishlist, setWishlist] = useState<string[]>(() => loadStorage('mysouk_wishlist', ['p-iphone-13-pro', 'p-chanel-coco']));
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() => loadStorage('mysouk_recent', []));
  const [orders, setOrders] = useState<Order[]>(() => loadStorage('mysouk_orders', []));
  const [addresses, setAddresses] = useState<Address[]>(() => loadStorage('mysouk_addresses', DEFAULT_ADDRESSES));
  const [selectedLocation, setSelectedLocationState] = useState<{ city: string; country: string }>(() =>
    loadStorage('mysouk_location', { city: 'Dubai', country: 'UAE' })
  );
  const [user, setUser] = useState<UserProfile>({ name: '', email: '', isSignedIn: false });
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [reviews, setReviews] = useState<ProductReview[]>(() => loadStorage('mysouk_reviews', SEED_REVIEWS));
  const [helpfulVotes, setHelpfulVotes] = useState<string[]>(() => loadStorage('mysouk_helpful', []));

  const [isCartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [isCategoryDrawerOpen, setCategoryDrawerOpen] = useState(false);
  const [isLocationModalOpen, setLocationModalOpen] = useState(false);
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [cartBadgePop, setCartBadgePop] = useState(false);

  const cartRef = useRef(cart);
  cartRef.current = cart;

  // Hydrate catalog + verify live session from backend API
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.getProducts();
        if (!cancelled && Array.isArray(res.products) && res.products.length > 0) {
          setProducts(res.products);
          setApiStatus('online');
        }
      } catch {
        if (!cancelled) setApiStatus('offline');
      }

      try {
        const session = await api.me();
        if (!cancelled && session?.user) {
          setUser({ ...session.user, isSignedIn: true });
          setWishlist(session.wishlist || []);
          setAddresses(session.addresses?.length ? session.addresses : DEFAULT_ADDRESSES);
          if (Array.isArray(session.cart) && session.cart.length > 0) {
            setCart(session.cart);
          }
          try {
            const ord = await api.getOrders();
            if (!cancelled) setOrders(ord.orders || []);
          } catch {
            // ignore
          }
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401 && getStoredToken()) {
          setStoredToken(null);
        }
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Persist local slices for offline / guest continuity
  useEffect(() => {
    try { localStorage.setItem('mysouk_cart', JSON.stringify(cart)); } catch {}
  }, [cart]);
  useEffect(() => {
    try { localStorage.setItem('mysouk_saved', JSON.stringify(savedForLater)); } catch {}
  }, [savedForLater]);
  useEffect(() => {
    try { localStorage.setItem('mysouk_promo', JSON.stringify(appliedPromo)); } catch {}
  }, [appliedPromo]);
  useEffect(() => {
    try { localStorage.setItem('mysouk_wishlist', JSON.stringify(wishlist)); } catch {}
  }, [wishlist]);
  useEffect(() => {
    try { localStorage.setItem('mysouk_recent', JSON.stringify(recentlyViewed)); } catch {}
  }, [recentlyViewed]);
  useEffect(() => {
    try { localStorage.setItem('mysouk_orders', JSON.stringify(orders)); } catch {}
  }, [orders]);
  useEffect(() => {
    try { localStorage.setItem('mysouk_addresses', JSON.stringify(addresses)); } catch {}
  }, [addresses]);
  useEffect(() => {
    try { localStorage.setItem('mysouk_location', JSON.stringify(selectedLocation)); } catch {}
  }, [selectedLocation]);
  useEffect(() => {
    try { localStorage.setItem('mysouk_reviews', JSON.stringify(reviews)); } catch {}
  }, [reviews]);
  useEffect(() => {
    try { localStorage.setItem('mysouk_helpful', JSON.stringify(helpfulVotes)); } catch {}
  }, [helpfulVotes]);

  // Debounced server cart sync when signed in
  useEffect(() => {
    if (!user.isSignedIn || apiStatus !== 'online') return;
    const timer = window.setTimeout(() => {
      api.syncCart(cart).catch(() => {});
    }, 350);
    return () => window.clearTimeout(timer);
  }, [cart, user.isSignedIn, apiStatus]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const navigate = useCallback((view: ActiveView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goHome = useCallback(() => {
    setFilters((prev) => ({ ...prev, query: '' }));
    navigate({ page: 'home' });
  }, [navigate]);

  const openCategory = useCallback(
    (category: string) => {
      setFilters({ ...DEFAULT_FILTERS, category });
      navigate({ page: 'catalog' });
    },
    [navigate]
  );

  const openSearch = useCallback(
    (query: string, category?: string) => {
      setFilters({
        ...DEFAULT_FILTERS,
        query: query.trim(),
        category: category && category !== 'all' ? category : 'all',
      });
      navigate({ page: 'catalog' });
    },
    [navigate]
  );

  const openDeals = useCallback(() => {
    setFilters({ ...DEFAULT_FILTERS, dealsOnly: true });
    navigate({ page: 'deals' });
  }, [navigate]);

  const fetchProductReviews = useCallback(async (productId: string) => {
    if (apiStatus !== 'online') return;
    try {
      const res = await api.getReviews(productId);
      setReviews((prev) => {
        const others = prev.filter((r) => r.productId !== productId);
        return [...res.reviews, ...others];
      });
    } catch {
      // keep local
    }
  }, [apiStatus]);

  const openProduct = useCallback(
    (productId: string) => {
      setRecentlyViewed((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 10));
      fetchProductReviews(productId);
      navigate({ page: 'product', productId });
    },
    [navigate, fetchProductReviews]
  );

  const resetFilters = useCallback(() => setFilters(DEFAULT_FILTERS), []);

  const addToCart = useCallback(
    (product: Product, quantity = 1, selectedVariants: Record<string, string> = {}, openDrawer = false) => {
      const resolved: Record<string, string> = { ...selectedVariants };
      let priceDelta = 0;
      if (product.variants && product.variants.length > 0) {
        const types = Array.from(new Set(product.variants.map((v) => v.type)));
        types.forEach((type) => {
          if (!resolved[type]) {
            const first = product.variants!.find((v) => v.type === type);
            if (first) resolved[type] = first.id;
          }
          const picked = product.variants!.find((v) => v.id === resolved[type]);
          if (picked?.priceDelta) priceDelta += picked.priceDelta;
        });
      }

      const variantSig = Object.keys(resolved)
        .sort()
        .map((k) => `${k}:${resolved[k]}`)
        .join('|');
      const key = `${product.id}__${variantSig}`;
      const unitPrice = Math.max(1, Math.round((product.price + priceDelta) * 100) / 100);

      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) =>
            i.key === key ? { ...i, quantity: Math.min(product.stock, i.quantity + quantity) } : i
          );
        }
        return [
          ...prev,
          { key, productId: product.id, quantity: Math.min(product.stock, quantity), selectedVariants: resolved, unitPrice },
        ];
      });

      setCartBadgePop(true);
      window.setTimeout(() => setCartBadgePop(false), 350);

      addToast('success', t('toastAddedCart', { title: localize(product.title).slice(0, 42) }));
      if (openDrawer) setCartDrawerOpen(true);
    },
    [addToast, t, localize]
  );

  const updateCartQty = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setCart((prev) => prev.map((i) => (i.key === key ? { ...i, quantity } : i)));
  }, []);

  const removeFromCart = useCallback(
    (key: string) => {
      setCart((prev) => prev.filter((i) => i.key !== key));
      addToast('info', t('toastRemovedCart'));
    },
    [addToast, t]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedPromo(null);
  }, []);

  const saveForLater = useCallback(
    (key: string) => {
      const item = cart.find((i) => i.key === key);
      if (!item) return;
      setCart((prev) => prev.filter((i) => i.key !== key));
      setSavedForLater((prev) => [item, ...prev.filter((i) => i.key !== key)]);
      addToast('info', t('savedForLater'));
    },
    [cart, addToast, t]
  );

  const moveToCart = useCallback(
    (key: string) => {
      const item = savedForLater.find((i) => i.key === key);
      if (!item) return;
      setSavedForLater((prev) => prev.filter((i) => i.key !== key));
      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + item.quantity } : i));
        }
        return [...prev, item];
      });
    },
    [savedForLater]
  );

  const removeSaved = useCallback((key: string) => {
    setSavedForLater((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0), [cart]);

  const cartDiscount = useMemo(() => {
    if (!appliedPromo) return 0;
    const rule = PROMO_CODES[appliedPromo];
    if (!rule || rule.type !== 'percent') return 0;
    return Math.round(cartSubtotal * (rule.value / 100) * 100) / 100;
  }, [appliedPromo, cartSubtotal]);

  const applyPromoCode = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim().toUpperCase();
      if (apiStatus === 'online') {
        try {
          const res = await api.validatePromo(code);
          if (res.valid) {
            setAppliedPromo(res.code);
            addToast('success', t('promoApplied', { code: res.code }));
            return true;
          }
        } catch {
          addToast('error', t('promoInvalid'));
          return false;
        }
      }
      if (PROMO_CODES[code]) {
        setAppliedPromo(code);
        addToast('success', t('promoApplied', { code }));
        return true;
      }
      addToast('error', t('promoInvalid'));
      return false;
    },
    [apiStatus, addToast, t]
  );

  const removePromoCode = useCallback(() => setAppliedPromo(null), []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      const exists = wishlist.includes(productId);
      setWishlist((prev) => (exists ? prev.filter((id) => id !== productId) : [productId, ...prev]));
      addToast(exists ? 'info' : 'success', t(exists ? 'toastWishlistRemove' : 'toastWishlistAdd'));

      if (user.isSignedIn && apiStatus === 'online') {
        api.toggleWishlist(productId).then((res) => setWishlist(res.wishlist)).catch(() => {});
      }
    },
    [wishlist, user.isSignedIn, apiStatus, addToast, t]
  );

  const isWishlisted = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  const loginWithApi = useCallback(
    async (email: string, password: string) => {
      const res = await api.login({ email, password });
      setStoredToken(res.token);
      setApiStatus('online');
      setUser({ ...res.user, isSignedIn: true });
      const merged = mergeCarts(cartRef.current, res.cart || []);
      setCart(merged);
      setWishlist(res.wishlist || []);
      setAddresses(res.addresses?.length ? res.addresses : DEFAULT_ADDRESSES);
      try {
        await api.syncCart(merged);
        const ord = await api.getOrders();
        setOrders(ord.orders || []);
      } catch {}
      setAuthModalOpen(false);
      addToast('success', t('toastSignedIn', { name: res.user.name.split(' ')[0] }));
    },
    [addToast, t]
  );

  const registerWithApi = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await api.register({ name, email, password });
      setStoredToken(res.token);
      setApiStatus('online');
      setUser({ ...res.user, isSignedIn: true });
      const merged = mergeCarts(cartRef.current, res.cart || []);
      setCart(merged);
      setWishlist(res.wishlist || []);
      setAddresses(res.addresses || []);
      try {
        await api.syncCart(merged);
        const ord = await api.getOrders();
        setOrders(ord.orders || []);
      } catch {}
      setAuthModalOpen(false);
      addToast('success', t('toastSignedIn', { name: res.user.name.split(' ')[0] }));
    },
    [addToast, t]
  );

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } catch {}
    setStoredToken(null);
    setUser({ name: '', email: '', isSignedIn: false });
    setOrders([]);
    addToast('info', t('toastSignedOut'));
  }, [addToast, t]);

  const placeOrder = useCallback(
    async ({
      address,
      deliveryMethod,
      paymentMethod,
      shippingCost,
      taxCost,
    }: {
      address: Address;
      deliveryMethod: 'standard' | 'express' | 'sameday';
      paymentMethod: 'card' | 'cod' | 'mysoukpay';
      shippingCost: number;
      taxCost: number;
    }): Promise<Order | null> => {
      if (apiStatus === 'online') {
        if (!user.isSignedIn) {
          addToast('warning', t('authRequiredCheckout'));
          setAuthModalOpen(true);
          return null;
        }
        try {
          const res = await api.createOrder({
            items: cart,
            address,
            deliveryMethod,
            paymentMethod,
            promoCode: appliedPromo,
            currency,
          });
          setOrders((prev) => [res.order, ...prev]);
          setCart([]);
          setAppliedPromo(null);
          addToast('success', t('toastOrderSuccess', { id: res.order.id }));
          return res.order;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Order failed';
          addToast('error', msg);
          return null;
        }
      }

      // Offline fallback
      const id = `MS-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const daysMap = { standard: 5, express: 2, sameday: 0 };
      const eta = new Date();
      eta.setDate(eta.getDate() + daysMap[deliveryMethod]);
      const order: Order = {
        id,
        createdAt: new Date().toISOString(),
        status: 'processing',
        items: [...cart],
        subtotal: cartSubtotal,
        shipping: shippingCost,
        discount: cartDiscount,
        tax: taxCost,
        total: Math.max(0, Math.round((cartSubtotal - cartDiscount + shippingCost + taxCost) * 100) / 100),
        currency,
        promoCode: appliedPromo ?? undefined,
        address,
        deliveryMethod,
        paymentMethod,
        estimatedDelivery: eta.toISOString(),
      };
      setOrders((prev) => [order, ...prev]);
      setCart([]);
      setAppliedPromo(null);
      addToast('success', t('toastOrderSuccess', { id }));
      return order;
    },
    [apiStatus, user.isSignedIn, cart, cartSubtotal, cartDiscount, currency, appliedPromo, addToast, t]
  );

  const setSelectedLocation = useCallback(
    (loc: { city: string; country: string }) => {
      setSelectedLocationState(loc);
      addToast('info', t('toastLocationUpdated', { city: loc.city }));
    },
    [addToast, t]
  );

  const addAddress = useCallback(
    (addr: Omit<Address, 'id'>) => {
      if (user.isSignedIn && apiStatus === 'online') {
        api.addAddress(addr).then((res) => setAddresses(res.addresses)).catch(() => {});
        return;
      }
      const newAddr: Address = { ...addr, id: `addr-${Date.now()}` };
      setAddresses((prev) =>
        addr.isDefault ? [newAddr, ...prev.map((a) => ({ ...a, isDefault: false }))] : [...prev, newAddr]
      );
    },
    [user.isSignedIn, apiStatus]
  );

  const deleteAddress = useCallback(
    (id: string) => {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      if (user.isSignedIn && apiStatus === 'online') {
        api.deleteAddress(id).then((res) => setAddresses(res.addresses)).catch(() => {});
      }
    },
    [user.isSignedIn, apiStatus]
  );

  const setDefaultAddress = useCallback(
    (id: string) => {
      setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a.id === id })));
      if (user.isSignedIn && apiStatus === 'online') {
        api.setDefaultAddress(id).then((res) => setAddresses(res.addresses)).catch(() => {});
      }
    },
    [user.isSignedIn, apiStatus]
  );

  const addReview = useCallback(
    async (input: Omit<ProductReview, 'id' | 'date' | 'verified' | 'helpful'>) => {
      if (apiStatus === 'online') {
        try {
          const res = await api.addReview(input.productId, {
            author: input.author,
            rating: input.rating,
            title: input.title,
            comment: input.comment,
            language: input.language,
          });
          setReviews((prev) => [res.review, ...prev]);
          addToast('success', t('toastReviewAdded'));
          return;
        } catch {
          // fallback below
        }
      }
      const newReview: ProductReview = {
        ...input,
        id: `rev-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        verified: user.isSignedIn,
        helpful: 0,
      };
      setReviews((prev) => [newReview, ...prev]);
      addToast('success', t('toastReviewAdded'));
    },
    [apiStatus, user.isSignedIn, addToast, t]
  );

  const markReviewHelpful = useCallback(
    (reviewId: string) => {
      if (helpfulVotes.includes(reviewId)) return;
      setHelpfulVotes((prev) => [...prev, reviewId]);
      setReviews((prev) => prev.map((r) => (r.id === reviewId ? { ...r, helpful: r.helpful + 1 } : r)));
      addToast('info', t('markedHelpful'));
      if (apiStatus === 'online') {
        api.markReviewHelpful(reviewId).then((res) => {
          setReviews((prev) => prev.map((r) => (r.id === reviewId ? res.review : r)));
        }).catch(() => {});
      }
    },
    [helpfulVotes, apiStatus, addToast, t]
  );

  const getProductReviews = useCallback(
    (productId: string) => reviews.filter((r) => r.productId === productId),
    [reviews]
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      products,
      apiStatus,
      activeView,
      navigate,
      goHome,
      openCategory,
      openSearch,
      openDeals,
      openProduct,
      filters,
      setFilters,
      resetFilters,
      cart,
      savedForLater,
      cartCount,
      cartSubtotal,
      cartDiscount,
      appliedPromo,
      applyPromoCode,
      removePromoCode,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      saveForLater,
      moveToCart,
      removeSaved,
      wishlist,
      toggleWishlist,
      isWishlisted,
      recentlyViewed,
      orders,
      placeOrder,
      addresses,
      selectedLocation,
      setSelectedLocation,
      addAddress,
      deleteAddress,
      setDefaultAddress,
      user,
      authLoading,
      loginWithApi,
      registerWithApi,
      signOut,
      reviews,
      fetchProductReviews,
      addReview,
      markReviewHelpful,
      getProductReviews,
      isCartDrawerOpen,
      setCartDrawerOpen,
      isCategoryDrawerOpen,
      setCategoryDrawerOpen,
      isLocationModalOpen,
      setLocationModalOpen,
      isAuthModalOpen,
      setAuthModalOpen,
      quickViewProduct,
      setQuickViewProduct,
      toasts,
      addToast,
      dismissToast,
      cartBadgePop,
    }),
    [
      products, apiStatus, activeView, navigate, goHome, openCategory, openSearch, openDeals, openProduct,
      filters, resetFilters, cart, savedForLater, cartCount, cartSubtotal, cartDiscount,
      appliedPromo, applyPromoCode, removePromoCode, addToCart, updateCartQty,
      removeFromCart, clearCart, saveForLater, moveToCart, removeSaved, wishlist,
      toggleWishlist, isWishlisted, recentlyViewed, orders, placeOrder, addresses,
      selectedLocation, setSelectedLocation, addAddress, deleteAddress, setDefaultAddress,
      user, authLoading, loginWithApi, registerWithApi, signOut, reviews, fetchProductReviews,
      addReview, markReviewHelpful, getProductReviews, isCartDrawerOpen, isCategoryDrawerOpen,
      isLocationModalOpen, isAuthModalOpen, quickViewProduct, toasts, addToast, dismissToast, cartBadgePop,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
