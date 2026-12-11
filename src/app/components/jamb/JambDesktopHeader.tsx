// src/app/components/jamb/JambDesktopHeader.tsx
// Desktop top navigation bar for PC viewports (md: and above)

import React from "react";
import { JambTab } from "./JambBottomNav";

interface JambDesktopHeaderProps {
  activeTab: JambTab;
  onChangeTab: (tab: JambTab) => void;
  candidateName?: string;
  candidateCourse?: string;
}

const NAV_ITEMS: { id: JambTab; label: string }[] = [
  { id: "lobby", label: "Lobby" },
  { id: "analytics", label: "Analytics" },
  { id: "teacher", label: "Tammy" },
  { id: "profile", label: "Profile" },
];

export function JambDesktopHeader({
  activeTab,
  onChangeTab,
  candidateName = "Candidate",
  candidateCourse = "",
}: JambDesktopHeaderProps) {
  const safeName = candidateName.trim() || "Candidate";
  const initials = safeName
    .split(/\s+/)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const daysToUtme = Math.max(
    0,
    Math.ceil((Date.UTC(2027, 2, 14, 23, 0, 0) - Date.now()) / 86400000)
  );

  return (
    <header className="hidden md:block bg-white/95 backdrop-blur-xs border-b border-gray-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Left: Campus Guide Brand */}
        <button
          type="button"
          onClick={() => onChangeTab("lobby")}
          className="flex items-center gap-3 cursor-pointer shrink-0 text-left focus-visible:outline-2 focus-visible:outline-[#2F4EA2] rounded-lg"
        >
          <img
            src="/logo.png"
            alt="Campus Guide"
            width={36}
            height={36}
            className="w-9 h-9 rounded-lg object-contain shrink-0"
          />
          <div className="leading-tight">
            <span className="block text-sm font-extrabold text-[#111827] tracking-tight">
              Campus Guide
            </span>
            <span className="block text-[10px] font-semibold text-[#2F4EA2] uppercase tracking-[0.06em]">
              UTME CBT
            </span>
          </div>
        </button>

        {/* Center: Clean Horizontal Navigation */}
        <nav
          aria-label="Desktop Primary Navigation"
          className="flex items-center gap-1 h-full"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`relative h-full px-4 text-xs font-bold transition-colors duration-150 cursor-pointer flex items-center ${
                  active
                    ? "text-[#2F4EA2]"
                    : "text-gray-600 hover:text-[#111827]"
                }`}
              >
                <span>{item.label}</span>
                {active && (
                  <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-t-full bg-[#2F4EA2]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: UTME Countdown & Candidate Chip */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEF2FC] border border-[#2F4EA2]/15">
            <svg
              className="w-3.5 h-3.5 text-[#2F4EA2] shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <circle cx="12" cy="12" r="9" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 3" />
            </svg>
            <span className="text-xs font-bold text-[#2F4EA2] tabular-nums">
              {daysToUtme === 0 ? "UTME Underway" : `${daysToUtme}d to UTME`}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onChangeTab("profile")}
            className="flex items-center gap-2.5 pl-1.5 py-1 pr-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors border border-transparent hover:border-gray-200"
          >
            <div className="w-8 h-8 rounded-lg bg-[#2F4EA2] text-white flex items-center justify-center text-xs font-bold shrink-0">
              {initials}
            </div>
            <div className="text-left hidden lg:block">
              <span className="block text-xs font-bold text-[#111827] leading-tight truncate max-w-[140px]">
                {safeName}
              </span>
              {candidateCourse && (
                <span className="block text-[10px] text-gray-500 leading-none truncate max-w-[140px] mt-0.5">
                  {candidateCourse}
                </span>
              )}
            </div>
          </button>
        </div>
      </div>
    </header>
  );
}
