// src/app/components/jamb/JambSubjectIcons.tsx
// Authentic Phosphor Icons for all 15 Nigerian JAMB UTME subjects (Bold / Crisp)

import React from "react";
import {
  PiChatCircleDotsBold,
  PiCalculatorBold,
  PiAtomBold,
  PiFlaskBold,
  PiDnaBold,
  PiTrendUpBold,
  PiBuildingsBold,
  PiShoppingBagBold,
  PiBookOpenBold,
  PiCrossBold,
  PiMoonStarsBold,
  PiPlantBold,
  PiGlobeBold,
  PiReceiptBold,
  PiScrollBold,
} from "react-icons/pi";

interface SubjectIconProps {
  slug: string;
  className?: string;
}

export function JambSubjectIcon({ slug, className = "w-4 h-4" }: SubjectIconProps) {
  const normalized = slug.toLowerCase();

  switch (normalized) {
    case "english":
    case "use-of-english":
    case "use of english":
      return (
        <svg
          viewBox="0 0 28 20"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <text
            x="14"
            y="14.5"
            textAnchor="middle"
            fill="currentColor"
            fontSize="11.5"
            fontWeight="800"
            letterSpacing="-0.5"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            ABC
          </text>
        </svg>
      );

    case "mathematics":
    case "math":
      return <PiCalculatorBold className={className} />;

    case "physics":
      return <PiAtomBold className={className} />;

    case "chemistry":
      return <PiFlaskBold className={className} />;

    case "biology":
      return <PiDnaBold className={className} />;

    case "economics":
      return <PiTrendUpBold className={className} />;

    case "government":
      return <PiBuildingsBold className={className} />;

    case "commerce":
      return <PiShoppingBagBold className={className} />;

    case "literature":
    case "englishlit":
    case "literature-in-english":
    case "literature in english":
      return <PiBookOpenBold className={className} />;

    case "crk":
    case "christian-religious-knowledge":
      return <PiCrossBold className={className} />;

    case "irk":
    case "islamic-religious-knowledge":
      return <PiMoonStarsBold className={className} />;

    case "agric":
    case "agricultural-science":
      return <PiPlantBold className={className} />;

    case "geography":
      return <PiGlobeBold className={className} />;

    case "accounting":
    case "financial-accounting":
      return <PiReceiptBold className={className} />;

    case "history":
      return <PiScrollBold className={className} />;

    default:
      return <PiBookOpenBold className={className} />;
  }
}
