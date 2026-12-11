// src/app/components/jamb/JambOnboardingSplash.tsx
// Screen 1: Welcome splash with student visual, headline, and multi-element pill CTA

import React from "react";

interface JambOnboardingSplashProps {
  onContinue: () => void;
}

export function JambOnboardingSplash({ onContinue }: JambOnboardingSplashProps) {
  return (
    <div className="w-full max-w-md md:max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 flex flex-col justify-center min-h-[80vh]">
      <div className="bg-white rounded-3xl md:rounded-[40px] border border-[#BFC3C6] p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* Left: Hero Card with Student Portrait */}
          <div className="md:col-span-6">
            <div className="w-full h-[240px] sm:h-[320px] md:h-[420px] rounded-[24px] md:rounded-[30px] bg-[#EEF2FC] border border-[#BFC3C6]/60 relative overflow-hidden flex flex-col items-center justify-end">
              <img src="/student_hero.png" alt="Student" className="w-full h-full object-cover" />
            </div>
          </div>

          {/* Right: Crisp Headline & Actions */}
          <div className="md:col-span-6 flex flex-col justify-between space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#111827] leading-tight tracking-tight">
                Thrilled to Join Your Learning Journey
              </h1>
            </div>

            {/* Multi-part Pill Button Matching Reference Screen 1 */}
            <div className="pt-2">
              <button
                type="button"
                onClick={onContinue}
                className="w-full h-15 rounded-full bg-white border border-[#BFC3C6] px-3.5 flex items-center justify-between hover:bg-gray-50 active:scale-[0.99] transition-all cursor-pointer group"
              >
                {/* Left Circular Checkmark Badge */}
                <div className="w-10 h-10 rounded-full bg-[#EEF2FC] border border-[#2F4EA2]/20 flex items-center justify-center text-[#2F4EA2] shrink-0">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.6}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>

                <span className="text-sm font-bold text-[#111827]">Continue to Subject Selection</span>

                {/* Right Circular Badge with 3 Overlapping Chevrons */}
                <div className="w-10 h-10 rounded-full bg-gray-50 border border-gray-200 flex items-center justify-center shrink-0 group-hover:bg-[#EEF2FC] transition-colors">
                  <div className="flex items-center -space-x-1.5 text-[#111827]">
                    <svg className="w-3.5 h-3.5 opacity-30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                    <svg className="w-3.5 h-3.5 opacity-60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                    <svg className="w-3.5 h-3.5 opacity-100" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
