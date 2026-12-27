import React from 'react';
import { I18nProvider } from './i18n/I18nContext';
import { ThemeProvider } from './theme/ThemeContext';
import { StoreProvider, useStore } from './store/StoreContext';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { CategoryDrawer } from './components/layout/CategoryDrawer';
import { HomeView } from './components/home/HomeView';
import { CatalogView } from './components/catalog/CatalogView';
import { ProductDetailView } from './components/product/ProductDetailView';
import { CartDrawer } from './components/cart/CartDrawer';
import { CartPage } from './components/cart/CartPage';
import { CheckoutView } from './components/checkout/CheckoutView';
import { AccountView } from './components/account/AccountView';
import { LocationModal } from './components/modals/LocationModal';
import { AuthModal } from './components/modals/AuthModal';
import { QuickViewModal } from './components/modals/QuickViewModal';
import { ToastContainer } from './components/common/ToastContainer';

const MarketplaceShell: React.FC = () => {
  const { activeView } = useStore();

  const renderMain = () => {
    switch (activeView.page) {
      case 'home':
        return <HomeView />;
      case 'catalog':
        return <CatalogView />;
      case 'deals':
        return <CatalogView isDealsMode />;
      case 'product':
        return <ProductDetailView productId={activeView.productId} />;
      case 'cart':
        return <CartPage />;
      case 'checkout':
        return <CheckoutView />;
      case 'account':
        return <AccountView tab={activeView.tab} />;
      default:
        return <HomeView />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#EAEDED] text-[#0F1111]">
      <Header />
      <main className="flex-1">{renderMain()}</main>
      <Footer />

      {/* Drawers & Modals */}
      <CategoryDrawer />
      <CartDrawer />
      <LocationModal />
      <AuthModal />
      <QuickViewModal />
      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <StoreProvider>
          <MarketplaceShell />
        </StoreProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

export default App;
