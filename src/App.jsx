import React, { useState, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { MarqueeBanner } from './components/MarqueeBanner';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { ProductModal } from './components/ProductModal';
import { ChatBot } from './components/ChatBot';
import { PromoModal } from './components/PromoModal';
import { CookieConsent } from './components/CookieConsent';
import { VideoSplash } from './components/VideoSplash';
import { FestivalTheme } from './components/festivals/FestivalTheme';
import { SEO } from './components/SEO';
import { PRIVATE_PAGE_TITLES } from './data/seoDefaults';

// Lazy load Pages (Code splitting). Login is lazy too, so the Google sign-in (Firebase) code is
// only downloaded by shoppers who open the sign-in page.
const Login = lazy(() => import('./pages/Login'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Home = lazy(() => import('./pages/Home').then(m => ({ default: m.Home || m.default })));
const Shop = lazy(() => import('./pages/Shop').then(m => ({ default: m.Shop || m.default })));
const Checkout = lazy(() => import('./pages/Checkout').then(m => ({ default: m.Checkout || m.default })));
const Admin = lazy(() => import('./pages/Admin').then(m => ({ default: m.Admin || m.default })));
const ProductDetails = lazy(() => import('./pages/ProductDetails').then(m => ({ default: m.ProductDetails || m.default })));
const Contact = lazy(() => import('./pages/Contact').then(m => ({ default: m.Contact || m.default })));
const About = lazy(() => import('./pages/About').then(m => ({ default: m.About || m.default })));
const Profile = lazy(() => import('./pages/Profile').then(m => ({ default: m.Profile || m.default })));
const TrackOrder = lazy(() => import('./pages/TrackOrder').then(m => ({ default: m.TrackOrder || m.default })));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy').then(m => ({ default: m.PrivacyPolicy || m.default })));
const TermsOfService = lazy(() => import('./pages/TermsOfService').then(m => ({ default: m.TermsOfService || m.default })));
const FAQ = lazy(() => import('./pages/FAQ').then(m => ({ default: m.FAQ || m.default })));
const CustomPage = lazy(() => import('./pages/CustomPage').then(m => ({ default: m.CustomPage || m.default })));
const NotFound = lazy(() => import('./pages/NotFound').then(m => ({ default: m.NotFound || m.default })));

// Account, checkout and admin screens get their own tab title and stay out of search results.
const privatePage = (key, page) => (
  <>
    <SEO title={PRIVATE_PAGE_TITLES[key]} noindex />
    {page}
  </>
);

// Global Error Boundary to prevent blank screens
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '80px 20px', textAlign: 'center', fontFamily: 'sans-serif' }}>
          <h2 style={{ color: '#e72c83', fontSize: '24px', fontWeight: '800' }}>Something went wrong</h2>
          <p style={{ color: '#615a75', fontSize: '15px', margin: '12px 0 24px' }}>
            {this.state.error?.message || 'An unexpected error occurred while rendering the page.'}
          </p>
          <button 
            onClick={() => window.location.reload()} 
            style={{ padding: '12px 28px', background: '#e72c83', color: '#fff', border: 'none', borderRadius: '30px', fontWeight: '700', cursor: 'pointer' }}
          >
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

// Lightweight fallback loader for lazy-loaded pages
const PageLoadingFallback = () => (
  <div style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '60vh',
    gap: '16px',
    fontFamily: 'var(--font-heading, sans-serif)'
  }}>
    <style>{`
      @keyframes page-loader-spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
      .page-loader-spinner {
        width: 40px;
        height: 40px;
        border: 3.5px solid rgba(231, 44, 131, 0.15);
        border-top-color: #e72c83;
        border-radius: 50%;
        animation: page-loader-spin 0.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
      }
    `}</style>
    <div className="page-loader-spinner" />
    <span style={{
      color: 'var(--color-text-muted)',
      fontSize: '14px',
      fontWeight: '600',
      letterSpacing: '0.5px'
    }}>Loading sweet treats...</span>
  </div>
);

