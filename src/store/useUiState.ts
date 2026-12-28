import { useState } from 'react';
import type { Product } from '../types';

export function useOverlayState() {
  const [isCartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [isCategoryDrawerOpen, setCategoryDrawerOpen] = useState(false);
  const [isLocationModalOpen, setLocationModalOpen] = useState(false);
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  return {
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
  };
}
