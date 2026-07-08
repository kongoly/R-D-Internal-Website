/**
 * src/components/ProductsCard.js
 * Single product tile in the catalog grid.
 * Responsibilities:
 * - render preview (image + text + tags)
 * - open/close detail popup
 * - provide initial popup media rendering helper
 */
import React, { useState } from 'react';
import '../css/ProductCard.css';
import ProductPopup from './ProductPopup';
import ModelViewer from './ModelViewer';

const ProductCard = ({ product, products }) => {
  // Local modal visibility per card.
  const [isOpen, setIsOpen] = useState(false);

  const openPopup = () => setIsOpen(true);
  const closePopup = () => setIsOpen(false);
  const renderCardMedia = () => <img src={product.image} alt={product.name} />;
  const renderPopupMedia = (product) => {
    // First popupMedia item defines initial visual content in popup context.
    const firstMedia = product.popupMedia?.[0];
    if (!firstMedia) return null;

    if (firstMedia.type === "model") {
      return (
        <ModelViewer
          key={`popup-${product.name}-${firstMedia.url}`}
          modelUrl={firstMedia.url}
          zoomOut={firstMedia.zoomOut || 1}
        />
      );
    }

    return (
      <img
        src={firstMedia.url}
        alt={product.name}
        style={{ width: "100%", height: "100%" }}
      />
    );
  };

  return (
    <>
      <div className="product-card" onClick={openPopup}>
        <div className="product-media">
          {renderCardMedia()}
        </div>
        <div className="product-info">
          <h3 dir="auto" style={{ textAlign: 'right' }}>{product.name}</h3>
          <p dir="auto" style={{ textAlign: 'right' }}>{product.shortDescription}</p>
          {product.tags && (
            <div className="product-tags" style={{ marginTop: 8 }}>
              {product.tags.map(tag => (
                <span key={tag} className="tag">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      {isOpen && (
        <ProductPopup 
          product={product} 
          products={products} 
          onClose={closePopup}
          renderMedia={renderPopupMedia} 
        />
      )}
    </>
  );
};

export default ProductCard;

