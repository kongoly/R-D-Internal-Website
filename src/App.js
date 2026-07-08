/**
 * src/App.js
 * Application shell.
 * This file is responsible for:
 * 1) Rendering global layers that are always visible (background + navbar).
 * 2) Defining route -> page mapping for the entire SPA.
 */
import React from 'react';
import { Routes, Route } from 'react-router-dom';
import YatedPage from './pages/YatedPage';
import ProductsPage from './pages/ProductsPage';
import ContactPage from './pages/ContactPage';
import MopPage from './pages/MopPage';
import Navbar from './components/Navbar';
import BackgroundSlideshow from './components/BackgroundSlideshow';

/**
 * Main app layout:
 * - BackgroundSlideshow stays behind all pages.
 * - Navbar stays fixed at the top.
 * - Routes switch only the center page content.
 */
function App() {
  return (
    <>
      <BackgroundSlideshow />
      <Navbar />
      <Routes>
        {/* Landing aliases */}
        <Route path="/" element={<YatedPage />} />
        <Route path="/yated" element={<YatedPage />} />

        {/* Main internal flow */}
        <Route path="/mop" element={<MopPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/contact" element={<ContactPage />} />
      </Routes>
    </>
  );
}

export default App;
