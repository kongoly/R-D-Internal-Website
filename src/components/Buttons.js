/**
 * src/components/Buttons.js
 * Shared button component.
 * - `variant` chooses style class (`main-button` / `secondary-button`).
 * - `as` chooses element type: router `<Link>` or native `<button>`.
 * - main variant uses pointer position to drive ripple origin via CSS vars.
 */
import React from "react";
import { Link } from "react-router-dom";
import "../css/Buttons.css";

export default function Button({
  variant = "main",
  as = "button",
  to,
  type = "button",
  onClick,
  children,
}) {
  const className = `${variant}-button`;

  const handlePointerEnter = (e) => {
    if (variant !== "main") return;
    const rect = e.currentTarget.getBoundingClientRect();
    // `--x` / `--y` are consumed by Buttons.css for ripple center.
    e.currentTarget.style.setProperty("--x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - rect.top}px`);
    e.currentTarget.classList.add("hovered");
  };

  const handlePointerMove = (e) => {
    if (variant !== "main") return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - rect.top}px`);
  };

  const handlePointerLeave = (e) => {
    if (variant !== "main") return;
    e.currentTarget.classList.remove("hovered");
    e.currentTarget.classList.remove("pressed");
  };

  const handlePointerDown = (e) => {
    if (variant !== "main") return;
    e.currentTarget.classList.add("pressed");
  };

  const handlePointerUp = (e) => {
    if (variant !== "main") return;
    const el = e.currentTarget;
    // Small delay keeps click press effect visible.
    setTimeout(() => {
      el.classList.remove("pressed");
    }, 100);
  };

  // Link mode: navigation button.
  if (as === "link") {
    return (
      <Link
        to={to}
        className={className}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        <span>{children}</span>
      </Link>
    );
  }

  return (
    // Native button mode: form actions / callbacks.
    <button
      type={type}
      onClick={onClick}
      className={className}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      <span>{children}</span>
    </button>
  );
}
