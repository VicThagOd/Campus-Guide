// src/app/components/jamb/JambLobby.tsx
// Unified JAMB CBT Hub: Onboarding, Subject Selection, Lobby, Analytics, AI Tutor, and Profile

import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { supabase } from "../../../lib/supabase";
import { whatsappLink, whatsappMessages } from "../../../lib/whatsapp";
import { PiWhatsappLogoBold } from "react-icons/pi";
import {
  getFacultySubjectCombination,
  generateJambMockExam,
  generateJambMockExamAsync,
  generateCustomDrillAsync,
  generateYearExamAsync,
  generateNovelDrillAsync,
  getAvailableYears,
  SUBJECT_DISPLAY_NAMES,
  AVAILABLE_SUBJECT_SLUGS,
} from "../../lib/jambGenerator";
import { getJambDailyLeaderboard, JambLeaderboardEntry } from "../../lib/jambService";
import { fetchUserAccess, isCbtAccessExpired } from "../../lib/userAccess";
import { getFirstName } from "../../../lib/userDisplay";
import { CourseAvatar } from "./CourseAvatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { JambSubjectIcon } from "./JambSubjectIcons";
import { JambBottomNav, JambTab } from "./JambBottomNav";
import { JambSubjectSelector } from "./JambSubjectSelector";
import { JambAnalyticsView } from "./JambAnalyticsView";
import { JambAiTeacherView } from "./JambAiTeacherView";
import { JambProfileView } from "./JambProfileView";
import { JambDesktopHeader } from "./JambDesktopHeader";
import { JambPrescribedTexts } from "./JambPrescribedTexts";
import { BackButton } from "../BackButton";

type ViewMode = "subjects" | "lobby" | "analytics" | "teacher" | "profile" | "texts";