function App() {
  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window !== 'undefined') {
      const search = window.location.search;
      // Allow URL parameter ?splash=true or ?intro=true to force intro video display
      if (search.includes('splash=true') || search.includes('intro=true')) {
        return true;
      }
      // Bypass splash screen if already shown in this session
      if (sessionStorage.getItem('lolly_shop_splash_shown') === 'true') {
        return false;
      }
      // Bypass splash screen entirely on auth, admin, checkout, profile and reset-password routes
      const pathname = window.location.pathname;
      if (['/login', '/reset-password', '/admin', '/checkout', '/profile'].some(path => pathname.startsWith(path))) {
        return false;
      }
    }
    // Bypass splash screen for search engine crawlers to prevent indexing empty tags
    if (typeof navigator !== 'undefined') {
      const isBot = /bot|googlebot|crawler|spider|robot|crawling/i.test(navigator.userAgent);
      if (isBot) return false;
    }
    // Bypass splash screen on very slow network conditions (slow-2g, 2g)
    const conn = typeof navigator !== 'undefined' && (navigator.connection || navigator.mozConnection || navigator.webkitConnection);
    if (conn) {
      if (conn.saveData) return false;
      const slowTypes = ['slow-2g', '2g'];
      if (slowTypes.includes(conn.effectiveType)) return false;
    }
    return true; // Show on full page load
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [activeModalProduct, setActiveModalProduct] = useState(null);

  React.useEffect(() => {
    const handleTriggerIntro = () => {
      sessionStorage.removeItem('lolly_shop_splash_shown');
      setShowSplash(true);
    };
    window.addEventListener('trigger-lolly-intro', handleTriggerIntro);
    return () => window.removeEventListener('trigger-lolly-intro', handleTriggerIntro);
  }, []);

  if (showSplash) {
    return <VideoSplash onComplete={() => setShowSplash(false)} />;
  }

  return (
    <StoreProvider>
      <ThemeInjector />
      <Router>
        <div className="app-layout">
          {/* Announcement Banner */}
          <MarqueeBanner />

          {/* Main sticky navigation */}
          <Navbar onCartOpen={() => setCartOpen(true)} />

          {/* Page Routing */}
          <ErrorBoundary>
            <Suspense fallback={<PageLoadingFallback />}>
              <Routes>
                <Route 
                  path="/" 
                  element={<Home onProductClick={(p) => setActiveModalProduct(p)} />} 
                />
                <Route 
                  path="/shop" 
                  element={<Shop onProductClick={(p) => setActiveModalProduct(p)} />} 
                />
                <Route 
                  path="/product/:id" 
                  element={<ProductDetails />} 
                />
                <Route 
                  path="/checkout" 
                  element={privatePage('checkout', <Checkout />)} 
                />
                <Route 
                  path="/contact" 
                  element={<Contact />} 
                />
                <Route 
                  path="/about" 
                  element={<About />} 
                />
                <Route 
                  path="/profile" 
                  element={privatePage('profile', <Profile />)} 
                />
                <Route 
                  path="/login" 
                  element={privatePage('login', <Login />)} 
                />
                <Route 
                  path="/reset-password" 
                  element={privatePage('reset-password', <ResetPassword />)} 
                />
                <Route 
                  path="/track-order/:id" 
                  element={privatePage('track-order', <TrackOrder />)} 
                />
                <Route 
                  path="/admin" 
                  element={privatePage('admin', <Admin />)} 
                />
                <Route 
                  path="/privacy" 
                  element={<PrivacyPolicy />} 
                />
                <Route 
                  path="/privacy-policy" 
                  element={<PrivacyPolicy />} 
                />
                <Route 
                  path="/terms" 
                  element={<TermsOfService />} 
                />
                <Route 
                  path="/terms-of-service" 
                  element={<TermsOfService />} 
                />
                <Route 
                  path="/faq" 
                  element={<FAQ />} 
                />
                <Route 
                  path="/page/:slug" 
                  element={<CustomPage />} 
                />
                <Route 
                  path="/pages/:slug" 
                  element={<CustomPage />} 
                />
                <Route 
                  path="/:slug" 
                  element={<CustomPage />} 
                />
                <Route 
                  path="*" 
                  element={<NotFound />} 
                />
              </Routes>
            </Suspense>
          </ErrorBoundary>

          {/* Footer shared across pages */}
          <Footer />

          {/* Persistent global widgets */}
          <CartDrawer 
            isOpen={cartOpen} 
            onClose={() => setCartOpen(false)} 
          />
          
          <ProductModal 
            product={activeModalProduct} 
            onClose={() => setActiveModalProduct(null)} 
          />

          <ChatBot />
          <PromoModal />
          <CookieConsent />

          {/* Festival look and pop-up — renders nothing unless a festival is switched on in
              Admin → Festival Themes */}
          <FestivalTheme />
        </div>
      </Router>
    </StoreProvider>
  );
}

const ThemeInjector = () => {
  const { settings } = useStore();
  const themeColors = settings?.themeColors || {
    primary: '#e72c83',
    secondary: '#f472b6',
    background: '#faf9fc',
    text: '#2d2645'
  };
  const fontFamily = settings?.fonts || 'Outfit, sans-serif';

  return (
    <style>{`
      :root {
        --color-primary: ${themeColors.primary || '#e72c83'} !important;
        --color-secondary: ${themeColors.secondary || '#f472b6'} !important;
        --color-bg: ${themeColors.background || '#faf9fc'} !important;
        --color-text: ${themeColors.text || '#2d2645'} !important;
        --font-primary: ${fontFamily} !important;
      }
      body {
        font-family: var(--font-primary) !important;
        background-color: var(--color-bg) !important;
        color: var(--color-text) !important;
      }
    `}</style>
  );
};

export default App;
