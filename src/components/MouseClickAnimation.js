/**
 * src/components/MouseClickAnimation.js
 * Animated pointer hint used on Yated landing page.
 *
 * Responsibilities:
 * - compute a click target position from a live DOM selector
 * - generate dynamic keyframes with start/end coordinates
 * - apply a small ultrawide (21:9) X correction so the pointer lands on CTA
 * - loop animation with configurable timing and scale stages
 */
import React, { useState, useEffect, useRef, useMemo } from 'react';
import '../css/MouseClickAnimation.css';
import { resolveTxtValue } from '../config/runtimeConfig';

const clampPercent = (value) => Math.min(100, Math.max(0, value));
const SCREEN_RATIO_21X9_MIN = 2.3;
const SCREEN_RATIO_21X9_MAX = 2.5;

const is21x9ClassScreen = () => {
  const screenWidth = window.screen?.width ?? window.innerWidth;
  const screenHeight = window.screen?.height ?? window.innerHeight;
  if (!screenWidth || !screenHeight) return false;

  const ratio = screenWidth / screenHeight;
  return ratio >= SCREEN_RATIO_21X9_MIN && ratio < SCREEN_RATIO_21X9_MAX;
};

const toPercentString = (value, fallback) => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return `${clampPercent(value)}%`;
  }

  if (typeof value === 'string') {
    const raw = value.trim();
    if (!raw) return fallback;

    const numeric = Number.parseFloat(raw.replace('%', ''));
    if (!Number.isNaN(numeric)) {
      return `${clampPercent(numeric)}%`;
    }
  }

  return fallback;
};

const selectTargetElement = (selectorList) => {
  const selectors = selectorList
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  for (const selector of selectors) {
    const found = document.querySelector(selector);
    if (found) return found;
  }

  return null;
};

