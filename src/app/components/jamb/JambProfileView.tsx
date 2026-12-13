// src/app/components/jamb/JambProfileView.tsx
// Candidate Profile: Combination Manager (1-time change lock) & Appearance/Accessibility/Exam Settings

import React, { useEffect, useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import { SUBJECT_DISPLAY_NAMES } from "../../lib/jambGenerator";
import { JambSubjectIcon } from "./JambSubjectIcons";
import { CourseAvatar } from "./CourseAvatar";
import { whatsappLink, whatsappMessages } from "../../../lib/whatsapp";
import { PiWhatsappLogoBold } from "react-icons/pi";
import { supabase } from "../../lib/supabaseClient";
import { fetchUserAccess, isCbtAccessExpired, UserAccess } from "../../lib/userAccess";
import { initializeFlutterwavePayment } from "../../lib/flutterwavePayment";
import { getFirstName } from "../../../lib/userDisplay";
import { applyTheme, getStoredTheme, ThemeMode } from "../../../lib/theme";
import { ReferralCard } from "../ReferralCard";

interface JambProfileViewProps {
  selectedSubjects: string[];
  selectedCourse?: string;
  canChangeCombination?: boolean;
  onChangeCombination: () => void;
}

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

function ToggleRow({ label, description, checked, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-1.5">
      <div className="min-w-0">
        <span className="text-xs font-bold text-gray-900 block">{label}</span>
        <span className="text-[11px] text-gray-600 block">{description}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2F4EA2] ${
          checked ? "bg-[#2F4EA2]" : "bg-gray-300"
        }`}
      >
        <span
          className={`inline-block h-4.5 w-4.5 rounded-full bg-white transition-transform duration-150 ${
            checked ? "translate-x-5.5" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

export function JambProfileView({
  selectedSubjects,
  selectedCourse,
  canChangeCombination = true,
  onChangeCombination,
}: JambProfileViewProps) {
  const { profile, user } = useAuth();

  // Appearance & Accessibility
  const [textSize, setTextSize] = useState<"standard" | "large" | "xlarge">(() => {
    const saved = localStorage.getItem("cg_cbt_text_size");
    if (saved === "large" || saved === "xlarge") return saved;
    return "standard";
  });
  const [highContrast, setHighContrast] = useState<boolean>(() => {
    return localStorage.getItem("cg_cbt_high_contrast") === "true";
  });
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    return localStorage.getItem("cg_cbt_reduced_motion") === "true";
  });
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getStoredTheme());

  // Exam Preferences
  const [autoAdvance, setAutoAdvance] = useState<boolean>(() => {
    return localStorage.getItem("cg_cbt_auto_advance") === "true";
  });
  const [keyboardShortcuts, setKeyboardShortcuts] = useState<boolean>(() => {
    return localStorage.getItem("cg_cbt_keyboard_shortcuts") !== "false";
  });
  const [hideTimer, setHideTimer] = useState<boolean>(() => {
    return localStorage.getItem("cg_cbt_hide_timer") === "true";
  });
  const [historyCleared, setHistoryCleared] = useState(false);

  // UTME Subscription & 1-Month Access Code state
  const [userAccess, setUserAccess] = useState<UserAccess | null>(null);
  const [loadingAccess, setLoadingAccess] = useState<boolean>(false);
  const [selectedMonths, setSelectedMonths] = useState<number>(1);
  const [subscribing, setSubscribing] = useState<boolean>(false);
  const [accessCodeInput, setAccessCodeInput] = useState<string>("");
  const [redeemingCode, setRedeemingCode] = useState<boolean>(false);
  const [subFeedback, setSubFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (!user?.id) {
      setUserAccess(null);
      return;
    }
    let mounted = true;
    setLoadingAccess(true);
    fetchUserAccess(user.id)
      .then((acc) => {
        if (mounted) setUserAccess(acc);
      })
      .finally(() => {
        if (mounted) setLoadingAccess(false);
      });
    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const candidateName = getFirstName(profile, user?.email, "Candidate");
  const candidateEmail = profile?.email || user?.email || "";

  const isSubExpired = isCbtAccessExpired(userAccess?.jamb_expires_at || null);
  const isSubActive = Boolean(userAccess?.jamb_access && !isSubExpired);
  const expiryDateObj = userAccess?.jamb_expires_at ? new Date(userAccess.jamb_expires_at) : null;
  const queuedCoupons = Number(userAccess?.jamb_coupon_months ?? 0);
  const daysRemaining = expiryDateObj
    ? Math.max(0, Math.ceil((expiryDateObj.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;
  const projectedExpiryDate = new Date(
    Math.max(Date.now(), isSubActive && expiryDateObj ? expiryDateObj.getTime() : Date.now()) +
      selectedMonths * 30 * 24 * 60 * 60 * 1000
  );

  const handleSubscribe = async () => {
    if (!user?.id || !candidateEmail) {
      setSubFeedback({ type: "err", text: "Please sign in first to subscribe." });
      return;
    }
    setSubscribing(true);
    setSubFeedback(null);
    try {
      const totalAmount = selectedMonths * 1000;
      const checkoutUrl = await initializeFlutterwavePayment({
        amount: totalAmount,
        paymentType: "jamb",
        months: selectedMonths,
        userId: user.id,
        email: candidateEmail,
        name: candidateName,
        course: onboardingCourse,
      });
      window.location.href = checkoutUrl;
    } catch (err: unknown) {
      setSubFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Could not start Flutterwave checkout.",
      });
      setSubscribing(false);
    }
  };

  const handleRedeemCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = accessCodeInput.trim().toUpperCase();
    if (!cleaned || redeemingCode) return;
    if (!user?.id) {
      setSubFeedback({ type: "err", text: "Please sign in first to redeem a code." });
      return;
    }
    setRedeemingCode(true);
    setSubFeedback(null);
    try {
      const { data, error } = await supabase.rpc("redeem_jamb_unlock_code", {
        p_code: cleaned,
      });
      if (error) throw error;
      if (data?.code_type && data.code_type !== "jamb") {
        throw new Error("This is a Post-UTME code. Please enter a JAMB access code here.");
      }
      const nextExpiresAt = data?.expires_at || null;
      setUserAccess((prev) => ({
        pdf_access: prev?.pdf_access ?? false,
        cbt_access: prev?.cbt_access ?? false,
        cbt_expires_at: prev?.cbt_expires_at ?? null,
        jamb_access: true,
        jamb_expires_at: nextExpiresAt,
        jamb_coupon_months: prev?.jamb_coupon_months ?? 0,
        cbt_coupon_months: prev?.cbt_coupon_months ?? 0,
      }));
      setAccessCodeInput("");
      setSubFeedback({
        type: "ok",
        text: nextExpiresAt
          ? `1-month code activated. Expires ${new Date(nextExpiresAt).toLocaleDateString("en-NG", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}.`
          : "1-month access code activated.",
      });
    } catch (err: unknown) {
      setSubFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Invalid or already used access code.",
      });
    } finally {
      setRedeemingCode(false);
    }
  };
  const onboardingCourse =
    selectedCourse ||
    localStorage.getItem("cg_jamb_course") ||
    profile?.course ||
    "Medicine & Surgery";

  const getInitials = (name: string) =>
    name
      .trim()
      .split(/\s+/)
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

  const handleResetQuestionHistory = () => {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith("cg_seen_qids_") || k.startsWith("cg_recent_trials_"))
        .forEach((k) => localStorage.removeItem(k));
      setHistoryCleared(true);
      setTimeout(() => setHistoryCleared(false), 2500);
    } catch {}
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 pb-28 md:pb-12">
      <div className="flex items-center justify-between">
        <h2 className="text-xl lg:text-2xl font-bold text-[#111827] tracking-[-0.02em]">
          Candidate Profile
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Candidate Identity & Selected Course */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-5 rounded-xl bg-white border border-gray-200 flex items-center gap-4">
            <CourseAvatar course={onboardingCourse} className="w-14 h-14 rounded-lg shrink-0" />
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-bold text-[#111827] truncate">{candidateName}</h3>
              {candidateEmail && (
                <p className="text-xs text-gray-600 truncate mt-0.5">{candidateEmail}</p>
              )}
            </div>
          </div>

          <div className="p-5 rounded-xl bg-white border border-gray-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-600 font-semibold">Chosen Course</span>
              {canChangeCombination ? (
                <button
                  type="button"
                  onClick={onChangeCombination}
                  className="text-xs font-bold text-[#2F4EA2] hover:underline cursor-pointer"
                >
                  Change
                </button>
              ) : (
                <span className="text-[11px] font-semibold text-gray-500">Locked</span>
              )}
            </div>
            <p className="text-sm font-bold text-[#111827]">{onboardingCourse}</p>
          </div>

          {/* UTME Subscription & 1-Month Code Card */}
          <div className="p-5 rounded-xl bg-white border border-gray-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-[#111827] tracking-[-0.01em]">
                  UTME Subscription
                </h4>
                <p className="text-xs text-gray-600 mt-0.5 tabular-nums">
                  ₦1,000 per month
                </p>
              </div>
              {loadingAccess ? (
                <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-gray-100 text-gray-600">
                  Checking...
                </span>
              ) : isSubActive ? (
                <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Active
                </span>
              ) : isSubExpired ? (
                <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200">
                  Expired
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                  Free Plan
                </span>
              )}
            </div>

            {/* Expiry Readout */}
            <div className="rounded-lg bg-[#F7F8FA] border border-gray-200/80 px-3.5 py-2.5 space-y-0.5">
              {isSubActive && expiryDateObj ? (
                <>
                  <p className="text-xs font-semibold text-[#111827] tabular-nums">
                    Expires on{" "}
                    {expiryDateObj.toLocaleDateString("en-NG", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                  <p className="text-[11px] text-gray-600 tabular-nums">
                    {daysRemaining} {daysRemaining === 1 ? "day" : "days"} remaining
                  </p>
                </>
              ) : isSubExpired && expiryDateObj ? (
                <p className="text-xs font-semibold text-red-700 tabular-nums">
                  Expired on{" "}
                  {expiryDateObj.toLocaleDateString("en-NG", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              ) : (
                <p className="text-xs text-gray-600">
                  Subscribe or redeem a 1-month code to unlock unlimited UTME mocks and Tammy AI.
                </p>
              )}
              {queuedCoupons > 0 && (
                <p className="text-[11px] font-semibold text-[#2F4EA2] pt-1">
                  {queuedCoupons} free {queuedCoupons === 1 ? "month coupon" : "month coupons"} queued (activates automatically when your current plan expires).
                </p>
              )}
            </div>

            {!isSubActive && (
              <>
                {/* Duration Selector */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-800">Select Duration</span>
                    <span className="text-xs font-bold text-[#111827] tabular-nums">
                      ₦{(selectedMonths * 1000).toLocaleString()}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[1, 2, 3, 4].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setSelectedMonths(m)}
                        className={`py-2 rounded-lg text-xs font-bold border tabular-nums transition-colors cursor-pointer ${
                          selectedMonths === m
                            ? "bg-[#2F4EA2] text-white border-[#2F4EA2]"
                            : "bg-white text-gray-700 border-gray-200 hover:border-[#2F4EA2]"
                        }`}
                      >
                        {m} {m === 1 ? "mo" : "mos"}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-gray-600 tabular-nums">
                    Covers {selectedMonths * 30} days, expiring{" "}
                    <span className="font-semibold text-[#111827]">
                      {projectedExpiryDate.toLocaleDateString("en-NG", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleSubscribe()}
                  disabled={subscribing}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#2F4EA2] hover:bg-blue-800 disabled:opacity-50 text-white text-xs sm:text-sm font-bold tabular-nums transition-colors cursor-pointer"
                >
                  {subscribing
                    ? "Redirecting to Flutterwave..."
                    : `Subscribe for ${selectedMonths} ${selectedMonths === 1 ? "Month" : "Months"} (₦${(
                        selectedMonths * 1000
                      ).toLocaleString()})`}
                </button>

                {/* 1-Month Access Code Redemption */}
                <form onSubmit={handleRedeemCode} className="pt-3 border-t border-gray-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="jamb-access-code" className="text-xs font-semibold text-gray-800">
                      Have a JAMB Access Code?
                    </label>
                    <span className="text-[11px] text-gray-500">Covers 1 month</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="jamb-access-code"
                      type="text"
                      value={accessCodeInput}
                      onChange={(e) => setAccessCodeInput(e.target.value.toUpperCase())}
                      placeholder="CGJ-XXXX-XXXX"
                      style={{
                        fontFamily:
                          'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                      }}
                      className="flex-1 px-3 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-[#111827] uppercase tracking-wider outline-none focus-visible:ring-2 focus-visible:ring-[#2F4EA2]/50 focus:border-[#2F4EA2]"
                    />
                    <button
                      type="submit"
                      disabled={!accessCodeInput.trim() || redeemingCode}
                      className="px-3.5 py-2 rounded-lg border border-[#2F4EA2] text-[#2F4EA2] hover:bg-[#EEF2FC] disabled:opacity-40 text-xs font-bold transition-colors cursor-pointer shrink-0"
                    >
                      {redeemingCode ? "Activating..." : "Redeem"}
                    </button>
                  </div>
                </form>
              </>
            )}

            {subFeedback && (
              <p
                className={`text-xs font-medium rounded-lg px-3 py-2 ${
                  subFeedback.type === "ok"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                {subFeedback.text}
              </p>
            )}
          </div>

          <a
            href={whatsappLink(whatsappMessages.jambHelp())}
            target="_blank"
            rel="noopener noreferrer"
            className="p-4 rounded-xl bg-white border border-gray-200 hover:border-[#2F4EA2] flex items-center justify-between gap-3 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                <PiWhatsappLogoBold className="w-5 h-5 text-[#16A34A]" />
              </div>
              <div>
                <span className="block text-xs font-bold text-[#111827]">Contact Campus Guide</span>
                <span className="block text-[11px] text-gray-600">Need help with CBT or admissions?</span>
              </div>
            </div>
            <span className="text-xs font-bold text-[#2F4EA2]">Chat</span>
          </a>

          <ReferralCard userId={user?.id} username={profile?.username} scope="jamb" />
        </div>

        {/* Right Column: Combination, Exam Settings & Accessibility */}
        <div className="lg:col-span-7 space-y-6">
          <div className="p-5 rounded-xl bg-white border border-gray-200 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#111827]">Subject Combination</h4>
              <span className="text-[11px] font-semibold text-gray-500">
                {canChangeCombination ? "1 change available" : "Change used (1/1)"}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {selectedSubjects.map((slug) => (
                <div
                  key={slug}
                  className="p-3.5 rounded-lg bg-[#EEF2FC] text-[#2F4EA2] text-xs font-bold flex flex-col items-center justify-center text-center gap-2 border border-[#2F4EA2]/10"
                >
                  <JambSubjectIcon slug={slug} className="w-5 h-5 text-[#2F4EA2]" />
                  <span className="truncate max-w-full">
                    {SUBJECT_DISPLAY_NAMES[slug] || slug}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              disabled={!canChangeCombination}
              onClick={onChangeCombination}
              className={`w-full min-h-[44px] py-2.5 text-xs font-bold rounded-lg transition-colors duration-150 ${
                canChangeCombination
                  ? "text-[#2F4EA2] bg-blue-50/70 hover:bg-blue-100 cursor-pointer"
                  : "text-gray-500 bg-gray-100 cursor-not-allowed"
              }`}
            >
              {canChangeCombination
                ? "Change Subject Combination (1 Time Only)"
                : "Subject Combination Locked"}
            </button>
          </div>

          {/* Exam Preferences */}
          <div className="p-5 rounded-xl bg-white border border-gray-200 space-y-3">
            <h4 className="text-sm font-bold text-[#111827]">Exam Settings</h4>

            <ToggleRow
              label="Auto-Advance on Option Selection"
              description="Move to the next question automatically after picking an answer"
              checked={autoAdvance}
              onChange={(next) => {
                setAutoAdvance(next);
                localStorage.setItem("cg_cbt_auto_advance", String(next));
              }}
            />

            <ToggleRow
              label="Hide Exam Countdown Timer"
              description="Keep duration tracking active without displaying the ticking clock"
              checked={hideTimer}
              onChange={(next) => {
                setHideTimer(next);
                localStorage.setItem("cg_cbt_hide_timer", String(next));
              }}
            />

            <ToggleRow
              label="Keyboard Shortcuts (PC)"
              description="Use A - D to answer and N / P or arrow keys to navigate"
              checked={keyboardShortcuts}
              onChange={(next) => {
                setKeyboardShortcuts(next);
                localStorage.setItem("cg_cbt_keyboard_shortcuts", String(next));
              }}
            />

            <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-gray-900 block">
                  Reset Seen Question History
                </span>
                <span className="text-[11px] text-gray-600">
                  Allow previously attempted questions to reappear in mocks
                </span>
              </div>
              <button
                type="button"
                onClick={handleResetQuestionHistory}
                className="px-3.5 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-bold text-gray-800 cursor-pointer shrink-0 transition-colors"
              >
                {historyCleared ? "Cleared" : "Reset"}
              </button>
            </div>
          </div>

          {/* Appearance & Accessibility */}
          <div className="p-5 rounded-xl bg-white border border-gray-200 space-y-4">
            <h4 className="text-sm font-bold text-[#111827]">Appearance & Accessibility</h4>

            <div className="space-y-2">
              <span className="text-xs font-bold text-gray-900 block">Theme</span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "system", label: "Device" },
                    { id: "light", label: "Light" },
                    { id: "dark", label: "Dark" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setThemeMode(opt.id);
                      applyTheme(opt.id);
                    }}
                    className={`py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      themeMode === opt.id
                        ? "bg-[#2F4EA2] text-white border-[#2F4EA2]"
                        : "bg-white text-gray-700 border-gray-200 hover:border-[#2F4EA2]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="text-xs font-bold text-gray-900 block">Exam Reading Text Size</span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "standard", label: "Default" },
                    { id: "large", label: "Large" },
                    { id: "xlarge", label: "Largest" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setTextSize(opt.id);
                      localStorage.setItem("cg_cbt_text_size", opt.id);
                      document.documentElement.dataset.cgTextSize = opt.id;
                    }}
                    className={`py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      textSize === opt.id
                        ? "bg-[#2F4EA2] text-white border-[#2F4EA2]"
                        : "bg-white text-gray-700 border-gray-200 hover:border-[#2F4EA2]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-gray-200/80">
                <p
                  className={`font-medium text-gray-800 leading-relaxed transition-all duration-150 ${
                    textSize === "xlarge"
                      ? "text-lg sm:text-xl"
                      : textSize === "large"
                      ? "text-base sm:text-lg"
                      : "text-sm"
                  }`}
                >
                  Sample question text: Calculate the velocity of a body after 4 seconds.
                </p>
              </div>
            </div>

            <ToggleRow
              label="High-Contrast Exam Mode"
              description="Increase text and border contrast for glare-free reading"
              checked={highContrast}
              onChange={(next) => {
                setHighContrast(next);
                localStorage.setItem("cg_cbt_high_contrast", String(next));
              }}
            />

            <ToggleRow
              label="Reduced Motion"
              description="Disable UI transitions and animations during timed exams"
              checked={reducedMotion}
              onChange={(next) => {
                setReducedMotion(next);
                localStorage.setItem("cg_cbt_reduced_motion", String(next));
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
