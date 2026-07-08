/**
 * src/components/ProductPopup.js
 * Product details modal.
 * Responsibilities:
 * - render image/model carousel
 * - show long description + tags
 * - provide in-modal navigation to similar products
 * - support back stack between similar-product hops
 */
import React, { useRef, useEffect, useState, useCallback } from 'react';
import '../css/ProductPopup.css';
import ModelViewer from './ModelViewer';
import { resolveTxtValue } from '../config/runtimeConfig';

/**
 * getSimilarProducts finds related catalogue entries based on shared tags.
 */
function getSimilarProducts(product, products, max = 5) {
  if (!product || !product.tags || !products) return [];
  return products
    .filter(p => p.id !== product.id && Array.isArray(p.tags))
    .map(p => ({
      ...p,
      shared: p.tags.filter(tag => product.tags.includes(tag)).length,
    }))
    .filter(p => p.shared > 0)
    .sort((a, b) => b.shared - a.shared)
    .slice(0, max);
}

/**
 * ProductPopup renders the modal UI and drives navigation between media items
 * and similar products.
 */
const ProductPopup = ({ product, onClose, products }) => {
  // Root node for outside-click close detection.
  const popupRef = useRef(null);
  // Used to disable entry animations when navigating between similar products.
  const [alreadyLoaded, setAlreadyLoaded] = useState(false);
  // Current product shown in the modal (can differ from initial prop after similar navigation).
  const [chosenProduct, setChosenProduct] = useState(product);
  // Stack of previous products for "back" behavior inside popup.
  const [history, setHistory] = useState([]);
  // Active media index for carousel.
  const [currentIndex, setCurrentIndex] = useState(0);
  // Runtime-fit refs for description font sizing.
  const popupInfoRef = useRef(null);
  const descriptionRef = useRef(null);

  // Reset modal state whenever parent opens with a new base product.
  useEffect(() => {
    setChosenProduct(product);
    setHistory([]);
    setCurrentIndex(0);
    setAlreadyLoaded(false);
  }, [product]);
  // Close when clicking outside popup frame.
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (popupRef.current && !popupRef.current.contains(event.target)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  // Fit description text into the visible details area by calculating available
  // height and reducing font-size/line-height only when needed.
  const fitDescriptionFont = useCallback(() => {
    const popupInfoEl = popupInfoRef.current;
    const descriptionEl = descriptionRef.current;
    if (!popupInfoEl || !descriptionEl) return;

    const minFontPx = 8;
    const maxFontPx = 16;
    const minLineHeight = 1.15;
    const maxLineHeight = 1.5;

    const applyFont = (fontPx) => {
      const t = (fontPx - minFontPx) / (maxFontPx - minFontPx);
      const lineHeight = minLineHeight + (maxLineHeight - minLineHeight) * t;
      descriptionEl.style.fontSize = `${fontPx.toFixed(2)}px`;
      descriptionEl.style.lineHeight = lineHeight.toFixed(3);
    };

    // Start from defaults before measuring.
    descriptionEl.style.maxHeight = 'none';
    applyFont(maxFontPx);

    const popupInfoRect = popupInfoEl.getBoundingClientRect();
    const descriptionRect = descriptionEl.getBoundingClientRect();
    const availableHeight = Math.floor(popupInfoRect.bottom - descriptionRect.top);
    if (availableHeight <= 0) return;

    descriptionEl.style.maxHeight = `${availableHeight}px`;
    const fits = () => descriptionEl.scrollHeight <= descriptionEl.clientHeight + 1;

    if (fits()) return;

    let low = minFontPx;
    let high = maxFontPx;
    let best = minFontPx;

    while (high - low > 0.1) {
      const mid = (low + high) / 2;
      applyFont(mid);
      if (fits()) {
        best = mid;
        low = mid;
      } else {
        high = mid;
      }
    }

    applyFont(best);
  }, []);

  useEffect(() => {
    let rafId = 0;
    let timeoutId;
    let resizeObserver;

    const scheduleFit = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        fitDescriptionFont();
      });
    };

    scheduleFit();
    // Re-fit once more after initial layout/animation settles.
    timeoutId = setTimeout(scheduleFit, 220);

    window.addEventListener('resize', scheduleFit);

    if (typeof ResizeObserver !== 'undefined' && popupInfoRef.current) {
      resizeObserver = new ResizeObserver(() => {
        scheduleFit();
      });
      resizeObserver.observe(popupInfoRef.current);
    }

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
      window.removeEventListener('resize', scheduleFit);
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, [fitDescriptionFont, chosenProduct, currentIndex]);

  if (!chosenProduct) return null;

  const similarProducts = products ? getSimilarProducts(chosenProduct, products) : [];
  const mediaItems = Array.isArray(chosenProduct.popupMedia) ? chosenProduct.popupMedia : [];
  const backTitle = resolveTxtValue('links.txt', 'ui.productPopup.backTitle', '');
  const backDisabledTitle = resolveTxtValue('links.txt', 'ui.productPopup.backDisabledTitle', '');
  const backAria = resolveTxtValue('links.txt', 'ui.productPopup.backAria', '');
  const backAlt = resolveTxtValue('links.txt', 'ui.productPopup.backAlt', '');
  const closeAria = resolveTxtValue('links.txt', 'ui.productPopup.closeAria', '');
  const mediaRegionSuffix = resolveTxtValue('links.txt', 'ui.productPopup.mediaRegionSuffix', '');
  const nextMediaAria = resolveTxtValue('links.txt', 'ui.productPopup.nextMediaAria', '');
  const prevMediaAria = resolveTxtValue('links.txt', 'ui.productPopup.prevMediaAria', '');
  const mediaItemsAria = resolveTxtValue('links.txt', 'ui.productPopup.mediaItemsAria', '');
  const goToMediaPrefix = resolveTxtValue('links.txt', 'ui.productPopup.goToMediaPrefix', '');
  const similarTitle = resolveTxtValue('links.txt', 'ui.productPopup.similarTitle', '');
  const sharedTagsSuffix = resolveTxtValue('links.txt', 'ui.productPopup.sharedTagsSuffix', '');
  const noSimilarText = resolveTxtValue('links.txt', 'ui.productPopup.noSimilar', '');

  // Media item renderer:
  // - type=model -> ModelViewer
  // - type=image -> img
  const renderMedia = (item) => {
    if (!item) return null;

    if (item.type === "model") {
      const modelUrl = item.url;
      return (
        <div className="popup-model-wrapper" aria-hidden={false}>
          <ModelViewer
            key={modelUrl}
            modelUrl={modelUrl}
            // zoomOut controls model camera distance in popup.
            zoomOut={typeof item.zoomOut === 'number' ? item.zoomOut : (chosenProduct.zoomOut || 1)}
          />
        </div>
      );
    }

    const imageUrl = item.url;
    return (
      <img
        className="popup-media-img"
        src={imageUrl}
        alt={chosenProduct.name}
        draggable={false}
      />
    );
  };
  // Carousel next/prev.
  const nextSlide = () => {
    if (!mediaItems || mediaItems.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);
  };

  const prevSlide = () => {
    if (!mediaItems || mediaItems.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % mediaItems.length);
  };
  // Convert sentence dots into visual line breaks for long text blocks.
  const formatDescription = (description) => {
    if (!description) return '';
    return description.split('.').map((sentence, index, array) => {
      const trimmed = sentence.trim();
      return index === array.length - 1 ? trimmed : (trimmed ? trimmed + '.<br />' : '');
    }).join('');
  };
  // Popup-level back button.
  const handleBack = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setChosenProduct(prev);
    setHistory(history.slice(0, -1));
    setCurrentIndex(0);
  };
  // Used for conditional model background styling.
  const currentMediaIsModel = mediaItems.length > 0 && mediaItems[currentIndex]?.type === "model";

  return (
    <div className={"product-popup" + (alreadyLoaded ? " no-animation" : "")} dir="rtl">
      <div className="popup-content" ref={popupRef} key={chosenProduct.id}>
        <div className="popup-buttons-row">
          <button
            type="button"
            onClick={handleBack}
            disabled={history.length === 0}
            aria-disabled={history.length === 0}
            className="popup-back-button"
            title={history.length > 0 ? backTitle : backDisabledTitle}
            aria-label={backAria}
          >
            <img
              src={resolveTxtValue('links.txt', 'assets.elements.arrow_right', '')}
              alt={backAlt}
              className={`popup-back-icon ${history.length > 0 ? '' : 'disabled'}`}
            />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="popup-close-button"
            aria-label={closeAria}
          >
            <svg width={24} height={24} viewBox="0 0 24 24" className="popup-close-svg" aria-hidden="true">
              <line x1="6" y1="6" x2="18" y2="18" stroke="#222" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="18" y1="6" x2="6" y2="18" stroke="#222" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className='product-popup-info' ref={popupInfoRef}>
          <div className="popup-media-wrapper">
            <div className={`popup-media ${currentMediaIsModel ? 'model-background' : ''}`} role="region" aria-label={`${chosenProduct.name} ${mediaRegionSuffix}`}>
              {mediaItems.length > 0 && renderMedia(mediaItems[currentIndex])}
            </div>

            {mediaItems.length > 1 && (
              <div className="media-navigation-controls">
                <button
                  type="button"
                  className="media-nav-btn circular next"
                  onClick={nextSlide}
                  aria-label={nextMediaAria}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <polyline points="9 6 15 12 9 18" />
                  </svg>
                </button>
                <div className="media-dots" role="tablist" aria-label={mediaItemsAria}>
                  {mediaItems.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`media-dot ${idx === currentIndex ? "active" : ""}`}
                      onClick={() => setCurrentIndex(idx)}
                      aria-label={`${goToMediaPrefix} ${idx + 1}`}
                      aria-pressed={idx === currentIndex}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className="media-nav-btn circular prev"
                  onClick={prevSlide}
                  aria-label={prevMediaAria}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <polyline points="15 6 9 12 15 18" />
                  </svg>
                </button>
              </div>
            )}
          </div>

          <div className="popup-details">
            <h2 className='animated-popup-title'>{chosenProduct.name}</h2>

            {chosenProduct.tags && chosenProduct.tags.length > 0 && (
              <div className="popup-tags">
                {chosenProduct.tags.map(tag => (
                  <span key={tag} className="animated-popup-tag popup-tag">{tag}</span>
                ))}
              </div>
            )}

            <p
              ref={descriptionRef}
              className='animated-popup-description'
              dangerouslySetInnerHTML={{ __html: formatDescription(chosenProduct.description) }}
            />
          </div>
        </div>

        <div className="popup-divider">
          <h3 className='animated-popup-subtitle'>{similarTitle}</h3>

          {similarProducts.length > 0 ? (
            <div className="similar-products" aria-live="polite">
              {similarProducts.map(sp => (
                <div className='similar-product-animate-hover' key={sp.id}>
                  <div
                    className='similar-product-animate'
                    onClick={() => {
                      setHistory(prev => [...prev, chosenProduct]);
                      setAlreadyLoaded(true);
                      setChosenProduct(sp);
                      setCurrentIndex(0);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === 'Enter') {
                      setHistory(prev => [...prev, chosenProduct]);
                      setAlreadyLoaded(true);
                      setChosenProduct(sp);
                      setCurrentIndex(0);
                    }}}
                  >
                    <img 
                      className="similar-product-img-animate" 
                      src={sp.image} 
                      alt={sp.name} 
                    />
                    <div className="similar-product-name-animate">{sp.name}</div>
                    <div className="similar-product-tags-animate">{sp.shared} {sharedTagsSuffix}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="similar-product-not-found-animate">{noSimilarText}</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductPopup;


