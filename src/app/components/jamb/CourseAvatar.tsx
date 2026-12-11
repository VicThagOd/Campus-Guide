import React from "react";

export type CourseAvatarTheme =
  | "law"
  | "computing"
  | "medical"
  | "engineering"
  | "science"
  | "commerce"
  | "agric"
  | "arts";

export function getCourseAvatarTheme(course?: string | null): CourseAvatarTheme {
  const c = (course || "").toLowerCase();
  if (/\b(law|legal|jurisprudence)\b/.test(c)) return "law";
  if (/(comput|software|cyber|data\s*science|information\s*tech|\bit\b)/.test(c)) return "computing";
  if (/\b(med|surg|nurs|pharm|anat|physiol|dent|midwif|therap|health|public\s*health|radiograph|optom)\b/.test(c)) return "medical";
  if (/\b(eng|arch|survey|build|estate|urban|mech|civil|elect|chem\s*eng|petrol|mechatron|aerospace)\b/.test(c)) return "engineering";
  if (/\b(agric|fisheries|forestry|aquaculture|wildlife|crop|soil)\b/.test(c)) return "agric";
  if (/\b(phys|chem|bio|math|stat|geol|microbio|biochem|zool|botany|science)\b/.test(c)) return "science";
  if (/\b(account|econ|bank|finan|bus|manage|market|comm|procure|insur)\b/.test(c)) return "commerce";
  return "arts";
}

interface CourseAvatarProps {
  course?: string | null;
  className?: string;
}

export function CourseAvatar({ course, className = "w-14 h-14 rounded-lg" }: CourseAvatarProps) {
  const theme = getCourseAvatarTheme(course);

  switch (theme) {
    case "computing":
      // Microchip / CPU processor emblem
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Computing microchip">
          <rect width="64" height="64" rx="12" fill="#0F172A" />
          {/* Top & Bottom Pins */}
          <path d="M22 10 V17 M32 10 V17 M42 10 V17 M22 47 V54 M32 47 V54 M42 47 V54" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" />
          {/* Left & Right Pins */}
          <path d="M10 22 H17 M10 32 H17 M10 42 H17 M47 22 H54 M47 32 H54 M47 42 H54" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" />
          {/* Outer Chip Package */}
          <rect x="17" y="17" width="30" height="30" rx="4" fill="#1E293B" stroke="#38BDF8" strokeWidth="2.5" />
          {/* Inner Silicon Die */}
          <rect x="24" y="24" width="16" height="16" rx="2" fill="#2F4EA2" stroke="#93C5FD" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="2.5" fill="#38BDF8" />
        </svg>
      );

    case "law":
      // Scales of Justice
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Law scales">
          <rect width="64" height="64" rx="12" fill="#18223D" />
          <line x1="32" y1="13" x2="32" y2="49" stroke="#FBBF24" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="16" y1="21" x2="48" y2="21" stroke="#FBBF24" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M16 21 L11 35 H21 Z" fill="none" stroke="#F8FAFC" strokeWidth="2" strokeLinejoin="round" />
          <path d="M48 21 L43 35 H53 Z" fill="none" stroke="#F8FAFC" strokeWidth="2" strokeLinejoin="round" />
          <rect x="22" y="48" width="20" height="4" rx="2" fill="#FBBF24" />
        </svg>
      );

    case "medical":
      // Medical Cross + Heartbeat Pulse
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Medical emblem">
          <rect width="64" height="64" rx="12" fill="#064E3B" />
          <path
            d="M27 14 H37 V27 H50 V37 H37 V50 H27 V37 H14 V27 H27 Z"
            fill="#10B981"
            fillOpacity="0.3"
            stroke="#34D399"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M15 32 H24 L28 22 L33 42 L38 28 L41 32 H49"
            fill="none"
            stroke="#ECFDF5"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "engineering":
      // Precision Gear
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Engineering gear">
          <rect width="64" height="64" rx="12" fill="#1E293B" />
          <path
            d="M29 12 H35 L36.5 17.5 C38 18 39.4 18.6 40.7 19.4 L45.5 16.5 L49.7 20.7 L46.8 25.5 C47.6 26.8 48.2 28.2 48.7 29.7 L54 31.2 V37.2 L48.7 38.7 C48.2 40.2 47.6 41.6 46.8 42.9 L49.7 47.7 L45.5 51.9 L40.7 49 C39.4 49.8 38 50.4 36.5 50.9 L35 56 H29 L27.5 50.9 C26 50.4 24.6 49.8 23.3 49 L18.5 51.9 L14.3 47.7 L17.2 42.9 C16.4 41.6 15.8 40.2 15.3 38.7 L10 37.2 V31.2 L15.3 29.7 C15.8 28.2 16.4 26.8 17.2 25.5 L14.3 20.7 L18.5 16.5 L23.3 19.4 C24.6 18.6 26 18 27.5 17.5 Z"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="34" r="7" fill="#2F4EA2" stroke="#F8FAFC" strokeWidth="2.2" />
        </svg>
      );

    case "science":
      // Atom / Orbital Nucleus (Physical & Natural Sciences)
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Science atom">
          <rect width="64" height="64" rx="12" fill="#1E3A8A" />
          <ellipse cx="32" cy="32" rx="21" ry="8.5" transform="rotate(35 32 32)" fill="none" stroke="#93C5FD" strokeWidth="2.2" />
          <ellipse cx="32" cy="32" rx="21" ry="8.5" transform="rotate(-35 32 32)" fill="none" stroke="#38BDF8" strokeWidth="2.2" />
          <circle cx="32" cy="32" r="5" fill="#FBBF24" />
        </svg>
      );

    case "agric":
      // Leaf & Sprout
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Agriculture leaf">
          <rect width="64" height="64" rx="12" fill="#14532D" />
          <path
            d="M18 46 C18 26 32 16 48 16 C48 34 38 46 18 46 Z"
            fill="#22C55E"
            fillOpacity="0.28"
            stroke="#86EFAC"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M16 48 L40 24" stroke="#DCFCE7" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case "commerce":
      // Financial Bar Chart + Growth Line
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Commerce chart">
          <rect width="64" height="64" rx="12" fill="#111827" />
          <rect x="14" y="34" width="8" height="16" rx="2" fill="#3B82F6" />
          <rect x="28" y="26" width="8" height="24" rx="2" fill="#10B981" />
          <rect x="42" y="16" width="8" height="34" rx="2" fill="#F59E0B" />
          <path d="M14 25 L28 19 L46 11" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    default:
      // Arts & Humanities: Open Book
      return (
        <svg viewBox="0 0 64 64" className={className} aria-label="Arts book">
          <rect width="64" height="64" rx="12" fill="#2F4EA2" />
          <path
            d="M14 20 C20 17 27 17 32 21 C37 17 44 17 50 20 V46 C44 43 37 43 32 47 C27 43 20 43 14 46 Z"
            fill="#FFFFFF"
            fillOpacity="0.16"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <line x1="32" y1="21" x2="32" y2="47" stroke="#93C5FD" strokeWidth="2.2" />
        </svg>
      );
  }
}