const MouseClickAnimation = ({
  // Fallback start/end coordinates (used when target element is missing).
  startX = '100%',
  startY = '95%',
  endX = '85%',
  endY = '91%',
  // Selector priority list used to find clickable CTA target.
  targetSelector = '.cta-button-container .main-button, .cta-button-container a, .cta-button-container button',
  // Ratio inside target element where click should land.
  targetXRatio = 0.68,
  targetYRatio = 0.56,
  // Pixel-level manual offsets on computed target point.
  targetOffsetX = 0,
  targetOffsetY = 0,
  // Extra viewport-relative X offset.
  viewportOffsetXPercent = 4,
  // Additional X correction only for 21:9-class screens (negative moves left).
  ultrawideOffsetXPercent = -1,
  // Timing controls.
  duration = 2000,
  fadeDuration = 400,
  loop = true,
  startDelay = 2000,
  loopDelay = 1000,
  // Scale stages across movement -> click -> rebound.
  scaleStart = 1,
  scaleMid = 1,
  scaleClick = 0.85,
  scaleRebound = 0.9,
  scaleEnd = 1,
}) => {
  const [animationKey, setAnimationKey] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const timeoutRef = useRef(null);
  const styleRef = useRef(null);
  const observerRef = useRef(null);

  // Prevent division by zero and invalid animation duration.
  const safeDuration = Math.max(duration, 1);
  const animationDurationSec = safeDuration / 1000;
  const pointerSrc = resolveTxtValue('links.txt', 'assets.elements.pointer', '');
  const pointerAlt = resolveTxtValue('links.txt', 'ui.mouse.pointerAlt', '');
  const resolvedStartX = useMemo(() => toPercentString(startX, '100%'), [startX]);
  const resolvedStartY = useMemo(() => toPercentString(startY, '95%'), [startY]);
  const fallbackEnd = useMemo(
    () => ({
      x: toPercentString(endX, '85%'),
      y: toPercentString(endY, '91%'),
    }),
    [endX, endY]
  );

  const [resolvedEnd, setResolvedEnd] = useState(fallbackEnd);

  useEffect(() => {
    setResolvedEnd(fallbackEnd);
  }, [fallbackEnd]);

  useEffect(() => {
    const updatePosition = () => {
      const targetElement = selectTargetElement(targetSelector);

      if (!targetElement || window.innerWidth <= 0 || window.innerHeight <= 0) {
        setResolvedEnd(fallbackEnd);
        return;
      }

      const rect = targetElement.getBoundingClientRect();

      if (rect.width <= 0 || rect.height <= 0) {
        setResolvedEnd(fallbackEnd);
        return;
      }

      // Convert target-local ratios into viewport percent coordinates.
      const isUltrawide =
        document.documentElement.classList.contains('screen-ratio-21x9') || is21x9ClassScreen();
      const ultrawideOffsetPx = isUltrawide
        ? (window.innerWidth * ultrawideOffsetXPercent) / 100
        : 0;

      const clickPointX = rect.left
        + rect.width * targetXRatio
        + targetOffsetX
        + (window.innerWidth * viewportOffsetXPercent) / 100
        + ultrawideOffsetPx;
      const clickPointY = rect.top + rect.height * targetYRatio + targetOffsetY;

      setResolvedEnd({
        x: `${clampPercent((clickPointX / window.innerWidth) * 100)}%`,
        y: `${clampPercent((clickPointY / window.innerHeight) * 100)}%`,
      });
    };

    // Re-measure on next frame to avoid sync layout thrash.
    const scheduleUpdate = () => {
      requestAnimationFrame(updatePosition);
    };

    scheduleUpdate();

    const trackedTarget = selectTargetElement(targetSelector);
    if (trackedTarget && typeof ResizeObserver !== 'undefined') {
      observerRef.current = new ResizeObserver(scheduleUpdate);
      observerRef.current.observe(trackedTarget);
    }

    // Track layout/DOM changes that can move the CTA.
    const mutationObserver = new MutationObserver(scheduleUpdate);
    mutationObserver.observe(document.body, {
      subtree: true,
      childList: true,
    });

    window.addEventListener('resize', scheduleUpdate);
    window.visualViewport?.addEventListener('resize', scheduleUpdate);
    window.visualViewport?.addEventListener('scroll', scheduleUpdate);

    return () => {
      observerRef.current?.disconnect();
      observerRef.current = null;
      mutationObserver.disconnect();
      window.removeEventListener('resize', scheduleUpdate);
      window.visualViewport?.removeEventListener('resize', scheduleUpdate);
      window.visualViewport?.removeEventListener('scroll', scheduleUpdate);
    };
  }, [
    targetSelector,
    targetXRatio,
    targetYRatio,
    targetOffsetX,
    targetOffsetY,
    viewportOffsetXPercent,
    ultrawideOffsetXPercent,
    fallbackEnd,
  ]);

  useEffect(() => {
    if (styleRef.current) {
      document.head.removeChild(styleRef.current);
    }

    const style = document.createElement('style');
    styleRef.current = style;

    // Convert fadeDuration (ms) into keyframe percent.
    const fadeOutStart = Math.max(0, Math.min(99, 100 - ((fadeDuration / safeDuration) * 100)));

    style.innerHTML = `
@keyframes clickAnimation {
  0% {
    opacity: 0;
    top: ${resolvedStartY};
    left: ${resolvedStartX};
    transform: translateX(-50%) scale(${scaleStart});
  }

  33% {
    opacity: 1;
  }

  70% {
    opacity: 1;
    top: ${resolvedEnd.y};
    left: ${resolvedEnd.x};
    transform: translateX(-50%) scale(${scaleMid});
  }

  80% {
    top: ${resolvedEnd.y};
    left: ${resolvedEnd.x};
    transform: translateX(-50%) scale(${scaleClick});
  }

  88% {
    top: ${resolvedEnd.y};
    left: ${resolvedEnd.x};
    transform: translateX(-50%) scale(${scaleRebound});
  }

  ${fadeOutStart}% {
    opacity: 1;
  }

  100% {
    opacity: 0;
    top: ${resolvedEnd.y};
    left: ${resolvedEnd.x};
    transform: translateX(-50%) scale(${scaleEnd});
  }
}
`;
    document.head.appendChild(style);

    return () => {
      if (styleRef.current && document.head.contains(styleRef.current)) {
        document.head.removeChild(styleRef.current);
        styleRef.current = null;
      }
    };
  }, [
    resolvedStartX,
    resolvedStartY,
    resolvedEnd.x,
    resolvedEnd.y,
    safeDuration,
    fadeDuration,
    scaleStart,
    scaleMid,
    scaleClick,
    scaleRebound,
    scaleEnd,
  ]);

  useEffect(() => {
    let cancelled = false;

    const run = () => {
      if (cancelled) return;
      // Force a remount so CSS animation restarts cleanly each loop.
      setIsPlaying(true);
      setAnimationKey((key) => key + 1);

      if (loop) {
        timeoutRef.current = setTimeout(run, duration + loopDelay);
      }
    };

    timeoutRef.current = setTimeout(run, startDelay);

    return () => {
      cancelled = true;
      clearTimeout(timeoutRef.current);
    };
  }, [startDelay, duration, loop, loopDelay]);

  return (
    <div className="mouse-click-animation-container">
      {isPlaying && (
        <div
          key={animationKey}
          className="pointer-wrapper animating"
          style={{
            animation: `clickAnimation ${animationDurationSec}s cubic-bezier(0.4, 0.0, 0.2, 1) forwards`,
          }}
        >
          <img
            src={pointerSrc}
            alt={pointerAlt}
            className="pointer-image"
          />
        </div>
      )}
    </div>
  );
};

export default MouseClickAnimation;

