/**
 * src/components/BackgroundSlideshow.js
 * Global background layer shown behind all pages.
 * Data source:
 * - image path: links.txt -> assets.backgrounds.background
 * - alt text:   links.txt -> ui.background.imageAlt
 */
import React from 'react';
import '../css/BackgroundSlideshow.css';
import { resolveTxtValue } from '../config/runtimeConfig';

const BackgroundSlideshow = () => {
  const src = resolveTxtValue('links.txt', 'assets.backgrounds.background', '');
  const alt = resolveTxtValue('links.txt', 'ui.background.imageAlt', '');

  // Keep the full-screen layer mounted even if no image is configured.
  if (!src) return <div className="background-slideshow" />;

  return (
    <div className="background-slideshow">
      <img src={src} alt={alt} draggable={false} />
    </div>
  );
};

export default BackgroundSlideshow;

