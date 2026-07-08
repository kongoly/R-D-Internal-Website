/**
 * src/pages/ProductsPage.js
 * Products catalog page.
 * Responsibilities:
 * - load `products.txt`
 * - search by name
 * - filter by selected tags (AND logic)
 * - render product cards + side tag filter
 */
import React, { useState, useEffect } from 'react';
import WindowPage from '../components/WindowPage';
import ProductCard from '../components/ProductsCard';
import TagFilter from '../components/TagFilter';
import '../css/ProductPage.css';
import '../css/ScrollbarLight.css';
import { loadJson, resolveTxtValue } from '../config/runtimeConfig';

const ProductPage = () => {
  // UI filter state.
  const [search, setSearch] = useState('');
  const [activeTags, setActiveTags] = useState([]);
  // Used as part of list key to replay card entry animation after filter changes.
  const [animationKey, setAnimationKey] = useState(0);
  // Loaded catalog data.
  const [productsData, setProductsData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadingText = resolveTxtValue('links.txt', 'ui.productsPage.loading', '');
  const errorText = resolveTxtValue('links.txt', 'ui.productsPage.error', '');
  const searchPlaceholder = resolveTxtValue('links.txt', 'ui.productsPage.searchPlaceholder', '');
  const noResultsTitle = resolveTxtValue('links.txt', 'ui.productsPage.noResultsTitle', '');
  const noResultsDescription = resolveTxtValue('links.txt', 'ui.productsPage.noResultsDescription', '');

  useEffect(() => {
    // Load catalog once on mount.
    let cancelled = false;

    const fetchData = async () => {
      const data = await loadJson('products.txt');
      if (cancelled) return;

      if (Array.isArray(data)) {
        setProductsData(data);
      } else {
        setProductsData(null);
      }
      setIsLoading(false);
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return <div className="loading">{loadingText}</div>;
  }

  if (!productsData) {
    return <div className="error">{errorText}</div>;
  }

  const resolvedProducts = productsData.map((product) => ({
    ...product,
    // Keep popup logic safe even if popupMedia is missing in data.
    popupMedia: Array.isArray(product.popupMedia) ? product.popupMedia : []
  }));

  const filtered = resolvedProducts.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(search.toLowerCase());
    // Every selected tag must exist on the product.
    const matchesTags = activeTags.every((tag) => product.tags.includes(tag));
    return matchesSearch && matchesTags;
  });

  const handleFilterChange = (selectedTags) => {
    setActiveTags(selectedTags);
    setAnimationKey((prevKey) => prevKey + 1);
  };

  return (
    <div className="product-page-layout">
      <WindowPage variant="with-sidebar">
        {/* variant=with-sidebar narrows the main window to leave room for TagFilter. */}
        <div className="products-content-wrapper">
          <div className="search-bar-container">
            <input
              type="text"
              placeholder={searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="search-bar"
            />
          </div>

          {filtered.length === 0 ? (
            <div className="no-products-window-wrapper">
              <div className="no-products-message" dir="rtl">
                <h2>{noResultsTitle}</h2>
                <p>{noResultsDescription}</p>
              </div>
            </div>
          ) : (
            <div className="product-grid scrollbar">
              {filtered.map((product) => (
                <ProductCard
                  key={`${product.id}-${animationKey}`}
                  product={product}
                  products={resolvedProducts}
                />
              ))}
              <div style={{ width: '100%', height: '8px' }} />
            </div>
          )}

          <div style={{ width: '100%', height: '16px' }} />
        </div>
      </WindowPage>

      <div className="tag-filter-wrapper">
        <TagFilter products={resolvedProducts} onFilterChange={handleFilterChange} />
      </div>
    </div>
  );
};

export default ProductPage;

