// src/app/components/jamb/RollingTimer.tsx
// Crisp rolling-digit countdown timer using CSS keyframes (outgoing pans down, incoming pans from top)

import React, { useEffect, useRef, useState } from "react";

interface RollingDigitProps {
  char: string;
  reducedMotion: boolean;
}

function RollingDigit({ char, reducedMotion }: RollingDigitProps) {
  const prevCharRef = useRef(char);
  const [animState, setAnimState] = useState<{
    current: string;
    previous: string | null;
    tick: number;
  }>({ current: char, previous: null, tick: 0 });

  useEffect(() => {
    if (char === prevCharRef.current) return;
    const prev = prevCharRef.current;
    prevCharRef.current = char;

    if (reducedMotion || !/\d/.test(char)) {
      setAnimState((s) => ({ current: char, previous: null, tick: s.tick }));
      return;
    }

    setAnimState((s) => ({ current: char, previous: prev, tick: s.tick + 1 }));
    const timer = window.setTimeout(() => {
      setAnimState((s) => ({ ...s, previous: null }));
    }, 240);

    return () => window.clearTimeout(timer);
  }, [char, reducedMotion]);

  if (!/\d/.test(char)) {
    return (
      <span className="inline-flex items-center justify-center h-[1.25em] px-[1px] leading-none">
        {char}
      </span>
    );
  }

  if (reducedMotion) {
    return (
      <span className="inline-flex items-center justify-center w-[0.62em] h-[1.25em] leading-none">
        {animState.current}
      </span>
    );
  }

  return (
    <span className="relative inline-flex items-center justify-center w-[0.62em] h-[1.25em] overflow-hidden leading-none">
      {animState.previous !== null && (
        <span
          key={`out-${animState.tick}`}
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center"
          style={{
            animation: "cgDigitOut 220ms cubic-bezier(0.22, 1, 0.36, 1) forwards",
          }}
        >
          {animState.previous}
        </span>
      )}
      <span
        key={`in-${animState.tick}`}
        className="absolute inset-0 flex items-center justify-center"
        style={
          animState.tick > 0 && animState.previous !== null
            ? { animation: "cgDigitIn 220ms cubic-bezier(0.22, 1, 0.36, 1) forwards" }
            : undefined
        }
      >
        {animState.current}
      </span>
    </span>
  );
}

interface RollingTimerProps {
  formattedTime: string;
  reducedMotion?: boolean;
  className?: string;
}

export function RollingTimer({
  formattedTime,
  reducedMotion = false,
  className = "",
}: RollingTimerProps) {
  const osReduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const disableAnim = reducedMotion || osReduced;

  return (
    <>
      <style>{`
        @keyframes cgDigitIn {
          0% { transform: translateY(-85%); opacity: 0.15; }
          100% { transform: translateY(0%); opacity: 1; }
        }
        @keyframes cgDigitOut {
          0% { transform: translateY(0%); opacity: 1; }
          100% { transform: translateY(85%); opacity: 0; }
        }
      `}</style>
      <div
        className={`inline-flex items-center tabular-nums select-none ${className}`}
        aria-label={`Time remaining: ${formattedTime}`}
      >
        {formattedTime.split("").map((ch, idx) => (
          <RollingDigit key={idx} char={ch} reducedMotion={disableAnim} />
        ))}
      </div>
    </>
  );
}
