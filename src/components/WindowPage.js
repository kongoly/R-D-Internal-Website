/**
 * src/components/WindowPage.js
 * Reusable page frame component.
 * - noPadding: removes inner spacing for split/full-bleed pages
 * - variant="with-sidebar": narrower main window for Products + TagFilter layout
 */
import React from 'react';
import '../css/WindowPage.css';
import '../css/ScrollbarLight.css';

const WindowPage = ({ children, noPadding, variant = 'default' }) => {
  // `.page` controls viewport space under navbar; `.window-container` is the floating content frame.
  return (
    <div className={`page ${noPadding ? 'no-padding' : ''}`}>
      {/* `.window-container` is the floating white panel wrapper. */}
      <div className={`window-container ${variant === 'with-sidebar' ? 'window-with-sidebar' : ''}`}>
        {children}
      </div>
    </div>
  );
};

export default WindowPage;
