import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { ProductCard, ProductCardSkeleton } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { CustomDropdown } from '../components/CustomDropdown';
import { SEO } from '../components/SEO';
import { getProductSlugUrl } from '../utils/productUtils';
import { parentGroups, getCategorySeoInfo, getShopPath, categoryHasProducts } from '../data/categorySeo';
import { SITE_ORIGIN } from '../data/seoDefaults';
import './Shop.css';

export const Shop = ({ onProductClick }) => {
  const { products, settings } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  // Search, Category, Price Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedParent, setSelectedParent] = useState('All');
  const [selectedSubcategory, setSelectedSubcategory] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [maxPrice, setMaxPrice] = useState(100);
  const [sortBy, setSortBy] = useState('popular');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [newArrivalsOnly, setNewArrivalsOnly] = useState(false);
  const [bestSellersOnly, setBestSellersOnly] = useState(false);
  const [selectedCollections, setSelectedCollections] = useState([]);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Category Bar Scroll Handling
  const categoryRowRef = React.useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = () => {
    if (categoryRowRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = categoryRowRef.current;
      setCanScrollLeft(scrollLeft > 4);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 4);
    }
  };

  useEffect(() => {
    checkScroll();
    const handleResize = () => checkScroll();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const scrollCategories = (direction) => {
    if (categoryRowRef.current) {
      const scrollAmount = direction === 'left' ? -280 : 280;
      categoryRowRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Admin-configured cap for the price filter (0/unset = auto, derived from product prices)
  const adminMaxPriceCap = Number(settings?.shopFilters?.maxPrice) || 0;

  // Dynamically calculate the highest product price
  const dynamicMaxPrice = React.useMemo(() => {
    if (adminMaxPriceCap > 0) return adminMaxPriceCap;
    if (!products || products.length === 0) return 30;
    const maxVal = Math.max(...products.map(p => p.price || 0));
    return Math.max(30, Math.ceil(maxVal / 10) * 10);
  }, [products, adminMaxPriceCap]);

  // Set initial maxPrice dynamically once products (or the admin cap) load
  useEffect(() => {
    if (adminMaxPriceCap > 0) {
      setMaxPrice(adminMaxPriceCap);
    } else if (products && products.length > 0) {
      const maxVal = Math.max(...products.map(p => p.price || 0));
      setMaxPrice(Math.max(30, Math.ceil(maxVal / 10) * 10));
    }
  }, [products, adminMaxPriceCap]);

  // Sync state with URL parameters
  useEffect(() => {
    const catParam = searchParams.get('category') || 'All';
    setSelectedCategory(catParam);

    let parentKey = 'All';
    let subcatKey = null;

    if (catParam !== 'All') {
      const foundEntry = Object.entries(parentGroups).find(([key, val]) => 
        key === catParam || val.name === catParam || val.categories.includes(catParam)
      );

      if (foundEntry) {
        parentKey = foundEntry[0];
        if (foundEntry[1].categories.includes(catParam)) {
          subcatKey = catParam;
        }
      }
    }

    setSelectedParent(parentKey);
    setSelectedSubcategory(subcatKey);

    const searchParam = searchParams.get('search');
    setSearchQuery(searchParam || '');

    const sortParam = searchParams.get('sort');
    setSortBy(sortParam || 'popular');
  }, [searchParams, products]);

  // Handle Parent Category selection
  const handleParentSelect = (parentKey) => {
    setSelectedParent(parentKey);
    setSelectedSubcategory(null);
    
    if (parentKey === 'All') {
      searchParams.delete('category');
      setSelectedCategory('All');
    } else {
      const parentName = parentGroups[parentKey].name;
      searchParams.set('category', parentName);
      setSelectedCategory(parentName);
    }
    setSearchParams(searchParams);
  };

  // Handle Subcategory selection
  const handleSubcategorySelect = (subcat) => {
    setSelectedSubcategory(subcat);
    if (!subcat) {
      const parentName = parentGroups[selectedParent].name;
      searchParams.set('category', parentName);
      setSelectedCategory(parentName);
    } else {
      searchParams.set('category', subcat);
      setSelectedCategory(subcat);
    }
    setSearchParams(searchParams);
  };

  // Extract all unique collections dynamically
  const allCollections = React.useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      (p.collections || []).forEach((c) => {
        if (c.trim()) set.add(c.trim());
      });
    });
    return Array.from(set).sort();
  }, [products]);

  // Filter & Sort Logic
  const filteredProducts = products
    .filter((product) => {
      const lowerQuery = searchQuery.toLowerCase();

      const productCategoryList = typeof product.category === 'string'
        ? product.category.split(',').map(c => c.trim()).filter(Boolean)
        : (Array.isArray(product.category) ? product.category : [product.category].filter(Boolean));

      const matchesSearch =
        !lowerQuery ||
        product.name.toLowerCase().includes(lowerQuery) ||
        (product.description || '').toLowerCase().includes(lowerQuery) ||
        (product.collections || []).some((tag) => tag.toLowerCase().includes(lowerQuery)) ||
        (product.mainCategory || '').toLowerCase().includes(lowerQuery) ||
        productCategoryList.some((cat) => cat.toLowerCase().includes(lowerQuery));

      const matchesCategory =
        selectedCategory === 'All' || 
        product.category === selectedCategory ||
        productCategoryList.includes(selectedCategory) ||
        product.mainCategory === selectedCategory ||
        (selectedParent !== 'All' && !selectedSubcategory && (
          product.category === parentGroups[selectedParent]?.name ||
          productCategoryList.includes(parentGroups[selectedParent]?.name) ||
          product.mainCategory === parentGroups[selectedParent]?.name ||
          (parentGroups[selectedParent]?.categories || []).includes(product.category) ||
          (parentGroups[selectedParent]?.categories || []).some(c => productCategoryList.includes(c)) ||
          (parentGroups[selectedParent]?.categories || []).includes(product.mainCategory)
        ));
      
      const matchesPrice = product.price <= maxPrice;

      const matchesStock = !inStockOnly || product.inStock;
      const matchesNew = !newArrivalsOnly || product.isNew;
      const matchesPopular = !bestSellersOnly || product.isPopular;
      const matchesCollections =
        selectedCollections.length === 0 ||
        (product.collections || []).some((c) => selectedCollections.includes(c));

      return matchesSearch && matchesCategory && matchesPrice && matchesStock && matchesNew && matchesPopular && matchesCollections;
    })
    .sort((a, b) => {
      if (sortBy === 'price-low') return a.price - b.price;
      if (sortBy === 'price-high') return b.price - a.price;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return b.rating - a.rating; // default: popular (rating)
    });

  // Title, description and heading for the category in the URL. The server builds the same
  // text for the first HTML response (server/seo.js), so both come from one shared function.
  // Read straight from the URL (not the state synced from it one render later), so the tags
  // are right from the very first render.
  const urlCategory = searchParams.get('category') || 'All';
  const seoInfo = getCategorySeoInfo(
    urlCategory,
    settings?.seoOverrides?.shop || settings?.seoOverrides?.['/shop']
  );
  const domain = SITE_ORIGIN;
  const shopCanonical = `${SITE_ORIGIN}${getShopPath(urlCategory)}`;

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": seoInfo.h1,
    "description": seoInfo.description,
    "url": shopCanonical,
    "numberOfItems": filteredProducts.length,
    "itemListElement": filteredProducts.slice(0, 20).map((product, idx) => ({
      "@type": "ListItem",
      "position": idx + 1,
      "url": `${domain}${getProductSlugUrl(product)}`,
      "name": product.name
    }))
  };

  const breadcrumbElements = [
    {
      "@type": "ListItem",
      "position": 1,
      "name": "Home",
      "item": `${domain}/`
    },
    {
      "@type": "ListItem",
      "position": 2,
      "name": "Shop",
      "item": `${domain}/shop`
    }
  ];

  if (urlCategory !== 'All') {
    breadcrumbElements.push({
      "@type": "ListItem",
      "position": 3,
      "name": urlCategory,
      "item": shopCanonical
    });
  }

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": breadcrumbElements
  };

  const shopSchemas = [itemListSchema, breadcrumbSchema];

  return (
    <div className="shop-page">
      {/* Search-result pages are endless combinations of the same products, so they are kept
          out of search engines, and so is a category with nothing in it (the name comes from
          the URL, so it could be anything). Real category pages are indexed under their own address. */}
      <SEO
        title={seoInfo.title}
        description={seoInfo.description}
        canonicalUrl={shopCanonical}
        noindex={Boolean(searchParams.get('search')) || (urlCategory !== 'All' && !categoryHasProducts(urlCategory, products))}
        schema={shopSchemas}
      />
      {/* Banner */}
      <div className="shop-banner">
        <div className="shop-banner-mesh"></div>
        <div className="container">
          <h1>{seoInfo.h1}</h1>
          <p style={{ maxWidth: '800px', margin: '0 auto' }}>{seoInfo.intro}</p>
        </div>
      </div>

      <div className="container shop-container">
        {/* Horizontal Grouped Categories Bar */}
        <div className="shop-collections-bar-container">
          {canScrollLeft && (
            <button
              type="button"
              className="category-scroll-btn scroll-btn-left"
              onClick={() => scrollCategories('left')}
              aria-label="Scroll categories left"
            >
              <ChevronLeft size={18} />
            </button>
          )}

          <div className={`shop-collections-bar ${canScrollLeft ? 'has-left-shadow' : ''} ${canScrollRight ? 'has-right-shadow' : ''}`}>
            <div
              className="parent-categories-row"
              ref={categoryRowRef}
              onScroll={checkScroll}
            >
              {Object.entries(parentGroups).map(([key, group]) => (
                <button
                  key={key}
                  type="button"
                  className={`parent-category-card ${selectedParent === key ? 'active' : ''}`}
                  onClick={() => handleParentSelect(key)}
                >
                  <span className="parent-emoji">{group.emoji}</span>
                  <span className="parent-name">{group.name}</span>
                </button>
              ))}
            </div>
          </div>

          {canScrollRight && (
            <button
              type="button"
              className="category-scroll-btn scroll-btn-right"
              onClick={() => scrollCategories('right')}
              aria-label="Scroll categories right"
            >
              <ChevronRight size={18} />
            </button>
          )}
        </div>

        {/* Subcategories Horizontal Scroll Row */}
        {selectedParent !== 'All' && (
          <div className="subcategories-scroll-wrapper">
            <div className="subcategories-scroll-row">
              <button
                type="button"
                className={`subcategory-pill ${!selectedSubcategory ? 'active' : ''}`}
                onClick={() => handleSubcategorySelect(null)}
              >
                All {parentGroups[selectedParent].name}
              </button>
              {parentGroups[selectedParent].categories.map((subcat) => (
                <button
                  key={subcat}
                  type="button"
                  className={`subcategory-pill ${selectedSubcategory === subcat ? 'active' : ''}`}
                  onClick={() => handleSubcategorySelect(subcat)}
                >
                  {subcat}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Sidebar backdrop overlay (mobile) */}
        <div
          className={`sidebar-backdrop ${showMobileFilters ? 'visible' : ''}`}
          onClick={() => setShowMobileFilters(false)}
          aria-hidden="true"
        />

        {/* Mobile Search Bar */}
        <div className="mobile-search-bar">
          <div className="search-bar">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search lollies by name, category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Mobile Filter Toggle */}
        <div className="mobile-filter-bar">
          <button
            className="filter-toggle-btn"
            onClick={() => setShowMobileFilters(!showMobileFilters)}
          >
            <SlidersHorizontal size={16} />
            <span>Filters</span>
          </button>
          <CustomDropdown
            options={[
              { value: 'popular', label: 'Popular' },
              { value: 'price-low', label: 'Price: Low' },
              { value: 'price-high', label: 'Price: High' },
              { value: 'name', label: 'A–Z' },
            ]}
            value={sortBy}
            onChange={setSortBy}
            className="mobile-sort-select-custom"
          />
          <div className="results-count">
            {filteredProducts.length} treats
          </div>
        </div>

        {/* Layout: Sidebar & Catalog */}
        <div className="shop-layout">
          {/* 1. Sidebar Filters */}
          <aside className={`shop-sidebar glass-card ${showMobileFilters ? 'mobile-show' : ''}`}>
            {/* Search Input */}
            <div className="filter-group">
              <h3>Search Treats</h3>
              <div className="search-bar">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Sour worms, truffles..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {/* Price Range */}
            <div className="filter-group">
              <div className="price-label-row">
                <h3>Max Price</h3>
                <span className="price-value">${maxPrice.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="2"
                max={dynamicMaxPrice}
                step="1"
                value={maxPrice > dynamicMaxPrice ? dynamicMaxPrice : maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="price-slider"
              />
              <div className="price-ranges">
                <span>$2.00</span>
                <span>${dynamicMaxPrice.toFixed(2)}</span>
              </div>
            </div>

            {/* Sort options */}
            <div className="filter-group">
              <h3>Sort By</h3>
              <CustomDropdown
                options={[
                  { value: 'popular', label: 'Popularity (Rating)' },
                  { value: 'price-low', label: 'Price: Low to High' },
                  { value: 'price-high', label: 'Price: High to Low' },
                  { value: 'name', label: 'Alphabetical (A-Z)' },
                ]}
                value={sortBy}
                onChange={setSortBy}
                icon={ArrowUpDown}
              />
            </div>

            {/* Availability */}
            <div className="filter-group">
              <h3>Availability</h3>
              <label className="filter-checkbox-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px', color: 'var(--color-text)' }}>
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  style={{ width: '16px', height: '16px', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
                />
                <span>In Stock Only</span>
              </label>
            </div>

            {/* Product Status */}
            <div className="filter-group">
              <h3>Product Status</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <label className="filter-checkbox-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px', color: 'var(--color-text)' }}>
                  <input
                    type="checkbox"
                    checked={newArrivalsOnly}
                    onChange={(e) => setNewArrivalsOnly(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
                  />
                  <span>New Arrivals</span>
                </label>
                <label className="filter-checkbox-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px', color: 'var(--color-text)' }}>
                  <input
                    type="checkbox"
                    checked={bestSellersOnly}
                    onChange={(e) => setBestSellersOnly(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
                  />
                  <span>Best Sellers</span>
                </label>
              </div>
            </div>

            {/* Special Collections */}
            {allCollections.length > 0 && (
              <div className="filter-group">
                <h3>Special Collections</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '180px', overflowY: 'auto', paddingRight: '4px' }}>
                  {allCollections.map((col) => (
                    <label key={col} className="filter-checkbox-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px', color: 'var(--color-text)' }}>
                      <input
                        type="checkbox"
                        checked={selectedCollections.includes(col)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedCollections(prev => [...prev, col]);
                          } else {
                            setSelectedCollections(prev => prev.filter(c => c !== col));
                          }
                        }}
                        style={{ width: '16px', height: '16px', accentColor: 'var(--color-primary)', cursor: 'pointer' }}
                      />
                      <span>{col}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            
            {/* Close button for mobile */}
            {showMobileFilters && (
              <button 
                className="btn btn-primary close-filters-btn"
                onClick={() => setShowMobileFilters(false)}
              >
                Apply Filters
              </button>
            )}
          </aside>

          {/* 2. Products Catalog */}
          <main className="shop-catalog-side">
            <div className="catalog-header">
              <div className="results-count-desktop">
                Found <strong>{filteredProducts.length}</strong> delicious products
              </div>
            </div>

            {!products || products.length === 0 ? (
              <div className="shop-grid">
                {[...Array(8)].map((_, i) => (
                  <ProductCardSkeleton key={i} />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="no-results glass-card">
                <span className="no-results-emoji">😢</span>
                <h3>No treats found</h3>
                <p>Try adjusting your search filters or price ranges to discover other sweets!</p>
                <button
                  className="btn btn-secondary reset-filters-btn"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                    setMaxPrice(dynamicMaxPrice);
                    setSortBy('popular');
                    setInStockOnly(false);
                    setNewArrivalsOnly(false);
                    setBestSellersOnly(false);
                    setSelectedCollections([]);
                    searchParams.delete('category');
                    searchParams.delete('search');
                    searchParams.delete('sort');
                    setSearchParams(searchParams);
                  }}
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="shop-grid">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onProductClick={onProductClick}
                  />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default Shop;