export function JambLobby() {
  const { profile, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const incomingReviewQ = (location.state as any)?.openTammyWithQuestion || null;
  const [tammyFocusTopic, setTammyFocusTopic] = useState<{ subject: string; topic: string } | null>(null);

  const [selectedCourse, setSelectedCourse] = useState<string>(() => {
    const stored = localStorage.getItem("cg_jamb_course") || "";
    if (stored && !/post\s*utme\s*candidate/i.test(stored)) return stored;
    const profCourse = profile?.course || "";
    if (profCourse && !/post\s*utme\s*candidate/i.test(profCourse)) return profCourse;
    return "";
  });
  const course = selectedCourse || "Medicine & Surgery";
  const defaultSlugs = getFacultySubjectCombination(course);

  // Combination State
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("cg_jamb_combination");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return defaultSlugs;
  });

  const candidateName = getFirstName(profile, user?.email, "Candidate");
  const candidateInitials = candidateName
    .split(/\s+/)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const [hasChangedCombo, setHasChangedCombo] = useState<boolean>(() => {
    return localStorage.getItem("cg_jamb_combo_changed") === "true";
  });

  // Screen View State
  const [view, setView] = useState<ViewMode>(() => {
    if (incomingReviewQ) return "teacher";
    const onboarded = localStorage.getItem("cg_jamb_onboarded");
    const storedCourse = localStorage.getItem("cg_jamb_course");
    if (onboarded && storedCourse && !/post\s*utme\s*candidate/i.test(storedCourse)) return "lobby";
    return "subjects";
  });

  // Year Selection Practice State
  const [showYearModal, setShowYearModal] = useState(false);
  const [selectedYearSubject, setSelectedYearSubject] = useState<string>(selectedSubjects[0] || "english");
  const availableYears = getAvailableYears(selectedYearSubject);
  const [selectedYear, setSelectedYear] = useState<number>(availableYears[0] || 2024);
  const [yearQuestionCount, setYearQuestionCount] = useState<number>(
    (selectedSubjects[0] || "english") === "english" ? 60 : 40
  );
  const [yearDuration, setYearDuration] = useState<number>(45);

  // Custom Drill Modal State
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customSubjects, setCustomSubjects] = useState<string[]>(selectedSubjects);
  const [customQuestionsPerSubject, setCustomQuestionsPerSubject] = useState(20);
  const [customDuration, setCustomDuration] = useState(45);

  // Leaderboard State
  const [leaderboard, setLeaderboard] = useState<JambLeaderboardEntry[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(true);

  useEffect(() => {
    async function loadLeaderboard() {
      setLoadingLeaderboard(true);
      const data = await getJambDailyLeaderboard();
      setLeaderboard(data);
      setLoadingLeaderboard(false);
    }
    loadLeaderboard();
  }, []);

  useEffect(() => {
    const meta = user?.user_metadata;
    if (!meta) return;
    if (meta.jamb_combo_changed) {
      setHasChangedCombo(true);
      try {
        localStorage.setItem("cg_jamb_combo_changed", "true");
      } catch {}
    }
    if (meta.jamb_welcome_seen) {
      try {
        localStorage.setItem("cg_jamb_welcome_seen", "true");
      } catch {}
    }
    if (typeof meta.jamb_course === "string" && meta.jamb_course && !localStorage.getItem("cg_jamb_course")) {
      setSelectedCourse(meta.jamb_course);
      try {
        localStorage.setItem("cg_jamb_course", meta.jamb_course);
      } catch {}
    }
    if (Array.isArray(meta.jamb_subjects) && meta.jamb_subjects.length === 4 && !localStorage.getItem("cg_jamb_combination")) {
      setSelectedSubjects(meta.jamb_subjects);
      setCustomSubjects(meta.jamb_subjects);
      try {
        localStorage.setItem("cg_jamb_combination", JSON.stringify(meta.jamb_subjects));
        localStorage.setItem("cg_jamb_onboarded", "true");
        localStorage.setItem("cg_jamb_welcome_seen", "true");
      } catch {}
      setView((prev) => (prev === "subjects" ? "lobby" : prev));
    }
  }, [user]);

  const handleSaveCombination = (subjects: string[], chosenCourse?: string) => {
    const finalCourse = chosenCourse || course;
    const wasAlreadyOnboarded = localStorage.getItem("cg_jamb_onboarded") === "true";
    if (chosenCourse) {
      setSelectedCourse(chosenCourse);
      try {
        localStorage.setItem("cg_jamb_course", chosenCourse);
      } catch {}
    }
    setSelectedSubjects(subjects);
    setCustomSubjects(subjects);
    if (!subjects.includes(selectedYearSubject) && subjects.length > 0) {
      const nextSub = subjects[0];
      setSelectedYearSubject(nextSub);
      setYearQuestionCount(nextSub === "english" ? 60 : 40);
    }
    try {
      localStorage.setItem("cg_jamb_combination", JSON.stringify(subjects));
      localStorage.setItem("cg_jamb_onboarded", "true");
      localStorage.setItem("cg_jamb_welcome_seen", "true");
      if (wasAlreadyOnboarded) {
        localStorage.setItem("cg_jamb_combo_changed", "true");
        setHasChangedCombo(true);
      }
    } catch {}
    if (user) {
      supabase.auth
        .updateUser({
          data: {
            jamb_course: finalCourse,
            jamb_subjects: subjects,
            jamb_welcome_seen: true,
            ...(wasAlreadyOnboarded ? { jamb_combo_changed: true } : {}),
          },
        })
        .catch(() => {});
    }
    setView("lobby");
  };

  const [isLaunchingExam, setIsLaunchingExam] = useState(false);
  const [showFullMockWarning, setShowFullMockWarning] = useState(false);
  const [dontShowMockWarningAgain, setDontShowMockWarningAgain] = useState(false);
  const [hasJambAccess, setHasJambAccess] = useState(false);
  const [accessLoaded, setAccessLoaded] = useState(false);
  const [showPaywallModal, setShowPaywallModal] = useState(false);
  const [showTourModal, setShowTourModal] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  const TOUR_STEPS = [
    {
      title: "Full CBT Simulation",
      body: "Take timed 180-question UTME mocks across your 4 registered subjects with instant scoring and review.",
    },
    {
      title: "Custom Exam, Past Papers & Novels",
      body: "Drill specific topics, practice authentic past papers by year, or study prescribed UTME novels.",
    },
    {
      title: "Analytics & Tammy AI",
      body: "Track your syllabus accuracy radar in Analytics, and ask Tammy for step-by-step explanations or photo help.",
    },
    {
      title: "Profile, Subscription & Referrals",
      body: "Switch your subject combination once, unlock your plan or redeem a code, and refer 5 paying friends for a free month.",
    },
  ];

  useEffect(() => {
    if (view === "lobby" && localStorage.getItem("cg_jamb_tour_done") !== "true") {
      setTourStep(0);
      setShowTourModal(true);
    }
  }, [view]);

  const finishTour = () => {
    try {
      localStorage.setItem("cg_jamb_tour_done", "true");
    } catch {}
    setShowTourModal(false);
  };

  useEffect(() => {
    let active = true;
    if (!user?.id) {
      setHasJambAccess(false);
      setAccessLoaded(true);
      return;
    }
    fetchUserAccess(user.id)
      .then((acc) => {
        if (!active) return;
        const activeJamb = Boolean(acc.jamb_access && !isCbtAccessExpired(acc.jamb_expires_at ?? null));
        setHasJambAccess(activeJamb);
        setAccessLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setHasJambAccess(false);
        setAccessLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [user?.id, view]);

  const requireJambAccess = (): boolean => {
    if (!accessLoaded) return false;
    if (!hasJambAccess) {
      setShowPaywallModal(true);
      return false;
    }
    return true;
  };

  const handleTabChange = (tab: JambTab) => {
    if (tab === "teacher" && !requireJambAccess()) return;
    setView(tab);
  };

  const launchFullMockNow = async () => {
    if (isLaunchingExam || !requireJambAccess()) return;
    setIsLaunchingExam(true);
    try {
      const exam = await generateJambMockExamAsync(course, selectedSubjects);
      navigate("/jamb/exam", { state: { exam } });
    } finally {
      setIsLaunchingExam(false);
    }
  };

  const handleStartFullMock = () => {
    if (isLaunchingExam || !requireJambAccess()) return;
    const skipWarning = localStorage.getItem("cg_skip_jamb_mock_warning") === "true";
    if (skipWarning) {
      launchFullMockNow();
      return;
    }
    setDontShowMockWarningAgain(false);
    setShowFullMockWarning(true);
  };

  const handleConfirmFullMockWarning = () => {
    if (dontShowMockWarningAgain) {
      try {
        localStorage.setItem("cg_skip_jamb_mock_warning", "true");
      } catch {}
    }
    setShowFullMockWarning(false);
    launchFullMockNow();
  };

  const handleStartYearPractice = async () => {
    if (isLaunchingExam || !requireJambAccess()) return;
    setIsLaunchingExam(true);
    try {
      const exam = await generateYearExamAsync(
        selectedYearSubject,
        selectedYear,
        yearQuestionCount,
        yearDuration
      );
      setShowYearModal(false);
      navigate("/jamb/exam", { state: { exam } });
    } finally {
      setIsLaunchingExam(false);
    }
  };

  const handleStartCustomDrill = async () => {
    if (customSubjects.length === 0 || isLaunchingExam || !requireJambAccess()) return;
    setIsLaunchingExam(true);
    try {
      const exam = await generateCustomDrillAsync(
        course,
        customSubjects,
        customQuestionsPerSubject,
        customDuration
      );
      setShowCustomModal(false);
      navigate("/jamb/exam", { state: { exam } });
    } finally {
      setIsLaunchingExam(false);
    }
  };

  const toggleCustomSubject = (slug: string) => {
    if (customSubjects.includes(slug)) {
      if (customSubjects.length > 1) {
        setCustomSubjects(customSubjects.filter((s) => s !== slug));
      }
    } else {
      setCustomSubjects([...customSubjects, slug]);
    }
  };

  // View: Subject Combination Selection
  if (view === "subjects") {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center py-6 px-4">
        <JambSubjectSelector
          selectedSubjects={selectedSubjects}
          onChangeSubjects={setSelectedSubjects}
          initialCourse={selectedCourse}
          onBack={() => {
            if (localStorage.getItem("cg_jamb_onboarded") && selectedCourse) {
              setView("lobby");
            } else {
              navigate("/dashboard");
            }
          }}
          onContinue={(chosenCourse) => handleSaveCombination(selectedSubjects, chosenCourse)}
        />
      </div>
    );
  }

  // View: Analytics
  if (view === "analytics") {
    return (
      <div className="min-h-screen bg-[#F7F8FA]">
        <JambDesktopHeader
          activeTab="analytics"
          onChangeTab={handleTabChange}
          candidateName={candidateName}
          candidateCourse={course}
        />
        <JambAnalyticsView
          onBackToLobby={() => setView("lobby")}
          selectedSubjects={selectedSubjects}
          onFocusTammyTopic={(subject, topic) => {
            setTammyFocusTopic({ subject, topic });
            setView("teacher");
          }}
        />
        <JambBottomNav activeTab="analytics" onChangeTab={handleTabChange} />
      </div>
    );
  }

  // View: Prescribed Texts Reader & Novel Drills
  if (view === "texts") {
    return (
      <div className="min-h-screen bg-[#F7F8FA]">
        <JambDesktopHeader
          activeTab="lobby"
          onChangeTab={handleTabChange}
          candidateName={candidateName}
          candidateCourse={course}
        />
        <JambPrescribedTexts
          onBack={() => setView("lobby")}
          isLaunching={isLaunchingExam}
          onStartDrill={async (novelKey) => {
            if (isLaunchingExam) return;
            setIsLaunchingExam(true);
            try {
              const exam = await generateNovelDrillAsync(novelKey, 25, 30);
              navigate("/jamb/exam", { state: { exam } });
            } finally {
              setIsLaunchingExam(false);
            }
          }}
        />
        <JambBottomNav activeTab="lobby" onChangeTab={handleTabChange} />
      </div>
    );
  }

  // View: AI Tutor
  if (view === "teacher") {
    return (
      <div className="min-h-screen bg-[#F7F8FA]">
        <JambDesktopHeader
          activeTab="teacher"
          onChangeTab={handleTabChange}
          candidateName={candidateName}
          candidateCourse={course}
        />
        <JambAiTeacherView
          onBackToLobby={() => setView("lobby")}
          selectedSubjects={selectedSubjects}
          initialFocusTopic={tammyFocusTopic}
          initialReviewQuestion={incomingReviewQ}
          onReturnToReview={incomingReviewQ ? () => navigate(-1) : undefined}
        />
        <JambBottomNav activeTab="teacher" onChangeTab={handleTabChange} />
      </div>
    );
  }

  // View: Profile
  if (view === "profile") {
    return (
      <div className="min-h-screen bg-[#F7F8FA]">
        <JambDesktopHeader
          activeTab="profile"
          onChangeTab={handleTabChange}
          candidateName={candidateName}
          candidateCourse={course}
        />
        <JambProfileView
          selectedSubjects={selectedSubjects}
          selectedCourse={selectedCourse}
          canChangeCombination={!hasChangedCombo}
          onChangeCombination={() => {
            if (!hasChangedCombo) setView("subjects");
          }}
        />
        <JambBottomNav activeTab="profile" onChangeTab={handleTabChange} />
      </div>
    );
  }

  // Dynamic 3D kit image based on combination / course
  const getCombinationHeroKit = () => {
    const subjects = selectedSubjects.map((s) => s.toLowerCase());
    const isArts =
      subjects.includes("literature") ||
      subjects.includes("government") ||
      subjects.includes("crk") ||
      course.toLowerCase().includes("law") ||
      course.toLowerCase().includes("arts");
    const isCommercial =
      subjects.includes("commerce") ||
      subjects.includes("accounting") ||
      course.toLowerCase().includes("accounting") ||
      course.toLowerCase().includes("finance") ||
      course.toLowerCase().includes("commercial");
    if (isArts) return "/cbt_hero_kit_arts.png";
    if (isCommercial) return "/cbt_hero_kit_commercial.png";
    return "/cbt_hero_kit_science.png";
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-black font-sans pb-28 md:pb-12">
      {/* Desktop Header for PC viewports */}
      <JambDesktopHeader
        activeTab="lobby"
        onChangeTab={handleTabChange}
        candidateName={candidateName}
        candidateCourse={course}
      />

      <main className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Mobile Top App Bar (hidden on desktop) */}
        <div className="md:hidden flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img
              src="/logo.png"
              alt="Campus Guide"
              width={32}
              height={32}
              className="w-8 h-8 rounded-lg object-contain shrink-0"
            />
          </div>

          {/* Exam Countdown Pill Badge */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF2FC] border border-[#2F4EA2]/20">
            <svg className="w-3.5 h-3.5 text-[#2F4EA2]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <circle cx="12" cy="12" r="9" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 3" />
            </svg>
            <span className="text-[11px] font-bold text-[#2F4EA2] tabular-nums">
              {(() => {
                const days = Math.max(0, Math.ceil((Date.UTC(2027, 2, 14, 23, 0, 0) - Date.now()) / 86400000));
                return days === 0 ? "UTME Underway" : `${days} Days to UTME`;
              })()}
            </span>
          </div>

          {/* Candidate Avatar Button */}
          <button
            type="button"
            onClick={() => setView("profile")}
            className="w-10 h-10 rounded-full border-2 border-[#2F4EA2] p-0.5 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <div className="w-full h-full rounded-full bg-[#EEF2FC] flex items-center justify-center text-[#2F4EA2] text-xs font-bold">
              {candidateInitials}
            </div>
          </button>
        </div>

        {/* Clean Title + Tour + Back to Dashboard */}
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-2xl lg:text-3xl font-extrabold text-[#111827] tracking-tight">Lobby</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTourStep(0);
                setShowTourModal(true);
              }}
              className="rounded-lg border border-[#BFC3C6] bg-white px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#111827] hover:border-[#2F4EA2] transition-colors cursor-pointer"
            >
              App Tour
            </button>
            <BackButton to="/dashboard" label="Back to Dashboard" />
          </div>
        </div>

        {/* Desktop Responsive Grid: 8 Columns Left, 4 Columns Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Left Section (Col 8) */}
          <div className="lg:col-span-8 space-y-6">
            {/* Hero Card: Full CBT Simulation */}
            <div className="rounded-3xl bg-white border border-[#BFC3C6] p-6 lg:p-7 relative overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="space-y-3 max-w-xl">
                  <h3 className="text-lg lg:text-2xl font-bold text-[#111827] leading-snug">
                    Full CBT Simulation
                  </h3>

                  {/* 4 Registered Subjects: Icon-only on mobile, full pills on sm+ */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {selectedSubjects.map((slug) => (
                      <span
                        key={slug}
                        title={SUBJECT_DISPLAY_NAMES[slug] || slug}
                        className="w-10 h-10 sm:w-auto sm:h-auto sm:px-2.5 sm:py-1.5 rounded-xl bg-[#EEF2FC] text-[#2F4EA2] text-xs font-bold flex items-center justify-center sm:justify-start gap-1.5 border border-[#2F4EA2]/15"
                      >
                        <JambSubjectIcon slug={slug} className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#2F4EA2]" />
                        <span className="hidden sm:inline">{SUBJECT_DISPLAY_NAMES[slug] || slug}</span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex sm:flex-col items-center justify-between sm:justify-center gap-4 shrink-0">
                  <div className="w-28 h-28 lg:w-36 lg:h-36 shrink-0 overflow-hidden flex items-center justify-center">
                    <img src={getCombinationHeroKit()} alt="CBT Study Kit" className="w-full h-full object-contain drop-" />
                  </div>

                  <button
                    type="button"
                    onClick={handleStartFullMock}
                    className="h-12 px-6 rounded-full bg-[#2F4EA2] hover:bg-blue-800 text-white font-bold text-xs flex items-center gap-2 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>Start Full Mock</span>
                    <svg className="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {/* Asymmetric Practice Modes */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Custom Exam (Col 7) */}
                <div
                  onClick={() => { if (requireJambAccess()) setShowCustomModal(true); }}
                  className="md:col-span-7 p-5 rounded-2xl bg-white border border-[#BFC3C6] flex flex-col justify-between hover:border-[#2F4EA2] transition-all cursor-pointer group"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-[#2F4EA2]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                      </svg>
                      <h5 className="text-sm font-bold text-[#111827]">Custom Exam</h5>
                    </div>
                    <p className="text-xs text-gray-500 font-medium">
                      Choose topics, question count, and timer from your 4 registered subjects.
                    </p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-gray-100 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (requireJambAccess()) setShowCustomModal(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#2F4EA2] text-white text-xs font-bold hover:bg-blue-800 transition-colors cursor-pointer"
                    >
                      Configure Exam
                    </button>
                  </div>
                </div>

                {/* Past Papers & Novel (Col 5) */}
                <div className="md:col-span-5 space-y-3 flex flex-col justify-between">
                  {/* Past Papers by Year */}
                  <div
                    onClick={() => { if (requireJambAccess()) setShowYearModal(true); }}
                    className="p-4 rounded-2xl bg-white border border-[#BFC3C6] flex items-center justify-between hover:border-[#2F4EA2] transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <svg className="w-5 h-5 text-[#D97706] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <div>
                        <h5 className="text-xs font-bold text-[#111827]">Past Papers by Year</h5>
                        <span className="text-[10px] text-gray-500 font-medium">Complete authentic past question archive</span>
                      </div>
                    </div>
                    <span className="text-gray-400 group-hover:translate-x-0.5 transition-transform text-xs">→</span>
                  </div>

                  {/* Prescribed Texts */}
                  <div
                    onClick={() => { if (requireJambAccess()) setView("texts"); }}
                    className="p-4 rounded-2xl bg-white border border-[#BFC3C6] flex items-center justify-between hover:border-[#2F4EA2] transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <svg className="w-5 h-5 text-[#DB2777] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      </svg>
                      <div>
                        <h5 className="text-xs font-bold text-[#111827]">Prescribed Texts</h5>
                        <span className="text-[10px] text-gray-500 font-medium">Read UTME novels & drill questions</span>
                      </div>
                    </div>
                    <span className="text-gray-400 group-hover:translate-x-0.5 transition-transform text-xs">→</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Sidebar Section (Col 4) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Daily Leaderboard Card */}
            <div className="bg-white rounded-3xl border border-[#BFC3C6] p-5">
              <div className="pb-3 border-b border-gray-100">
                <h4 className="text-xs font-bold text-[#111827]">Daily Leaderboard</h4>
              </div>

              {loadingLeaderboard ? (
                <div className="py-3 space-y-3 animate-pulse">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 flex-1">
                        <div className="w-5 h-5 rounded-full bg-gray-200 shrink-0" />
                        <div className="h-3 bg-gray-200 rounded w-28" />
                      </div>
                      <div className="h-3 bg-gray-200 rounded w-14" />
                    </div>
                  ))}
                </div>
              ) : leaderboard.length === 0 ? (
                <div className="py-8 text-center text-xs text-gray-500">No submissions yet today. Be the first!</div>
              ) : (
                <div className="divide-y divide-gray-100 mt-2">
                  {leaderboard.slice(0, 5).map((entry) => (
                    <div key={entry.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold tabular-nums shrink-0 ${
                          entry.rank === 1 ? "bg-amber-100 text-amber-800" : entry.rank === 2 ? "bg-gray-200 text-gray-800" : entry.rank === 3 ? "bg-amber-50 text-amber-700" : "bg-gray-100 text-gray-700"
                        }`}>
                          {entry.rank}
                        </span>
                        <CourseAvatar course={entry.faculty_course} className="w-6 h-6 rounded-md shrink-0" />
                        <span className="font-semibold text-gray-900 truncate">
                          {entry.user_name}
                        </span>
                      </div>
                      <span className="font-bold text-[#2F4EA2] tabular-nums shrink-0">{entry.total_score} / 400</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* JAMB Community WhatsApp Group */}
            <a
              href="https://chat.whatsapp.com/CWhOMZCwTzu2ruLhCI20tn"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-[#BFC3C6] hover:border-[#2F4EA2] transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <PiWhatsappLogoBold className="w-5 h-5 text-[#16A34A] shrink-0" />
                <div className="min-w-0">
                  <span className="block text-xs font-bold text-[#111827]">JAMB Community Group</span>
                  <span className="block text-[10px] text-gray-500 font-medium truncate">Join & share your scores</span>
                </div>
              </div>
              <span className="text-gray-400 group-hover:translate-x-0.5 transition-transform text-xs shrink-0">→</span>
            </a>

            {/* Contact Campus Guide */}
            <a
              href={whatsappLink(whatsappMessages.jambHelp())}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-[#BFC3C6] hover:border-[#2F4EA2] transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                  <PiWhatsappLogoBold className="w-5 h-5 text-[#16A34A]" />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs font-bold text-[#111827]">Contact Campus Guide</span>
                  <span className="block text-[10px] text-gray-500 font-medium truncate">WhatsApp support</span>
                </div>
              </div>
              <span className="text-gray-400 group-hover:translate-x-0.5 transition-transform text-xs shrink-0">→</span>
            </a>
          </div>
        </div>
      </main>

      {/* Floating Bottom Nav for mobile viewports */}
      <JambBottomNav activeTab="lobby" onChangeTab={handleTabChange} />

      {/* Past Papers by Year Modal (Zero Question Count Leaks) */}
      <AlertDialog open={showYearModal} onOpenChange={setShowYearModal}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Practice Past Questions by Year</AlertDialogTitle>
            <AlertDialogDescription>
              Select your preferred subject and exam year.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1.5">Subject</label>
              <select
                value={selectedSubjects.includes(selectedYearSubject) ? selectedYearSubject : selectedSubjects[0] || "english"}
                onChange={(e) => {
                  const slug = e.target.value;
                  setSelectedYearSubject(slug);
                  setYearQuestionCount(slug === "english" ? 60 : 40);
                  const years = getAvailableYears(slug);
                  if (years.length > 0 && !years.includes(selectedYear)) {
                    setSelectedYear(years[0]);
                  }
                }}
                className="w-full h-11 px-3 rounded-xl border border-gray-300 bg-white text-xs font-semibold text-gray-900 focus:outline-none focus:border-[#2F4EA2]"
              >
                {selectedSubjects.map((slug) => (
                  <option key={slug} value={slug}>
                    {SUBJECT_DISPLAY_NAMES[slug] || slug}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1.5">Exam Year</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="w-full h-11 px-3 rounded-xl border border-gray-300 bg-white text-xs font-semibold text-gray-900 focus:outline-none focus:border-[#2F4EA2]"
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1.5">Question Volume</label>
                <select
                  value={yearQuestionCount}
                  onChange={(e) => setYearQuestionCount(Number(e.target.value))}
                  className="w-full h-10 px-2.5 rounded-lg border border-gray-300 text-xs font-medium"
                >
                  <option value={20}>20 questions (Quick)</option>
                  <option value={40}>40 questions (Standard)</option>
                  {selectedYearSubject === "english" && (
                    <option value={60}>60 questions (Official)</option>
                  )}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1.5">Duration</label>
                <select
                  value={yearDuration}
                  onChange={(e) => setYearDuration(Number(e.target.value))}
                  className="w-full h-10 px-2.5 rounded-lg border border-gray-300 text-xs font-medium"
                >
                  <option value={25}>25 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleStartYearPractice}
              className="bg-[#2F4EA2] hover:bg-blue-800 text-white cursor-pointer"
            >
              Start {selectedYear} Practice
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Custom Practice Drill Modal */}
      <AlertDialog open={showCustomModal} onOpenChange={setShowCustomModal}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Configure Custom Practice Drill</AlertDialogTitle>
            <AlertDialogDescription>
              Select subjects and set your desired timer and question volume.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <label className="text-xs font-bold text-gray-700 block mb-2">Registered Subjects</label>
              <div className="grid grid-cols-2 gap-2 p-1">
                {selectedSubjects.map((slug) => {
                  const isChecked = customSubjects.includes(slug);
                  return (
                    <button
                      key={slug}
                      type="button"
                      onClick={() => toggleCustomSubject(slug)}
                      className={`p-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all text-left cursor-pointer ${
                        isChecked
                          ? "bg-[#2F4EA2] text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      <JambSubjectIcon
                        slug={slug}
                        className={`w-3.5 h-3.5 ${isChecked ? "text-blue-200" : "text-gray-500"}`}
                      />
                      <span className="truncate">{SUBJECT_DISPLAY_NAMES[slug] || slug}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1.5">Questions / Subject</label>
                <select
                  value={customQuestionsPerSubject}
                  onChange={(e) => setCustomQuestionsPerSubject(Number(e.target.value))}
                  className="w-full h-10 px-2.5 rounded-lg border border-gray-300 text-xs font-medium"
                >
                  <option value={10}>10 Questions</option>
                  <option value={15}>15 Questions</option>
                  <option value={20}>20 Questions</option>
                  <option value={40}>40 Questions</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-700 block mb-1.5">Duration</label>
                <select
                  value={customDuration}
                  onChange={(e) => setCustomDuration(Number(e.target.value))}
                  className="w-full h-10 px-2.5 rounded-lg border border-gray-300 text-xs font-medium"
                >
                  <option value={20}>20 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleStartCustomDrill}
              className="bg-[#2F4EA2] hover:bg-blue-800 text-white cursor-pointer"
            >
              Start Custom Drill
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Full Mock CBT Test Warning */}
      <AlertDialog open={showFullMockWarning} onOpenChange={setShowFullMockWarning}>
        <AlertDialogContent className="bg-white border border-gray-200 max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-[#111827]">
              Full JAMB CBT Mock Instructions
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2.5 text-xs text-gray-600 pt-1">
                <p>1. You have 120 minutes to complete 180 questions across your 4 subjects.</p>
                <p>2. The timer runs continuously and submits automatically when time expires.</p>
                <p>3. Do not refresh or close the browser tab during the exam.</p>
                <label className="flex items-center gap-2 pt-2 text-xs font-medium text-gray-800 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={dontShowMockWarningAgain}
                    onChange={(e) => setDontShowMockWarningAgain(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-[#2F4EA2] focus:ring-[#2F4EA2]"
                  />
                  <span>Don't show this again</span>
                </label>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmFullMockWarning}
              className="bg-[#2F4EA2] hover:bg-blue-800 text-white cursor-pointer"
            >
              Start Mock Exam
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* JAMB UTME Subscription Paywall */}
      <AlertDialog open={showPaywallModal} onOpenChange={setShowPaywallModal}>
        <AlertDialogContent className="bg-white border border-gray-200 max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-[#111827]">
              UTME Subscription Required
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-gray-600 pt-1">
              Subscribe for ₦1,000/month or redeem a JAMB access code in your Profile to unlock full mocks, past papers, prescribed texts, and Tammy AI.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowPaywallModal(false);
                setView("profile");
              }}
              className="bg-[#2F4EA2] hover:bg-blue-800 text-white cursor-pointer"
            >
              Unlock Access
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* JAMB App Onboarding Tutorial */}
      <AlertDialog open={showTourModal} onOpenChange={(open) => { if (!open) finishTour(); }}>
        <AlertDialogContent className="bg-white border border-gray-200 max-w-md">
          <AlertDialogHeader>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-[#2F4EA2] tabular-nums">
                Step {tourStep + 1} of {TOUR_STEPS.length}
              </span>
              <button
                type="button"
                onClick={finishTour}
                className="text-xs font-semibold text-gray-500 hover:text-gray-800 cursor-pointer"
              >
                Skip
              </button>
            </div>
            <AlertDialogTitle className="text-base font-bold text-[#111827]">
              {TOUR_STEPS[tourStep].title}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-gray-600 pt-1 leading-relaxed">
              {TOUR_STEPS[tourStep].body}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex items-center gap-1.5 py-1">
            {TOUR_STEPS.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  idx === tourStep ? "w-6 bg-[#2F4EA2]" : "w-1.5 bg-gray-200"
                }`}
              />
            ))}
          </div>
          <AlertDialogFooter className="flex-row justify-between sm:justify-between gap-2">
            <button
              type="button"
              disabled={tourStep === 0}
              onClick={() => setTourStep((s) => Math.max(0, s - 1))}
              className="px-3.5 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 disabled:opacity-40 cursor-pointer"
            >
              Back
            </button>
            {tourStep < TOUR_STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setTourStep((s) => Math.min(TOUR_STEPS.length - 1, s + 1))}
                className="px-4 py-2 rounded-lg bg-[#2F4EA2] hover:bg-blue-800 text-xs font-semibold text-white cursor-pointer"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={finishTour}
                className="px-4 py-2 rounded-lg bg-[#2F4EA2] hover:bg-blue-800 text-xs font-semibold text-white cursor-pointer"
              >
                Got it
              </button>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
