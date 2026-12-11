// src/app/components/jamb/JambBottomNav.tsx
// Floating bottom navigation pill using Hugeicons & enlarged Tammy Robot + Sparkle SVG

import React from "react";
import { Home01Icon, Analytics01Icon, UserIcon } from "hugeicons-react";

export type JambTab = "lobby" | "analytics" | "teacher" | "profile";

interface JambBottomNavProps {
  activeTab: JambTab;
  onChangeTab: (tab: JambTab) => void;
}

export function JambBottomNav({ activeTab, onChangeTab }: JambBottomNavProps) {
  return (
    <nav
      aria-label="CBT Navigation"
      className="md:hidden fixed bottom-4 left-1/2 -translate-x-1/2 w-[92%] max-w-[420px] bg-white/95 backdrop-blur-md rounded-full border border-[#BFC3C6] px-2 py-1.5 flex items-center justify-around z-40"
    >
      {/* Tab 1: Lobby */}
      <button
        type="button"
        onClick={() => onChangeTab("lobby")}
        className={`flex items-center gap-1.5 py-2 rounded-full text-xs font-bold transition-all duration-300 ease-out cursor-pointer ${
          activeTab === "lobby"
            ? "px-4 bg-[#2F4EA2] text-white"
            : "px-2.5 text-[#6B7280] hover:text-[#111827]"
        }`}
      >
        <Home01Icon size={19} strokeWidth={2} />
        {activeTab === "lobby" && <span>Lobby</span>}
      </button>

      {/* Tab 2: Analytics */}
      <button
        type="button"
        onClick={() => onChangeTab("analytics")}
        className={`flex items-center gap-1.5 py-2 rounded-full text-xs font-bold transition-all duration-300 ease-out cursor-pointer ${
          activeTab === "analytics"
            ? "px-4 bg-[#2F4EA2] text-white"
            : "px-2.5 text-[#6B7280] hover:text-[#111827]"
        }`}
      >
        <Analytics01Icon size={19} strokeWidth={2} />
        {activeTab === "analytics" && <span>Analytics</span>}
      </button>

      {/* Tab 3: Tammy (Enlarged Robot + Sparkle SVG with tight viewBox) */}
      <button
        type="button"
        onClick={() => onChangeTab("teacher")}
        className={`flex items-center gap-1.5 py-2 rounded-full text-xs font-bold transition-all duration-300 ease-out cursor-pointer ${
          activeTab === "teacher"
            ? "px-4 bg-[#2F4EA2] text-white"
            : "px-2.5 text-[#6B7280] hover:text-[#111827]"
        }`}
      >
        <svg
          className="w-[21px] h-[21px] shrink-0"
          viewBox="1.5 4.5 21 16"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="4" y="6" width="15.5" height="10.5" rx="4.2" />
          <path d="M2.5 10v2.5M21 10v2.5" />
          <rect x="8.2" y="9.2" width="2.1" height="2.1" rx="0.5" fill="currentColor" stroke="none" />
          <rect x="13.2" y="9.2" width="2.1" height="2.1" rx="0.5" fill="currentColor" stroke="none" />
          <path d="M9.8 13.8h3.9" />
          <path
            d="M19.2 14.5l.75 1.9 1.9.75-1.9.75-.75 1.9-.75-1.9-1.9-.75 1.9-.75z"
            fill="currentColor"
            stroke="none"
          />
        </svg>
        {activeTab === "teacher" && <span>Tammy</span>}
      </button>

      {/* Tab 4: Profile */}
      <button
        type="button"
        onClick={() => onChangeTab("profile")}
        className={`flex items-center gap-1.5 py-2 rounded-full text-xs font-bold transition-all duration-300 ease-out cursor-pointer ${
          activeTab === "profile"
            ? "px-4 bg-[#2F4EA2] text-white"
            : "px-2.5 text-[#6B7280] hover:text-[#111827]"
        }`}
      >
        <UserIcon size={19} strokeWidth={2} />
        {activeTab === "profile" && <span>Profile</span>}
      </button>
    </nav>
  );
}
