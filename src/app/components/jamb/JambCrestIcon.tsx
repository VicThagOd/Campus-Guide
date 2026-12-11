// src/app/components/jamb/JambCrestIcon.tsx
// Custom inline SVG emblem inspired by the official JAMB crest (book, torch, Nigerian green & white seal)

import React from "react";

interface JambCrestIconProps {
  className?: string;
}

export function JambCrestIcon({ className = "w-9 h-9" }: JambCrestIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      role="img"
      aria-label="JAMB UTME"
      className={className}
    >
      {/* Outer Nigerian Green Seal */}
      <circle cx="12" cy="12" r="10" fill="#008751" />
      <circle cx="12" cy="12" r="8.2" fill="#FFFFFF" />
      <circle cx="12" cy="12" r="7.2" fill="none" stroke="#008751" strokeWidth="0.9" />

      {/* Rising Torch & Flame (Enlightenment) */}
      <path
        d="M12 4.8C12.9 5.9 13.4 6.7 13.4 7.5C13.4 8.3 12.8 8.9 12 8.9C11.2 8.9 10.6 8.3 10.6 7.5C10.6 6.7 11.1 5.9 12 4.8Z"
        fill="#D97706"
      />
      <path
        d="M11.2 9.4H12.8L12.4 13.2H11.6L11.2 9.4Z"
        fill="#008751"
      />

      {/* Open Book (Knowledge & Integrity) */}
      <path
        d="M6.8 13.2C8.4 12.5 10.4 12.6 12 13.5C13.6 12.6 15.6 12.5 17.2 13.2V17.4C15.6 16.8 13.6 16.9 12 17.7C10.4 16.9 8.4 16.8 6.8 17.4V13.2Z"
        fill="#EEF2FC"
        stroke="#008751"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <line x1="12" y1="13.5" x2="12" y2="17.6" stroke="#008751" strokeWidth="1.15" strokeLinecap="round" />
    </svg>
  );
}
