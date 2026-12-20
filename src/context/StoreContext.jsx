import React, { createContext, useContext, useState, useEffect } from 'react';
import { fallbackProducts } from '../data/fallbackProducts';
import { setAuthToken } from '../utils/apiClient';

const StoreContext = createContext();

const defaultInitialBrands = [
  { id: 'b-1', name: 'Bazooka', color: '#00aeef', svgType: 'bazooka' },
  { id: 'b-2', name: 'Chupa Chups', color: '#e20613', svgType: 'chupachups' },
  { id: 'b-3', name: "Hershey's", color: '#2a120e', svgType: 'hersheys' },
  { id: 'b-4', name: 'Reeses', color: '#f05a28', svgType: 'reeses' },
  { id: 'b-5', name: 'Walkers', color: '#ffffff', svgType: 'walkers' },
];

export const StoreProvider = ({ children }) => {
  const getCustomProductsFromStorage = () => {
    try {
      const saved = localStorage.getItem('lollyshop_custom_products');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  };

  const saveCustomProductToStorage = (product) => {
    try {
      const current = getCustomProductsFromStorage();
      const pid = String(product.id || product._id);
      const updated = [product, ...current.filter(p => String(p.id || p._id) !== pid)];
      localStorage.setItem('lollyshop_custom_products', JSON.stringify(updated));
    } catch (e) {}
  };

  const removeCustomProductFromStorage = (productId) => {
    try {
      const current = getCustomProductsFromStorage();
      const updated = current.filter(p => String(p.id || p._id) !== String(productId));
      localStorage.setItem('lollyshop_custom_products', JSON.stringify(updated));
    } catch (e) {}
  };

  const sanitizeProducts = (data) => {
    if (!Array.isArray(data)) return [];
    return data.map((p, idx) => {
      const validId = String(p.id || p._id || `p-item-${idx}`);
      return {
        ...p,
        id: validId,
        _id: p._id || validId
      };
    });
  };

  const [products, setProducts] = useState(() => {
    // Instant Hydration: load from cached products in localStorage for 0.0s instant display
    try {
      const cached = localStorage.getItem('lollyshop_cached_products');
      if (cached) {
        const parsed = JSON.parse(cached);
        const list = Array.isArray(parsed) ? parsed : (parsed.data || []);
        if (Array.isArray(list) && list.length > 0) {
          return sanitizeProducts(list);
        }
      }
    } catch (e) {}

    const customStorage = getCustomProductsFromStorage();
    const customMap = new Map(customStorage.map(p => [String(p.id || p._id), p]));
    const initial = fallbackProducts.map((p, i) => {
      const pid = String(p.id || `p-${i+1}`);
      return customMap.get(pid) || { ...p, id: pid, _id: p._id || pid };
    });
    const initialIds = new Set(initial.map(p => String(p.id || p._id)));
    const brandNewCustom = customStorage.filter(p => !initialIds.has(String(p.id || p._id)));
    return [...initial, ...brandNewCustom];
  });
  const [orders, setOrders] = useState([]);
  const [contactSubmissions, setContactSubmissions] = useState([]);
  const [brands, setBrands] = useState(() => {
    try {
      const cached = localStorage.getItem('lollyshop_cached_brands');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return defaultInitialBrands;
  });

  const [testimonials, setTestimonials] = useState(() => {
    try {
      const cached = localStorage.getItem('lollyshop_cached_testimonials');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return [];
  });

  const [settings, setSettings] = useState(() => {
    const defaultVal = {
      marqueeText: "🍬 NZ'S FAVOURITE LOLLY SHOP — DELIVERING SWEET TREATS NATIONWIDE!",
      heroSliderSettings: {
        autoPlay: true,
        interval: 5000,
        animationEffect: 'slide',
        showProgressBar: true,
        pauseOnHover: true
      },
      heroSlides: [
        {
          id: 'slide-1',
          enabled: true,
          heading: 'BEST LOLLY SHOP | NZ ONLINE STORE',
          subheading: "Buy Lollies Online NZ — New Zealand's Favourite Candy Store",
          description: "Indulge in our exquisite selection of bulk lollies, retro kiwi sweets, party pick & mix, and luxury chocolates. Freshly packed in Auckland and delivered straight to your door across NZ.",
          badgeText: '100% NZ Owned & Operated',
          buttonText: 'Explore Sweet Shop',
          buttonLink: '/shop',
          secondaryButtonText: 'Best Sellers',
          secondaryButtonLink: '#favourites',
          heroImage: '/hero_candy_display.png',
          themeGlow: 'glow-pink',
          floatingIcons: ['🍬', '🍭', '🍫', '🍑', '🍒'],
          infoCards: [
            { icon: '🍭', title: '100% Pure Joy', subtitle: 'Natural Fruit Extracts' },
            { icon: '🚚', title: 'Free Delivery', subtitle: 'Hamilton, New Zealand' }
          ]
        },
        {
          id: 'slide-2',
          enabled: true,
          heading: 'EXPLORE OUR SOUR | & CHEWY CANDIES',
          subheading: 'Mind-Blowing Sour Straps, Rings & Gummy Bears',
          description: 'Tantalize your taste buds with our extreme sour collection! From fizzy rainbow belts to mouth-watering sour peach rings, find your ultimate sour rush here.',
          badgeText: '🔥 Trending & Viral Sweets',
          buttonText: 'Shop Sour Sweets',
          buttonLink: '/shop?category=Sour%20Lollies',
          secondaryButtonText: 'View Collections',
          secondaryButtonLink: '/shop',
          heroImage: '/hero_sour_candy.jpg',
          themeGlow: 'glow-gold',
          floatingIcons: ['🍋', '⚡', '🍬', '💥', '🍭'],
          infoCards: [
            { icon: '⚡', title: 'Fizzy & Sour', subtitle: 'Real Fruit Flavours' },
            { icon: '🎉', title: 'Party Bundles', subtitle: 'Bulk Savings Available' }
          ]
        },
        {
          id: 'slide-3',
          enabled: true,
          heading: 'HAND-CRAFTED LUXURY | CHOCOLATES & TRUFFLES',
          subheading: 'Pure Decadence Delivered Nationwide Across NZ',
          description: 'Rich Belgian dark chocolate, creamy milk truffles, and artisanal hazelnut pralines. Perfect for luxury gifting or an indulgent everyday sweet treat.',
          badgeText: '🍫 Premium Gourmet Selection',
          buttonText: 'Explore Chocolates',
          buttonLink: '/shop?category=Chocolates',
          secondaryButtonText: 'Gift Boxes',
          secondaryButtonLink: '/shop',
          heroImage: '/hero_chocolate_display.jpg',
          themeGlow: 'glow-purple',
          floatingIcons: ['🍫', '✨', '🍩', '👑', '🍓'],
          infoCards: [
            { icon: '👑', title: 'Artisanal Quality', subtitle: 'Master Confectioners' },
            { icon: '🎁', title: 'Luxury Packaging', subtitle: 'Ready for Gifting' }
          ]
        }
      ],
      popupOffer: {
        enabled: true,
        delay: 3000,
        title: "🎉 Special Sweet Deal!",
        description: "Get 15% off on all sour gummies this weekend. Use code at checkout!",
        code: "SOUR15",
        image: ""
      },
      shopFilters: {
        maxPrice: 200
      }
    };
    try {
      const cached = localStorage.getItem('lollyshop_cached_settings');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === 'object') return { ...defaultVal, ...parsed };
      }
    } catch (e) {}
    return defaultVal;
  });
  
  const [categories, setCategories] = useState(() => {
    try {
      const cached = localStorage.getItem('lollyshop_cached_categories');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return [];
  });
  const [mediaList, setMediaList] = useState([]);

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('hc_cart');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('hc_theme') || 'light';
  });

  const [offers, setOffers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [blogPosts, setBlogPosts] = useState([]);
  const [redirects, setRedirects] = useState([]);
  const [newsletterSubscribers, setNewsletterSubscribers] = useState([]);
  const [customPages, setCustomPages] = useState([]);
  const [staffUsers, setStaffUsers] = useState([]);
  const [systemStatus, setSystemStatus] = useState({ dbStatus: 'Connected', uptime: '0s', memoryUsage: '0 MB', apiStatus: 'Operational' });
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);

  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('hc_currentUser');
    return saved ? JSON.parse(saved) : null;
  });

  // Fast Mount Fetch: Only request public storefront data for shoppers to guarantee ultra-fast initial load
  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchBrands();
    fetchSettings();
    fetchTestimonials();
    fetchOffers();
    fetchCustomPages();
    fetchBlogPosts();

    // Admin/Staff only endpoints - fetched exclusively when staff/admin is authenticated
    if (currentUser?.role && currentUser.role !== 'user') {
      fetchOrders();
      fetchContacts();
      fetchAuditLogs();
      fetchNewsletterSubscribers();
      fetchStaffUsers();
      fetchSystemStatus();
      fetchMediaList();
      fetchRedirects();
    }
  }, [currentUser?.role]);

  // Signed-in customers: load only their own orders (GET /api/my-orders, which checks the
  // session token) for the Profile page's order history. The full list at /api/orders is
  // staff-only and is loaded by the effect above. Signing out clears whatever orders this
  // browser was holding.
  const currentRole = currentUser?.role;
  const currentEmail = currentUser?.email;
  useEffect(() => {
    if (currentRole && currentRole !== 'user') return;
    setOrders([]);
    if (currentRole !== 'user' || !currentEmail) return;
    let cancelled = false;
    fetch('/api/my-orders')
      .then(res => res.json())
      .then(data => {
        if (!cancelled && Array.isArray(data)) setOrders(data);
      })
      .catch(err => console.error('Error fetching your orders:', err));
    return () => {
      cancelled = true;
    };
  }, [currentRole, currentEmail]);

  // Real-time polling:
  // Shoppers refresh storefront periodically without hammering the database.
  // Admin-only polling runs strictly when staff/admin is logged in.
  useEffect(() => {
    const isStaff = !!currentUser?.role && currentUser.role !== 'user';

    const publicPoll = setInterval(() => {
      fetchProducts();
      fetchTestimonials();
    }, 30000);

    let adminPoll;
    if (isStaff) {
      adminPoll = setInterval(() => {
        fetchOrders();
        fetchContacts();
        fetchNewsletterSubscribers();
        fetchAuditLogs();
        fetchSystemStatus();
      }, 5000);
    }

    return () => {
      clearInterval(publicPoll);
      if (adminPoll) clearInterval(adminPoll);
    };
  }, [currentUser?.role]);

  const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      const data = await res.json();
      if (res.ok && data) {
        setSettings(data);
        try {
          localStorage.setItem('lollyshop_cached_settings', JSON.stringify(data));
        } catch (e) {}
      }
    } catch (err) {
      console.error('Error fetching settings from server:', err);
    }
  };

  const updateSettings = async (newSettings) => {
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': currentUser?.role || '',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || [])
        },
        body: JSON.stringify(newSettings)
      });
      const data = await res.json();
      setSettings(data);
      try {
        localStorage.setItem('lollyshop_cached_settings', JSON.stringify(data));
      } catch (e) {}
      return data;
    } catch (err) {
      console.error('Error updating settings:', err);
      throw err;
    }
  };

  // Saves the festival themes from the admin panel (which festival is on, each festival's
  // extras and its pop-up). It calls its own small endpoint so only the `festivalThemes` field
  // is written — the rest of the settings are never re-sent, which means a stale copy in this
  // browser can't overwrite anything else.
  const updateFestivalThemes = async (nextThemes) => {
    const res = await fetch('/api/settings/festival-themes', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-User-Role': currentUser?.role || '',
        'X-User-Permissions': JSON.stringify(currentUser?.permissions || [])
      },
      body: JSON.stringify(nextThemes)
    });

    let data = null;
    try {
      data = await res.json();
    } catch {
      // Not JSON (e.g. a proxy error page) — handled just below as a failed save.
    }
    if (res.status === 401 || res.status === 403) {
      // The server only trusts the signed session token it issued at login. The admin screens
      // can still be open without a valid one: the token expires after 7 days while the saved
      // login stays in this browser, and the offline/demo login never gets a token at all.
      // Flag it so the screen can offer "log in again" instead of a cryptic permission error.
      const err = new Error('The server refused the change because this browser is not signed in with a valid admin session.');
      err.code = 'NOT_SIGNED_IN';
      throw err;
    }
    if (!res.ok || !data?.festivalThemes) {
      throw new Error(data?.message || `Could not save the festival themes (HTTP ${res.status})`);
    }

    const saved = data.festivalThemes;
    setSettings(prev => ({ ...prev, festivalThemes: saved }));
    try {
      const cached = JSON.parse(localStorage.getItem('lollyshop_cached_settings') || 'null');
      if (cached && typeof cached === 'object') {
        localStorage.setItem('lollyshop_cached_settings', JSON.stringify({ ...cached, festivalThemes: saved }));
      }
    } catch {
      // The local cache is only a speed-up for the next page load; safe to skip if unavailable.
    }

    // /api/settings is served with a 60s browser cache. Re-request it bypassing that cache so
    // this browser's stored copy is replaced too — otherwise the next page load here could
    // briefly fall back to the old festival state.
    fetch('/api/settings', { cache: 'reload' }).catch(() => {});

    return saved;
  };

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const sanitized = sanitizeProducts(data);
          setProducts(prevProducts => {
            if (JSON.stringify(prevProducts) === JSON.stringify(sanitized)) {
              return prevProducts;
            }
            return sanitized;
          });

          // Save fresh products to localStorage for instant 0.0s future rehydration
          try {
            localStorage.setItem('lollyshop_cached_products', JSON.stringify(sanitized));
          } catch (e) {}

          // Sync localStorage and remove any items that were deleted from server
          try {
            const serverIds = new Set(sanitized.map(p => String(p.id || p._id)));
            const customStorage = getCustomProductsFromStorage();
            const validCustom = customStorage.filter(p => serverIds.has(String(p.id || p._id)));
            if (validCustom.length !== customStorage.length) {
              localStorage.setItem('lollyshop_custom_products', JSON.stringify(validCustom));
            }
          } catch (e) {}

          // Remove any deleted products from user's shopping cart
          setCart(prevCart => {
            const serverIds = new Set(sanitized.map(p => String(p.id || p._id)));
            const validCart = prevCart.filter(item => serverIds.has(String(item.id || item._id)));
            if (validCart.length !== prevCart.length) {
              return validCart;
            }
            return prevCart;
          });
          return;
        }
      }
    } catch (err) {
      console.error('Error fetching products from server:', err);
    }
  };

  const fetchBrands = async () => {
    try {
      const res = await fetch('/api/brands');
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setBrands(data);
        try {
          localStorage.setItem('lollyshop_cached_brands', JSON.stringify(data));
        } catch (e) {}
      } else {
        setBrands(defaultInitialBrands);
      }
    } catch (err) {
      console.error('Error fetching brands from server:', err);
      setBrands(defaultInitialBrands);
    }
  };

  const fetchOrders = async () => {
    try {
      const headers = {};
      if (currentUser?.role === 'admin') {
        headers['X-User-Role'] = 'admin';
        headers['X-User-Permissions'] = JSON.stringify(currentUser?.permissions || []);
      }
      const res = await fetch('/api/orders', { headers });
      const data = await res.json();
      if (Array.isArray(data)) {
        setOrders(data);
      }
    } catch (err) {
      console.error('Error fetching orders from server:', err);
    }
  };

  const fetchContacts = async () => {
    try {
      const res = await fetch('/api/contacts');
      const data = await res.json();
      if (Array.isArray(data)) {
        setContactSubmissions(data);
      }
    } catch (err) {
      console.error('Error retrieving contact requests:', err);
    }
  };

  const fetchTestimonials = async () => {
    try {
      const res = await fetch('/api/testimonials');
      const data = await res.json();
      if (Array.isArray(data)) {
        setTestimonials(data);
        try {
          localStorage.setItem('lollyshop_cached_testimonials', JSON.stringify(data));
        } catch (e) {}
      }
    } catch (err) {
      console.error('Error fetching testimonials from server:', err);
    }
  };

  // LocalStorage Persistences
  useEffect(() => {
    localStorage.setItem('hc_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('hc_theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('hc_currentUser', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('hc_currentUser');
    }
  }, [currentUser]);

  // Cart operations
  const getWeightPrice = (product, weight) => {
    if (product.weightPrices && product.weightPrices[weight]) {
      return Number(product.weightPrices[weight]);
    }
    if (weight === '250g') return Number((product.price * 2.2).toFixed(2));
    if (weight === '500g') return Number((product.price * 4.0).toFixed(2));
    if (weight === '1kg') return Number((product.price * 7.5).toFixed(2));
    return product.price;
  };

  const getDefaultWeight = (product) => {
    if (product?.weightPrices && Object.keys(product.weightPrices).length > 0) {
      return Object.keys(product.weightPrices)[0];
    }
    return '100g';
  };

  const addToCart = (product, quantity = 1, weight) => {
    const resolvedWeight = weight || getDefaultWeight(product);
    const weightPrice = getWeightPrice(product, resolvedWeight);

    setCart(prevCart => {
      const existing = prevCart.find(item => item.id === product.id && item.selectedWeight === resolvedWeight);
      if (existing) {
        return prevCart.map(item =>
          (item.id === product.id && item.selectedWeight === resolvedWeight)
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prevCart, { ...product, price: weightPrice, selectedWeight: resolvedWeight, quantity }];
    });
  };

  const updateCartQty = (productId, weight, quantity) => {
    if (quantity <= 0) {
      setCart(prevCart => prevCart.filter(item => !(item.id === productId && item.selectedWeight === weight)));
    } else {
      setCart(prevCart =>
        prevCart.map(item =>
          (item.id === productId && item.selectedWeight === weight) ? { ...item, quantity } : item
        )
      );
    }
  };

  const removeFromCart = (productId, weight) => {
    setCart(prevCart =>
      prevCart.filter(item => !(item.id === productId && item.selectedWeight === weight))
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  const getCartCount = () => {
    return cart.reduce((count, item) => count + item.quantity, 0);
  };

  // Admin / DB Operations
  const addProduct = async (productData) => {
    const payload = {
      ...productData,
      inStock: productData.inStock !== undefined ? productData.inStock : true
    };
    let added = null;
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const data = await res.json();
        if (data && !data.error) {
          added = sanitizeProducts([data])[0];
        }
      }
    } catch (error) {
      console.warn('Network notice adding product to DB:', error);
    }

    if (!added) {
      const localId = `p-${Date.now()}`;
      added = {
        id: localId,
        _id: localId,
        ...payload,
        quantity: payload.quantity !== undefined ? Number(payload.quantity) : 50,
        createdAt: new Date().toISOString()
      };
    }

    saveCustomProductToStorage(added);
    setProducts(prev => [added, ...prev.filter(p => String(p.id || p._id) !== String(added.id || added._id))]);
    return added;
  };

  const updateProduct = async (productId, updates) => {
    let sanitized = null;
    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        const data = await res.json();
        if (data && !data.error) {
          sanitized = sanitizeProducts([data])[0];
        }
      }
    } catch (error) {
      console.warn('Error updating product on server:', error);
    }

    let updatedResult = sanitized;
    setProducts(prev => prev.map(p => {
      if (String(p.id || p._id) === String(productId)) {
        const updated = { ...p, ...updates, ...(sanitized || {}) };
        if (Array.isArray(updates.images)) {
          updated.images = updates.images;
        }
        if (updates.image !== undefined) {
          updated.image = updates.image;
        }
        if (updates.weightImages !== undefined) {
          updated.weightImages = updates.weightImages;
        }
        updatedResult = updated;
        saveCustomProductToStorage(updated);
        return updated;
      }
      return p;
    }));
    return updatedResult;
  };

  const deleteProduct = async (productId) => {
    const pid = String(productId);
    removeCustomProductFromStorage(pid);
    setProducts(prev => prev.filter(p => String(p.id) !== pid && String(p._id) !== pid));
    setCart(prev => prev.filter(item => String(item.id) !== pid && String(item._id) !== pid));
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(pid)}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchProducts();
      }
    } catch (error) {
      console.error('Error deleting product from DB:', error);
    }
    return { success: true };
  };

  const updateProductStock = async (productId, inStock) => {
    try {
      const res = await fetch(`/api/products/${productId}/stock`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inStock })
      });
      const data = await res.json();
      setProducts(prev =>
        prev.map(p => (String(p.id || p._id) === String(productId) ? { ...p, inStock: data.inStock, quantity: data.quantity } : p))
      );
    } catch (error) {
      console.error('Error toggling stock in DB:', error);
    }
  };

  const updateProductQuantity = async (productId, quantity) => {
    try {
      const res = await fetch(`/api/products/${productId}/quantity`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity })
      });
      const data = await res.json();
      setProducts(prev =>
        prev.map(p => (String(p.id || p._id) === String(productId) ? { ...p, quantity: data.quantity, inStock: data.inStock } : p))
      );
      return data;
    } catch (error) {
      console.error('Error updating quantity in DB:', error);
    }
  };

  const addProductReview = async (productId, reviewData) => {
    try {
      const res = await fetch(`/api/products/${productId}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewData)
      });
      const data = await res.json();
      if (res.ok && data) {
        setProducts(prev => prev.map(p => (String(p.id || p._id) === String(productId) || String(p.id || p._id) === String(data.id || data._id)) ? data : p));
        return data;
      }
    } catch (error) {
      console.error('Error adding product review:', error);
    }
  };

  const addTestimonial = async (testimonialData) => {
    try {
      const res = await fetch('/api/testimonials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(testimonialData)
      });
      const data = await res.json();
      setTestimonials(prev => [data, ...prev]);
      return data;
    } catch (error) {
      console.error('Error adding testimonial to DB:', error);
    }
  };

  const deleteProductReview = async (productId, reviewId) => {
    try {
      const res = await fetch(`/api/products/${productId}/reviews/${reviewId}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (res.ok && data) {
        setProducts(prev => prev.map(p => (String(p.id || p._id) === String(productId) || String(p.id || p._id) === String(data.id || data._id)) ? data : p));
        return data;
      }
    } catch (error) {
      console.error('Error deleting product review:', error);
    }
  };

  const deleteTestimonial = async (testimonialId) => {
    try {
      await fetch(`/api/testimonials/${testimonialId}`, {
        method: 'DELETE'
      });
      setTestimonials(prev => prev.filter(t => String(t.id || t._id) !== String(testimonialId)));
    } catch (error) {
      console.error('Error deleting testimonial:', error);
    }
  };

  const addBrand = async (brandData) => {
    try {
      const res = await fetch('/api/brands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(brandData)
      });
      const data = await res.json();
      setBrands(prev => [...prev, data]);
    } catch (error) {
      console.error('Error adding brand to DB:', error);
    }
  };

  const deleteBrand = async (brandId) => {
    try {
      await fetch(`/api/brands/${brandId}`, { method: 'DELETE' });
      setBrands(prev => prev.filter(b => b.id !== brandId));
    } catch (error) {
      console.error('Error deleting brand from DB:', error);
    }
  };

  const updateBrand = async (brandId, updates) => {
    try {
      const res = await fetch(`/api/brands/${brandId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      setBrands(prev => prev.map(b => b.id === brandId ? data : b));
    } catch (error) {
      console.error('Error updating brand in DB:', error);
    }
  };

  const placeOrder = async (customerDetails, orderTotal, shippingFee = 19) => {
    const newOrder = {
      id: `ORD-${Date.now().toString().slice(-6)}`,
      date: new Date().toLocaleDateString('en-NZ', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      }),
      items: [...cart],
      total: orderTotal !== undefined ? orderTotal : (getCartTotal() + shippingFee),
      shipping: shippingFee,
      customer: {
        ...customerDetails,
        postalCode: customerDetails.zip || customerDetails.postalCode || ''
      },
      userEmail: currentUser?.email || '',
      status: 'Pending'
    };

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newOrder)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Server error occurred while creating your order.');
      }
      setOrders(prev => [data, ...prev]);
      clearCart();
      return data;
    } catch (error) {
      console.error('Error placing order:', error);
      throw error;
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      const headers = { 
        'Content-Type': 'application/json',
        'X-User-Role': currentUser?.role || 'admin',
        'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
        'X-User-Email': currentUser?.email || '',
        'X-User-Name': currentUser?.name || ''
      };
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      setOrders(prev =>
        prev.map(ord => (ord.id === orderId ? { ...ord, status: data.status } : ord))
      );
    } catch (error) {
      console.error('Error updating order status:', error);
    }
  };

  const updateOrderDelivery = async (orderId, deliveryCompany, deliveryReference) => {
    try {
      const headers = { 
        'Content-Type': 'application/json',
        'X-User-Role': currentUser?.role || 'admin',
        'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
        'X-User-Email': currentUser?.email || '',
        'X-User-Name': currentUser?.name || ''
      };
      const res = await fetch(`/api/orders/${orderId}/delivery`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ deliveryCompany, deliveryReference })
      });
      const data = await res.json();
      setOrders(prev =>
        prev.map(ord => (ord.id === orderId ? { ...ord, ...data } : ord))
      );
      return data;
    } catch (error) {
      console.error('Error updating order delivery tracking:', error);
    }
  };

  const removeOrderItem = async (orderId, itemId, selectedWeight) => {
    try {
      const headers = { 
        'Content-Type': 'application/json',
        'X-User-Role': currentUser?.role || 'admin',
        'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
        'X-User-Email': currentUser?.email || '',
        'X-User-Name': currentUser?.name || ''
      };
      const res = await fetch(`/api/orders/${orderId}/remove-item`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ itemId, selectedWeight })
      });
      const data = await res.json();
      setOrders(prev =>
        prev.map(ord => (ord.id === orderId ? data : ord))
      );
      return data;
    } catch (error) {
      console.error('Error removing item from order:', error);
    }
  };

  const deleteOrder = async (orderId) => {
    try {
      const headers = { 
        'Content-Type': 'application/json',
        'X-User-Role': currentUser?.role || 'admin',
        'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
        'X-User-Email': currentUser?.email || '',
        'X-User-Name': currentUser?.name || ''
      };
      const res = await fetch(`/api/orders/${orderId}`, { method: 'DELETE', headers });
      if (!res.ok) throw new Error('Failed to delete order');
      setOrders(prev => prev.filter(ord => ord.id !== orderId));
      return true;
    } catch (error) {
      console.error('Error deleting order:', error);
      return false;
    }
  };

  const clearAllOrders = async () => {
    try {
      const headers = { 
        'Content-Type': 'application/json',
        'X-User-Role': currentUser?.role || 'admin',
        'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
        'X-User-Email': currentUser?.email || '',
        'X-User-Name': currentUser?.name || ''
      };
      const res = await fetch('/api/orders', { method: 'DELETE', headers });
      if (!res.ok) throw new Error('Failed to clear orders');
      setOrders([]);
      return true;
    } catch (error) {
      console.error('Error clearing all orders:', error);
      return false;
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      const data = await res.json();
      if (Array.isArray(data)) {
        setCategories(data);
        try {
          localStorage.setItem('lollyshop_cached_categories', JSON.stringify(data));
        } catch (e) {}
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const fetchMediaList = async () => {
    try {
      const res = await fetch('/api/media');
      const data = await res.json();
      if (Array.isArray(data)) {
        setMediaList(data);
      }
    } catch (err) {
      console.error('Error fetching media:', err);
    }
  };

  const addCategory = async (catData) => {
    const payload = typeof catData === 'string' ? {
      name: catData,
      description: `All sweets in the ${catData} collection`,
      image: '',
      banner: '',
      displayOrder: categories.length,
      enabled: true
    } : catData;

    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': currentUser?.role || '',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || [])
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        await fetchCategories();
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  const updateCategory = async (id, catData) => {
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': currentUser?.role || '',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || [])
        },
        body: JSON.stringify(catData)
      });
      if (res.ok) {
        await fetchCategories();
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  const deleteCategory = async (id) => {
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: 'DELETE',
        headers: {
          'X-User-Role': currentUser?.role || '',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || [])
        }
      });
      if (res.ok) {
        await fetchCategories();
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  const uploadMedia = async (filename, contentType, base64Data) => {
    try {
      const res = await fetch('/api/media', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': currentUser?.role || '',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || [])
        },
        body: JSON.stringify({ filename, contentType, base64Data })
      });
      const data = await res.json();
      if (res.ok) {
        await fetchMediaList();
        return data;
      }
      throw new Error(data.message || 'Upload error');
    } catch (e) {
      console.error(e);
      throw e;
    }
  };

  const deleteMedia = async (filename) => {
    try {
      const res = await fetch(`/api/media/${filename}`, {
        method: 'DELETE',
        headers: {
          'X-User-Role': currentUser?.role || '',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || [])
        }
      });
      if (res.ok) {
        await fetchMediaList();
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  const addContactSubmission = async (submission) => {
    const newSubmission = {
      ...submission,
      submittedAt: submission.submittedAt || new Date().toLocaleString('en-NZ')
    };

    try {
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSubmission)
      });
      const data = await res.json();
      setContactSubmissions(prev => [data, ...prev]);
      return { success: true, submission: data };
    } catch (error) {
      console.error('Error adding contact submission:', error);
      return { error: error.message };
    }
  };

  const deleteContactSubmission = async (id) => {
    try {
      const res = await fetch(`/api/contacts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setContactSubmissions(prev => prev.filter(s => String(s.id || s._id) !== String(id)));
        return { success: true };
      }
    } catch (error) {
      console.error('Error deleting contact submission:', error);
    }
  };

  const login = async (username, password) => {
    const u = String(username || '').trim().toLowerCase();
    const p = String(password || '').trim();

    // True only when the request never got an answer from the shop's API: the fetch itself
    // failed (offline, server down), or a proxy in front of it replied with a non-JSON error
    // page (e.g. 502/504 from Caddy, or the empty 500 Vite's dev proxy sends when the API
    // isn't running). Any JSON answer came from the API itself and is final.
    let backendUnreachable = false;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u, password: p })
      });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json().catch(() => null);
        if (data && data.success && data.user) {
          setAuthToken(data.token || null);
          setCurrentUser(data.user);
          return { success: true, user: data.user };
        }
        // The server answered and said no (wrong password, unknown user, server error).
        // Never fall through to the demo login below after a rejection.
        return {
          success: false,
          message: (data && data.message) || 'Invalid username or password. Please check your credentials.'
        };
      }
      if (res.status < 500) {
        return { success: false, message: 'Could not sign in right now. Please try again in a moment.' };
      }
      backendUnreachable = true;
    } catch (error) {
      console.warn('Could not reach the login server:', error);
      backendUnreachable = true;
    }

    // Development-only offline/demo fallback, used only when the backend could not be reached
    // at all (see backendUnreachable above). Production builds never include it: there
    // import.meta.env.DEV is false and the bundler drops this whole block. It never issues a
    // session token, so it cannot grant real access to protected admin API endpoints — it just
    // lets the local UI render as a demo session. Only exact, known demo passwords are
    // accepted; do NOT widen this to "any password of length N".
    if (import.meta.env.DEV && backendUnreachable) {
      if (u === 'admin' || u === 'admin@lollyshop.co.nz') {
        if (p === 'admin' || p === 'admin123' || p === 'lollyshop2026') {
          const adminUser = {
            name: 'Lolly Shop Admin',
            email: 'admin@lollyshop.co.nz',
            role: 'admin',
            permissions: ['dashboard', 'products', 'orders', 'customers', 'settings', 'promotions', 'analytics', 'content']
          };
          setAuthToken(null);
          setCurrentUser(adminUser);
          return { success: true, user: adminUser };
        } else {
          return { success: false, message: 'Invalid password for admin user' };
        }
      }

      if (u === 'user' || u === 'john@gmail.com') {
        const normalUser = { name: 'John Doe', email: 'john@gmail.com', role: 'user' };
        setAuthToken(null);
        setCurrentUser(normalUser);
        return { success: true, user: normalUser };
      }
    }

    return { success: false, message: 'Could not reach the server to sign you in. Please check your connection and try again.' };
  };

  // googleUser: { idToken, displayName } from a completed Firebase Google sign-in. The server
  // only accepts the Firebase ID token (it verifies Google's signature and reads the email from
  // it), so there is no way to sign in by typing an email address, and no offline fallback.
  const loginWithGoogle = async (googleUser) => {
    const idToken = googleUser?.idToken;
    const name = googleUser?.displayName || googleUser?.name || '';
    if (!idToken) {
      return { success: false, message: 'Google sign-in did not complete. Please try again.' };
    }

    try {
      const res = await fetch('/api/auth/google-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken, name })
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && data.user) {
        setAuthToken(data.token || null);
        setCurrentUser(data.user);
        return { success: true, user: data.user };
      }
      return { success: false, message: data?.message || 'Google sign-in failed. Please try again.' };
    } catch (error) {
      console.warn('Could not reach the server for Google sign-in:', error);
      return { success: false, message: 'Could not reach the server to sign you in. Please check your connection and try again.' };
    }
  };

  const updateProfile = async (profileData) => {
    try {
      const payload = { ...profileData };
      if (!payload.email && currentUser?.email) {
        payload.email = currentUser.email;
      }
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setCurrentUser(data.user);
        // Also update local storage if it's there
        localStorage.setItem('user', JSON.stringify(data.user));
        return { success: true, user: data.user };
      }
      return { success: false, message: data.message };
    } catch (error) {
      console.error('Update profile error:', error);
      return { success: false, message: 'Server connection error during profile update' };
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setAuthToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  const register = async (name, email, password) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });
      const data = await res.json();
      if (data.success) {
        setAuthToken(data.token || null);
        setCurrentUser(data.user);
        return { success: true, user: data.user };
      }
      return { success: false, message: data.message };
    } catch (error) {
      console.error('Registration request error:', error);
      return { success: false, message: 'Server connection error during registration' };
    }
  };

  const forgotPassword = async (email) => {
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      return data;
    } catch (error) {
      console.error('Forgot password request error:', error);
      return { success: false, message: 'Server connection error' };
    }
  };

  const verifyResetToken = async (token) => {
    try {
      const res = await fetch(`/api/auth/verify-reset-token?token=${encodeURIComponent(token)}`);
      const data = await res.json();
      return data;
    } catch (error) {
      console.error('Verify reset token error:', error);
      return { success: false, message: 'Server connection error' };
    }
  };

  // Password reset now requires the single-use token emailed to the account holder —
  // the server no longer accepts a bare email address as proof of ownership.
  const resetPassword = async (token, password) => {
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      });
      const data = await res.json();
      return data;
    } catch (error) {
      console.error('Reset password error:', error);
      return { success: false, message: 'Server connection error' };
    }
  };

  // ── ENTERPRISE OFFERS CRUD ──
  const fetchOffers = async () => {
    try {
      const res = await fetch('/api/offers');
      const data = await res.json();
      if (Array.isArray(data)) setOffers(data);
    } catch (e) {
      console.error(e);
    }
  };

  const addOffer = async (offerData) => {
    try {
      const res = await fetch('/api/offers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        },
        body: JSON.stringify(offerData)
      });
      const data = await res.json();
      if (res.ok) {
        setOffers(prev => [data, ...prev]);
        return data;
      }
    } catch (e) {
      console.error(e);
    }
  };

  const updateOffer = async (id, updates) => {
    try {
      const res = await fetch(`/api/offers/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (res.ok) {
        setOffers(prev => prev.map(o => o.id === id ? data : o));
        return data;
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteOffer = async (id) => {
    try {
      const res = await fetch(`/api/offers/${id}`, {
        method: 'DELETE',
        headers: {
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        }
      });
      if (res.ok) {
        setOffers(prev => prev.filter(o => o.id !== id));
        return true;
      }
    } catch (e) {
      console.error(e);
    }
  };

  // ── AUDIT LOGS ──
  const fetchAuditLogs = async () => {
    try {
      const res = await fetch('/api/audit-logs');
      const data = await res.json();
      if (Array.isArray(data)) setAuditLogs(data);
    } catch (e) {
      console.error(e);
    }
  };

  // ── BLOG POSTS CRUD ──
  const fetchBlogPosts = async () => {
    try {
      const res = await fetch('/api/blogposts');
      const data = await res.json();
      if (Array.isArray(data)) setBlogPosts(data);
    } catch (e) {
      console.error(e);
    }
  };

  const addBlogPost = async (postData) => {
    try {
      const res = await fetch('/api/blogposts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        },
        body: JSON.stringify(postData)
      });
      const data = await res.json();
      if (res.ok) {
        setBlogPosts(prev => [data, ...prev]);
        return data;
      }
    } catch (e) {
      console.error(e);
    }
  };

  const updateBlogPost = async (id, updates) => {
    try {
      const res = await fetch(`/api/blogposts/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (res.ok) {
        setBlogPosts(prev => prev.map(p => p.id === id ? data : p));
        return data;
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteBlogPost = async (id) => {
    try {
      const res = await fetch(`/api/blogposts/${id}`, {
        method: 'DELETE',
        headers: {
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        }
      });
      if (res.ok) {
        setBlogPosts(prev => prev.filter(p => p.id !== id));
        return true;
      }
    } catch (e) {
      console.error(e);
    }
  };

  // ── REDIRECTS CRUD ──
  const fetchRedirects = async () => {
    try {
      const res = await fetch('/api/redirects');
      const data = await res.json();
      if (Array.isArray(data)) setRedirects(data);
    } catch (e) {
      console.error(e);
    }
  };

  const addRedirect = async (redirectData) => {
    try {
      const res = await fetch('/api/redirects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        },
        body: JSON.stringify(redirectData)
      });
      const data = await res.json();
      if (res.ok) {
        setRedirects(prev => [data, ...prev]);
        return data;
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteRedirect = async (id) => {
    try {
      const res = await fetch(`/api/redirects/${id}`, {
        method: 'DELETE',
        headers: {
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        }
      });
      if (res.ok) {
        setRedirects(prev => prev.filter(r => r.id !== id));
        return true;
      }
    } catch (e) {
      console.error(e);
    }
  };

  // ── NEWSLETTER SUBSCRIBERS ──
  const fetchNewsletterSubscribers = async () => {
    try {
      const res = await fetch('/api/newsletter-subscribers');
      const data = await res.json();
      if (Array.isArray(data)) setNewsletterSubscribers(data);
    } catch (e) {
      console.error(e);
    }
  };

  const addNewsletterSubscriber = async (email) => {
    try {
      const cleanEmail = (email || '').trim().toLowerCase();
      const res = await fetch('/api/newsletter-subscribers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail })
      });
      const data = await res.json();
      if (res.ok) {
        if (!data.alreadySubscribed) {
          setNewsletterSubscribers(prev => [data, ...(prev || []).filter(s => (s.email || '').toLowerCase() !== cleanEmail)]);
        }
        return data;
      }
      return { error: data.message || 'Failed to subscribe' };
    } catch (e) {
      console.error(e);
      return { error: 'Network error. Please try again.' };
    }
  };

  const deleteNewsletterSubscriber = async (id) => {
    try {
      const res = await fetch(`/api/newsletter-subscribers/${id}`, {
        method: 'DELETE',
        headers: {
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        }
      });
      if (res.ok) {
        setNewsletterSubscribers(prev => (prev || []).filter(s => String(s.id || s._id) !== String(id)));
        return true;
      }
      const data = await res.json();
      return { error: data.message || 'Error deleting subscriber' };
    } catch (e) {
      console.error(e);
      return { error: 'Network error.' };
    }
  };

  // ── CUSTOM PAGES CRUD ──
  const fetchCustomPages = async () => {
    try {
      const res = await fetch('/api/custom-pages');
      const data = await res.json();
      if (Array.isArray(data)) setCustomPages(data);
    } catch (e) {
      console.error(e);
    }
  };

  const addCustomPage = async (pageData) => {
    try {
      const res = await fetch('/api/custom-pages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        },
        body: JSON.stringify(pageData)
      });
      const data = await res.json();
      if (res.ok) {
        setCustomPages(prev => [data, ...prev]);
        return data;
      }
    } catch (e) {
      console.error(e);
    }
  };

  const updateCustomPage = async (id, updates) => {
    try {
      const res = await fetch(`/api/custom-pages/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (res.ok) {
        setCustomPages(prev => prev.map(p => p.id === id ? data : p));
        return data;
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteCustomPage = async (id) => {
    try {
      const res = await fetch(`/api/custom-pages/${id}`, {
        method: 'DELETE',
        headers: {
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        }
      });
      if (res.ok) {
        setCustomPages(prev => prev.filter(p => p.id !== id));
        return true;
      }
    } catch (e) {
      console.error(e);
    }
  };

  // ── STAFF USERS CRUD ──
  const fetchStaffUsers = async () => {
    try {
      const res = await fetch('/api/users/staff', {
        headers: {
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        }
      });
      const data = await res.json();
      if (Array.isArray(data)) setStaffUsers(data);
    } catch (e) {
      console.error('Error fetching staff users:', e);
    }
  };

  const addStaffUser = async (staffData) => {
    try {
      const res = await fetch('/api/users/staff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        },
        body: JSON.stringify(staffData)
      });
      const data = await res.json();
      if (res.ok) {
        setStaffUsers(prev => [...prev.filter(u => u.email !== data.email), data]);
        return { success: true, data };
      } else {
        alert(`❌ ${data.message || 'Failed to create staff user'}`);
        return { success: false, error: data.message };
      }
    } catch (e) {
      console.error(e);
      alert('❌ Network error creating staff user');
      return { success: false, error: e.message };
    }
  };

  const updateStaffUser = async (id, updates) => {
    try {
      const res = await fetch(`/api/users/staff/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (res.ok) {
        setStaffUsers(prev => prev.map(u => (u.id === id || u._id === id) ? { ...u, ...data } : u));
        return { success: true, data };
      } else {
        alert(`❌ ${data.message || 'Failed to update staff user'}`);
        return { success: false, error: data.message };
      }
    } catch (e) {
      console.error(e);
      alert('❌ Network error updating staff user');
      return { success: false, error: e.message };
    }
  };

  const deleteStaffUser = async (id) => {
    try {
      const res = await fetch(`/api/users/staff/${id}`, {
        method: 'DELETE',
        headers: {
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        }
      });
      const data = await res.json();
      if (res.ok) {
        setStaffUsers(prev => prev.filter(u => u.id !== id && u._id !== id));
        return { success: true };
      } else {
        alert(`❌ ${data.message || 'Failed to remove staff access'}`);
        return { success: false, error: data.message };
      }
    } catch (e) {
      console.error(e);
      alert('❌ Network error deleting staff user');
      return { success: false, error: e.message };
    }
  };

  // ── METRICS & BACKUPS ──
  const fetchSystemStatus = async () => {
    try {
      const res = await fetch('/api/system-status');
      const data = await res.json();
      if (data && data.success) setSystemStatus(data);
    } catch (e) {
      console.error(e);
    }
  };

  const backupDatabase = async () => {
    try {
      const res = await fetch('/api/database-backup', {
        method: 'POST',
        headers: {
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        }
      });
      const data = await res.json();
      return data;
    } catch (e) {
      console.error(e);
    }
  };

  const restoreDatabase = async (backupPayload) => {
    try {
      const res = await fetch('/api/database-restore', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': currentUser?.role || 'admin',
          'X-User-Permissions': JSON.stringify(currentUser?.permissions || []),
          'X-User-Email': currentUser?.email || '',
          'X-User-Name': currentUser?.name || ''
        },
        body: JSON.stringify({ backup: backupPayload })
      });
      const data = await res.json();
      if (res.ok) {
        fetchProducts();
        fetchBrands();
        fetchOrders();
        fetchCategories();
        fetchOffers();
        fetchCustomPages();
        fetchBlogPosts();
        return true;
      }
      return false;
    } catch (e) {
      console.error(e);
      return false;
    }
  };

  // ── UNDO / REDO UTIL ──
  const pushToUndo = (snapshot) => {
    setUndoStack(prev => [...prev, snapshot]);
    setRedoStack([]);
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        cart,
        orders,
        theme,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        getCartTotal,
        getCartCount,
        addProduct,
        updateProduct,
        deleteProduct,
        updateProductStock,
        placeOrder,
        updateOrderStatus,
        contactSubmissions,
        addContactSubmission,
        deleteContactSubmission,
        categories,
        addCategory,
        updateCategory,
        deleteCategory,
        mediaList,
        uploadMedia,
        deleteMedia,
        fetchMediaList,
        brands,
        addBrand,
        deleteBrand,
        updateBrand,
        currentUser,
        login,
        register,
        forgotPassword,
        verifyResetToken,
        resetPassword,
        loginWithGoogle,
        updateProfile,
        logout,
        addProductReview,
        testimonials,
        addTestimonial,
        deleteProductReview,
        deleteTestimonial,
        settings,
        updateSettings,
        updateFestivalThemes,
        updateProductQuantity,
        updateOrderDelivery,
        removeOrderItem,
        deleteOrder,
        clearAllOrders,
        // Enterprise features
        toggleTheme,
        offers,
        addOffer,
        updateOffer,
        deleteOffer,
        auditLogs,
        blogPosts,
        addBlogPost,
        updateBlogPost,
        deleteBlogPost,
        redirects,
        addRedirect,
        deleteRedirect,
        newsletterSubscribers,
        addNewsletterSubscriber,
        deleteNewsletterSubscriber,
        customPages,
        addCustomPage,
        updateCustomPage,
        deleteCustomPage,
        staffUsers,
        addStaffUser,
        updateStaffUser,
        deleteStaffUser,
        systemStatus,
        backupDatabase,
        restoreDatabase,
        undoStack,
        pushToUndo,
        redoStack,
        setUndoStack,
        setRedoStack
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
