/**
 * src/pages/MopPage.js
 * MOP process page.
 * Responsibilities:
 * - load `mop.txt`
 * - render process description bullets
 * - render timeline steps panel
 * - expose CTA to products page
 */
import React, { useState, useEffect } from 'react';
import WindowPage from '../components/WindowPage';
import MopSteps from '../components/MopSteps';
import Button from '../components/Buttons';
import '../css/MopPage.css';
import '../css/Buttons.css';
import { loadJson, resolveTxtValue } from '../config/runtimeConfig';

const MopPage = () => {
  // Runtime page content from txt.
  const [mopData, setMopData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadingText = resolveTxtValue('links.txt', 'ui.mopPage.loading', '');
  const errorText = resolveTxtValue('links.txt', 'ui.mopPage.error', '');
  const ctaText = resolveTxtValue('links.txt', 'ui.mopPage.ctaButton', '');
  const processTitle = resolveTxtValue('links.txt', 'ui.mopPage.processTitle', '');

  useEffect(() => {
    // Single fetch on mount with cancellation guard for unmount race.
    let cancelled = false;

    const fetchData = async () => {
      const data = await loadJson('mop.txt');
      if (cancelled) return;

      setMopData(data);
      setIsLoading(false);
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return (
      <WindowPage noPadding={true}>
        <div>{loadingText}</div>
      </WindowPage>
    );
  }

  if (!mopData) {
    return (
      <WindowPage noPadding={true}>
        <div>{errorText}</div>
      </WindowPage>
    );
  }

  return (
    <WindowPage noPadding={true}>
      <div className="mop-split-container">
        {/* Relative positioning anchors the absolute CTA at the panel bottom. */}
        <div className="mop-panel mop-panel-right" style={{ position: 'relative' }}>
          <div className="mop-content">
            <h1 className="mop-title">{mopData.title}</h1>

            <div className="mop-description">
              {mopData.description.map((paragraph, index) => {
                // Preserve manual line breaks from txt values.
                const lines = (paragraph.text || '').split('\n');
                return (
                  <div key={index} className="mop-description-item">
                    <div className="mop-bullet-point" />
                    <p className="mop-text">
                      {lines.map((line, i) => (
                        <React.Fragment key={i}>
                          {line}
                          {i < lines.length - 1 && <br />}
                        </React.Fragment>
                      ))}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mop-cta-section">
            <Button variant="main" as="link" to="/products">
              {ctaText}
            </Button>
          </div>
        </div>

        <div className="mop-panel mop-panel-left">
          <div className="mop-content">
            <h1 className="mop-process-title">{processTitle}</h1>
            <div className="mop-timeline-wrapper">
              <MopSteps steps={mopData.steps} />
            </div>
          </div>
        </div>
      </div>
    </WindowPage>
  );
};

export default MopPage;

