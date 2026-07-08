/**
 * src/components/MopSteps.js
 * Adaptive timeline renderer for MOP page.
 *
 * Runtime modes:
 * - fill: all steps fit, so gaps are distributed evenly.
 * - scroll: container height snaps to full-item rows and scrolls remaining steps.
 *
 * Main parameter:
 * - MIN_GAP: minimal vertical spacing between steps in scroll mode.
 */
import React, { useRef, useEffect, useState } from 'react';
import '../css/MopSteps.css';
import '../css/ScrollbarDark.css';
import { resolveTxtValue } from '../config/runtimeConfig';

const MIN_GAP = 18;

const MopSteps = ({ steps }) => {
  // Timeline container measured against parent wrapper height.
  const containerRef = useRef(null);
  const loadErrorText = resolveTxtValue('links.txt', 'ui.mopSteps.error', '');
  // Calculated layout model: { mode, gap, containerH }.
  const [config, setConfig] = useState(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Parent wrapper is the available vertical space source.
    const wrapper = container.parentElement;
    if (!wrapper) return;

    const compute = () => {
      const availH = wrapper.clientHeight;
      if (availH < 10) return;

      const firstItem = container.querySelector('.timeline-item');
      if (!firstItem) return;

      // Round up to prevent cumulative sub-pixel clipping.
      const itemH = Math.ceil(firstItem.getBoundingClientRect().height);
      if (itemH < 5) return;

      const n = steps.length;
      const minTotalH = n * itemH + (n - 1) * MIN_GAP;

      if (minTotalH <= availH) {
        // Fill mode: distribute free vertical space as equal slots.
        const slotGap = Math.floor((availH - n * itemH) / (n + 1));
        setConfig({ mode: 'fill', gap: slotGap, containerH: availH });
        return;
      }

      // Scroll mode: snap container to N whole steps.
      const nv = Math.max(1, Math.floor((availH + MIN_GAP) / (itemH + MIN_GAP)));
      const snapH = nv * itemH + (nv - 1) * MIN_GAP;
      setConfig({ mode: 'scroll', gap: MIN_GAP, containerH: snapH });
    };

    const ro = new ResizeObserver(compute);
    ro.observe(wrapper);

    // Wait two paint cycles so layout/fonts are stable before first calculation.
    const id = requestAnimationFrame(() => requestAnimationFrame(compute));

    return () => {
      ro.disconnect();
      cancelAnimationFrame(id);
    };
  }, [steps?.length]);

  if (!steps?.length) return <p>{loadErrorText}</p>;

  const containerStyle = {
    // In scroll mode we lock container height to snapH; in fill mode it uses full wrapper height.
    height: config ? `${config.containerH}px` : '100%',
    overflowY: config?.mode === 'scroll' ? 'auto' : 'hidden',
    overflowX: 'hidden',
    position: 'relative',
  };

  const trackStyle = {
    // Fill mode uses top padding as the first slot; scroll mode starts at top=0.
    paddingTop: config?.mode === 'fill' ? `${config.gap}px` : '0px',
  };

  const getItemStyle = (index) => ({
    // Gap comes from computed mode (`slotGap` or MIN_GAP).
    marginBottom: index < steps.length - 1 ? `${config?.gap ?? MIN_GAP}px` : 0,
  });

  return (
    <div ref={containerRef} className="timeline-container scrollbarDark" style={containerStyle}>
      <div className="timeline-track" style={trackStyle}>
        {steps.map((step, index) => (
          <div
            key={index}
            className="timeline-item"
            style={{ ...getItemStyle(index), animationDelay: `${index * 0.15}s` }}
          >
            <div className="timeline-node">
              <div className="timeline-number">{index + 1}</div>
            </div>

            <div className="timeline-content">
              <div className="timeline-text">{step.text}</div>
            </div>

            {config?.mode === 'scroll' && index < steps.length - 1 && (
              // Connector is needed only in scroll mode (fill mode already has visible spacing).
              <div className="timeline-connector" />
            )}
          </div>
        ))}
      </div>

      <svg style={{ position: 'absolute', width: 0, height: 0 }}>
        <defs>
          <linearGradient id="mop-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.8" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
};

export default MopSteps;
