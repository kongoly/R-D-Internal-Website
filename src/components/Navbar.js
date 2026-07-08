/**
 * src/components/Navbar.js
 * Sticky navigation bar loaded from `navbar.txt`.
 * This file maps config data into:
 * - brand/logo block
 * - route link list
 */
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import '../css/Navbar.css';
import { loadJson } from '../config/runtimeConfig';

const Navbar = () => {
  // Navigation config object loaded at runtime.
  const [navData, setNavData] = useState(null);

  useEffect(() => {
    // Load navbar content once on mount.
    let cancelled = false;

    const fetchNav = async () => {
      const data = await loadJson('navbar.txt');
      if (!cancelled) {
        setNavData(data && typeof data === 'object' ? data : null);
      }
    };

    fetchNav();
    return () => {
      cancelled = true;
    };
  }, []);

  const links = Array.isArray(navData?.links) ? navData.links : [];

  return (
    <nav
      className="navbar"
      style={{
        // Floating light panel style.
        background: 'rgba(245, 245, 247, 0.95)',
        boxShadow: '0 2px 12px 0 rgba(0, 0, 0, 0.07)',
        borderBottom: '1px solid #e5e5ea',
        fontFamily: "'SF Pro Display', 'Segoe UI', 'Arial', 'Helvetica Neue', Helvetica, sans-serif",
        fontWeight: 500,
        letterSpacing: '0.01em'
      }}
    >
      <Link to={navData?.brandTo || ''} className="brand-title">
        <div className="brand-logo-box">
          <img
            src={navData?.logoSrc || ''}
            alt={navData?.logoAlt || ''}
            className="brand-logo"
          />
        </div>
        <span className="brand-text">{navData?.brandText || ''}</span>
      </Link>

      <div className="nav-links">
        {links.map((item) => (
          <Link
            key={`${item.to}-${item.label}`}
            to={item.to}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  );
};

export default Navbar;

