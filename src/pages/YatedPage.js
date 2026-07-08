/**
 * src/pages/YatedPage.js
 * Landing page (Yated).
 * This file owns:
 * - txt-driven content loading (`yated.txt`)
 * - delayed dual-logo 3D reveal
 * - subtitle initials emphasis rule (י/ת/ד)
 * - CTA + purpose section + mouse click guide animation
 */
import React, { useState, Suspense, useEffect } from 'react';
import '../css/YatedPage.css';
import '../css/Buttons.css';
import ModelViewer from '../components/ModelViewer';
import Button from '../components/Buttons';
import { resolveTxtValue, loadJson } from '../config/runtimeConfig';
import MouseClickAnimation from '../components/MouseClickAnimation';

const YatedPage = () => {
  // Page data + loading lifecycle.
  const [yatedTexts, setYatedTexts] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  // Delays expensive 3D rendering for smoother first paint.
  const [showModel, setShowModel] = useState(false);
  // Locks desktop Yated geometry against zoom-triggered breakpoint flips.
  const [isZoomLockedDesktop, setIsZoomLockedDesktop] = useState(false);

  const loadingText = resolveTxtValue('links.txt', 'ui.yatedPage.loading', '');
  const errorText = resolveTxtValue('links.txt', 'ui.yatedPage.error', '');

  useEffect(() => {
    // Load page copy/media config once on mount.
    let cancelled = false;
    const fetchData = async () => {
      const data = await loadJson('yated.txt');
      if (!cancelled) {
        setYatedTexts(data);
        setIsLoading(false);
      }
    };
    fetchData();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    // Intentional 3s delay before model mount (visual pacing + less startup load).
    const timer = setTimeout(() => setShowModel(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const updateZoomLock = () => {
      const screenWidth = window.screen?.width ?? window.innerWidth;
      const screenHeight = window.screen?.height ?? window.innerHeight;
      // Apply lock for desktop-class displays (includes Full HD and above).
      setIsZoomLockedDesktop(screenWidth >= 1600 && screenHeight >= 900);
    };

    updateZoomLock();
    window.addEventListener('resize', updateZoomLock);
    return () => window.removeEventListener('resize', updateZoomLock);
  }, []);

  if (isLoading) return <div className="loading">{loadingText}</div>;
  if (!yatedTexts) return <div className="error">{errorText}</div>;

  const fontFamily = "var(--noto-font, 'Heebo', 'Assistant', sans-serif)";
  // Target phrase for acronym emphasis in subtitle.
  const subtitleTargetPhrase = '\u05d9\u05d7\u05d9\u05d3\u05ea \u05ea\u05e7\u05e9\u05d5\u05d1 \u05d3\u05d9\u05d2\u05d9\u05d8\u05dc\u05d9\u05ea';
  const renderSubtitleWithInitials = (subtitle) => {
    if (typeof subtitle !== 'string' || !subtitle.includes(subtitleTargetPhrase)) {
      return subtitle;
    }

    const [before, after] = subtitle.split(subtitleTargetPhrase, 2);

    return (
      <>
        {before}
        <span>
          <strong style={{ fontWeight: 800 }}>{'\u05d9'}</strong>{'\u05d7\u05d9\u05d3\u05ea'}{' '}
          <strong style={{ fontWeight: 800 }}>{'\u05ea'}</strong>{'\u05e7\u05e9\u05d5\u05d1'}{' '}
          <strong style={{ fontWeight: 800 }}>{'\u05d3'}</strong>{'\u05d9\u05d2\u05d9\u05d8\u05dc\u05d9\u05ea'}
        </span>
        {after}
      </>
    );
  };
  const yatedModelUrl = yatedTexts.yatedModelUrl || resolveTxtValue('links.txt', 'assets.models.yated_logo', '');
  const shieldModelUrl = yatedTexts.shieldModelUrl || resolveTxtValue('links.txt', 'assets.models.utsba_logo', '');
  const videoSrc = yatedTexts.videoSrc || resolveTxtValue('links.txt', 'assets.videos.yated', '');

  return (
    <div className="page">
      <div className="window-container" style={{ padding: 0, overflow: 'hidden' }}>
        {/* Full-bleed container for the split landing layout. */}
        <section className={`yated-page-container${isZoomLockedDesktop ? ' yated-zoom-lock' : ''}`}>
          <div className="content-wrapper">
            <div className="yated-right-column">
              <h1 style={{ fontFamily }}>{yatedTexts.title}</h1>
              <h2 style={{ fontFamily }}>{renderSubtitleWithInitials(yatedTexts.subtitle)}</h2>

              <div className="models-row">
                <div className="model-container model-container--dual">
                  {showModel && (
                    <Suspense fallback={<div className="loading">{yatedTexts.loadingModel}</div>}>
                      <ModelViewer
                        modelUrl={yatedModelUrl}
                        modelUrlB={shieldModelUrl}
                        // scale: model size multiplier in scene space.
                        scale={1.05}
                        // zoomOut: camera distance multiplier (bigger value = farther camera).
                        zoomOut={4.8}
                        controls
                        isLogo
                      />
                    </Suspense>
                  )}
                </div>
              </div>

              <div className="cta-button-container">
                <Button variant="main" as="link" to="/mop">
                  {yatedTexts.ctaButton}
                </Button>
              </div>
            </div>

            <div className="yated-left-column">
              {/* Right border visually separates dark/bright columns in RTL layout. */}
              <div className="video-wrapper">
                <video autoPlay loop muted playsInline className="background-video">
                  <source src={videoSrc} type="video/mp4" />
                </video>
              </div>

              <div className="purpose-wrapper">
                <div className="purpose-label">{yatedTexts.unitPurposeLabel}</div>
                <div className="purpose-content">
                  <div className="purpose-title">{yatedTexts.unitPurposeTitle}</div>
                  <div className="purpose-dots">
                    {yatedTexts.unitPurposeDots.map((text, index) => (
                      <div className="purpose-dot" key={index}>
                        <span className="feature-icon" />
                        <span>{text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <MouseClickAnimation {...yatedTexts.mouseClickAnimation} />
    </div>
  );
};

export default YatedPage;

