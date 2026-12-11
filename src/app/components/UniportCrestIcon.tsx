// Custom inline UNIPORT Crest SVG (inspired by University of Port Harcourt shield: flag bar, sun + open book, sailboat on water, bottom ribbon)
interface UniportCrestIconProps {
  className?: string;
}

export function UniportCrestIcon({ className = "w-9 h-9" }: UniportCrestIconProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      role="img"
      aria-label="UNIPORT Post-UTME"
    >
      {/* Outer shield outline */}
      <path
        d="M6.5 6.5C10.2 4.3 14 3.5 18 3.5C22 3.5 25.8 4.3 29.5 6.5V16.2C29.5 23.2 24.5 28.4 18 30.8C11.5 28.4 6.5 23.2 6.5 16.2V6.5Z"
        fill="#FFFFFF"
        stroke="#2F4EA2"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Top Nigerian green-white-green bar */}
      <path d="M8 7.5C10.1 6.3 12.1 5.7 14 5.3V8.8H8V7.5Z" fill="#009E49" />
      <path d="M28 7.5C25.9 6.3 23.9 5.7 22 5.3V8.8H28V7.5Z" fill="#009E49" />
      {/* Navy blue band with rising sun & open book */}
      <rect x="8" y="9.5" width="20" height="5" fill="#1E3A8A" />
      <path d="M15.2 12.2C15.2 10.8 16.4 9.8 18 9.8C19.6 9.8 20.8 10.8 20.8 12.2H15.2Z" fill="#FACC15" />
      <path
        d="M11.5 13.7L13.5 11.4L18 12.3L22.5 11.4L24.5 13.7L18 14L11.5 13.7Z"
        fill="#FFFFFF"
        stroke="#1E3A8A"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      {/* Sky-blue lower shield with sailboat */}
      <path
        d="M8 15.2H28V16.4C28 22.3 23.8 26.8 18 29C12.2 26.8 8 22.3 8 16.4V15.2Z"
        fill="#7DD3FC"
      />
      {/* Sailboat mast & white sail */}
      <line x1="19" y1="16.2" x2="19" y2="24.5" stroke="#1E3A8A" strokeWidth="1" />
      <path
        d="M19 16.4L24.5 23.2L19 23.8V16.4Z"
        fill="#FFFFFF"
        stroke="#1E3A8A"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      <line x1="19" y1="16.4" x2="15" y2="24.2" stroke="#1E3A8A" strokeWidth="0.8" />
      {/* Canoe hull & water ripples */}
      <path d="M12 24.4H24.5L23 25.7H13.5L12 24.4Z" fill="#1E3A8A" />
      <path d="M13.5 26.8H22.5M15.5 28H20.5" stroke="#1E3A8A" strokeWidth="0.8" strokeLinecap="round" />
      {/* Bottom curved navy ribbon */}
      <path
        d="M4.5 23.5C7.5 29.8 12.6 32.8 18 32.8C23.4 32.8 28.5 29.8 31.5 23.5L32.8 25.2C29.4 31.8 23.8 34.5 18 34.5C12.2 34.5 6.6 31.8 3.2 25.2L4.5 23.5Z"
        fill="#1E3A8A"
      />
    </svg>
  );
}
