/**
 * src/index.js
 * Application entrypoint.
 * Key responsibility: load runtime links/config BEFORE React renders.
 * This avoids missing routes/assets/fonts on first paint.
 * Also tags 21:9-class screens on `:root` for ultrawide layout overrides.
 */
import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import './css/index.css';
import App from './App';
import { loadConfig } from './config/runtimeConfig';

const SCREEN_RATIO_21X9_MIN = 2.3;
const SCREEN_RATIO_21X9_MAX = 2.5;

function applyScreenRatioClass() {
  if (typeof window === 'undefined' || !window.screen) return;

  const screenWidth = window.screen.width;
  const screenHeight = window.screen.height;
  if (!screenWidth || !screenHeight) return;

  const ratio = screenWidth / screenHeight;
  const is21x9Class = ratio >= SCREEN_RATIO_21X9_MIN && ratio < SCREEN_RATIO_21X9_MAX;
  document.documentElement.classList.toggle('screen-ratio-21x9', is21x9Class);
}

applyScreenRatioClass();
window.addEventListener('resize', applyScreenRatioClass);

// Runtime config is loaded first so every component can safely resolve txt keys.
loadConfig().then(() => {
  const root = ReactDOM.createRoot(document.getElementById('root'));
  root.render(
    <React.StrictMode>
      <HashRouter>
        <App />
      </HashRouter>
    </React.StrictMode>
  );
});

