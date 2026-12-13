// src/app/components/jamb/JambExam.tsx
// Active JAMB CBT Exam Engine adopting MySchool ergonomics into Campus Guide #2F4EA2 styling

import { useEffect, useState, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { supabase } from "../../lib/supabaseClient";
import { fetchUserAccess, isCbtAccessExpired } from "../../lib/userAccess";
import {
  JambActiveExam,
  JambQuestion,
  generateJambMockExam,
  recordQuestionMastery,
} from "../../lib/jambGenerator";
import { PiCalculatorBold, PiBookmarkSimpleBold } from "react-icons/pi";
import { Calculator } from "../Calculator";
import { HtmlContent } from "../ui/HtmlContent";
import { RollingTimer } from "./RollingTimer";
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

const CALCULATION_SUBJECTS = ["mathematics", "physics", "chemistry"];

export function JambExam() {
  const { profile, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!user?.id) return;
    fetchUserAccess(user.id)
      .then((acc) => {
        const activeJamb = Boolean(acc.jamb_access && !isCbtAccessExpired(acc.jamb_expires_at ?? null));
        if (!activeJamb) {
          navigate("/jamb", { replace: true });
        }
      })
      .catch(() => {
        navigate("/jamb", { replace: true });
      });
  }, [user?.id, navigate]);

  // Load exam passed from Lobby/Home or generate default from student's signup course
  const course = profile?.course || "Medicine & Surgery";
  const [exam, setExam] = useState<JambActiveExam>(() => {
    if (location.state && location.state.exam) {
      try {
        sessionStorage.setItem("cg_active_exam", JSON.stringify(location.state.exam));
      } catch {}
      return location.state.exam as JambActiveExam;
    }
    try {
      const saved = sessionStorage.getItem("cg_active_exam");
      if (saved) return JSON.parse(saved) as JambActiveExam;
    } catch {}
    return generateJambMockExam(course);
  });

  const totalDurationSeconds = useMemo(
    () => exam.config.durationMinutes * 60,
    [exam.config.durationMinutes]
  );

  const [timeLeft, setTimeLeft] = useState(totalDurationSeconds);
  const [currentGlobalIndex, setCurrentGlobalIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<string[]>(() =>
    new Array(exam.questions.length).fill("")
  );
  const [flaggedQuestions, setFlaggedQuestions] = useState<boolean[]>(() =>
    new Array(exam.questions.length).fill(false)
  );

  // Per-subject elapsed time tracking
  const [subjectSecondsSpent, setSubjectSecondsSpent] = useState<Record<string, number>>(() =>
    Object.fromEntries(exam.config.subjects.map((s) => [s.slug, 0]))
  );

  const [activeSubjectSlug, setActiveSubjectSlug] = useState<string>(
    exam.config.subjects[0]?.slug || "english"
  );
  const [showCalculator, setShowCalculator] = useState(false);
  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);

  const handleSubmitReport = async () => {
    const trimmed = reportReason.trim();
    if (!trimmed || !currentQuestion || isSubmittingReport) return;
    setIsSubmittingReport(true);
    try {
      if (supabase) {
        const { error } = await supabase.from("jamb_question_reports").insert({
          user_id: user?.id || null,
          user_email: user?.email || null,
          question_id: currentQuestion.id,
          subject_slug: currentQuestion.subjectSlug || activeSubjectSlug,
          subject_name: currentQuestion.subject || activeSubjectMeta?.name || null,
          year: currentQuestion.year || null,
          question_text: currentQuestion.question?.slice(0, 1500) || null,
          reason: trimmed.slice(0, 1000),
          status: "pending",
        });
        if (error) throw error;
      }
      setShowReportDialog(false);
      setReportReason("");
      setReportFeedback("Question report submitted. Thank you!");
      setTimeout(() => setReportFeedback(null), 3500);
    } catch {
      setReportFeedback("Could not submit report right now. Please try again.");
      setTimeout(() => setReportFeedback(null), 3500);
    } finally {
      setIsSubmittingReport(false);
    }
  };

  // Master countdown timer + per-subject time accumulator
  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });

      setSubjectSecondsSpent((prev) => ({
        ...prev,
        [activeSubjectSlug]: (prev[activeSubjectSlug] || 0) + 1,
      }));
    }, 1000);

    return () => clearInterval(interval);
  }, [activeSubjectSlug]);

  // Keyboard shortcuts: A-D to answer; Arrow keys or N/P to navigate (respects PC setting)
  useEffect(() => {
    const shortcutsEnabled = localStorage.getItem("cg_cbt_keyboard_shortcuts") !== "false";
    if (!shortcutsEnabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (showCalculator || showConfirmSubmit || showReportDialog) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const key = e.key.toUpperCase();
      if (["A", "B", "C", "D"].includes(key)) {
        e.preventDefault();
        handleOptionSelect(key);
      } else if (e.key === "ArrowRight" || key === "N") {
        e.preventDefault();
        handleNextQuestion();
      } else if (e.key === "ArrowLeft" || key === "P") {
        e.preventDefault();
        handlePrevQuestion();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const currentQuestion: JambQuestion | undefined = exam.questions[currentGlobalIndex];

  const activeSubjectMeta = useMemo(() => {
    return exam.config.subjects.find((s) => s.slug === activeSubjectSlug) || exam.config.subjects[0];
  }, [exam.config.subjects, activeSubjectSlug]);

  const activeSubjectOffset = useMemo(() => {
    return exam.subjectOffsets[activeSubjectSlug] || { start: 0, end: 0, count: 0 };
  }, [exam.subjectOffsets, activeSubjectSlug]);

  const handleSelectSubject = (slug: string) => {
    setActiveSubjectSlug(slug);
    const offset = exam.subjectOffsets[slug];
    if (offset) {
      setCurrentGlobalIndex(offset.start);
    }
  };

  useEffect(() => {
    for (const [slug, offset] of Object.entries(exam.subjectOffsets)) {
      if (currentGlobalIndex >= offset.start && currentGlobalIndex <= offset.end) {
        if (activeSubjectSlug !== slug) {
          setActiveSubjectSlug(slug);
        }
        break;
      }
    }
  }, [currentGlobalIndex, exam.subjectOffsets, activeSubjectSlug]);

  const handleOptionSelect = (optionKey: string) => {
    const next = [...selectedAnswers];
    next[currentGlobalIndex] = optionKey;
    setSelectedAnswers(next);

    if (localStorage.getItem("cg_cbt_auto_advance") === "true" && currentGlobalIndex < exam.questions.length - 1) {
      setTimeout(() => {
        setCurrentGlobalIndex((prev) => Math.min(exam.questions.length - 1, prev + 1));
      }, 220);
    }
  };

  const toggleFlagCurrent = () => {
    const next = [...flaggedQuestions];
    next[currentGlobalIndex] = !next[currentGlobalIndex];
    setFlaggedQuestions(next);
  };

  const handleNextQuestion = () => {
    if (currentGlobalIndex < exam.questions.length - 1) {
      setCurrentGlobalIndex((prev) => prev + 1);
    }
  };

  const handlePrevQuestion = () => {
    if (currentGlobalIndex > 0) {
      setCurrentGlobalIndex((prev) => prev - 1);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Dynamic timer color transitions
  const timerRatio = timeLeft / totalDurationSeconds;
  const timerColorClass = useMemo(() => {
    if (timerRatio > 0.5) return "text-emerald-600";
    if (timerRatio > 0.2) return "text-amber-500";
    return "text-red-600 animate-pulse";
  }, [timerRatio]);

  const formatTimer = (totalSeconds: number) => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const subjectAttemptCount = useMemo(() => {
    const { start, end } = activeSubjectOffset;
    let attempted = 0;
    for (let i = start; i <= end; i++) {
      if (selectedAnswers[i]) attempted++;
    }
    return attempted;
  }, [activeSubjectOffset, selectedAnswers]);

  const totalAttempted = useMemo(() => {
    return selectedAnswers.filter((a) => a !== "").length;
  }, [selectedAnswers]);

  const isCalculationSubject = CALCULATION_SUBJECTS.includes(activeSubjectSlug);

  const handleSubmitExam = async () => {
    const timeSpentSeconds = totalDurationSeconds - timeLeft;

    const subjectResults = exam.config.subjects.map((sub) => {
      const offset = exam.subjectOffsets[sub.slug];
      let correct = 0;
      for (let i = offset.start; i <= offset.end; i++) {
        if (selectedAnswers[i] === exam.questions[i].correctAnswer) {
          correct++;
        }
      }
      const score = Math.round((correct / offset.count) * 100);
      return {
        slug: sub.slug,
        name: sub.name,
        correct,
        total: offset.count,
        score,
        timeSpentSeconds: subjectSecondsSpent[sub.slug] || 0,
      };
    });

    const totalScore = Math.round(
      subjectResults.reduce((acc, curr) => acc + curr.score, 0)
    );
    const maxScore = Math.max(100, subjectResults.length * 100);
    const totalCorrect = subjectResults.reduce((acc, curr) => acc + curr.correct, 0);
    const totalQ = Math.max(1, exam.questions.length);
    const accuracy = Math.round((totalCorrect / totalQ) * 100);

    const examType: "mock" | "custom" | "year" | "text" = exam.config.isOfficialMock
      ? "mock"
      : exam.id.startsWith("jamb-year-")
      ? "year"
      : exam.id.startsWith("jamb-novel-")
      ? "text"
      : "custom";

    const submissionPayload = {
      examId: exam.id,
      course: exam.course,
      examType,
      isOfficialMock: exam.config.isOfficialMock,
      totalScore400: totalScore,
      maxScore,
      timeSpentSeconds,
      subjectResults,
      questions: exam.questions,
      selectedAnswers,
      flaggedQuestions,
    };

    recordQuestionMastery(exam.questions, selectedAnswers);

    try {
      localStorage.setItem("jamb_last_review", JSON.stringify(submissionPayload));
      const rawHistory = localStorage.getItem("cg_jamb_local_history");
      const prevHistory = rawHistory ? JSON.parse(rawHistory) : [];
      const newEntry = {
        id: exam.id,
        faculty_course: exam.course,
        exam_type: examType,
        is_official_mock: exam.config.isOfficialMock,
        total_score: totalScore,
        max_score: maxScore,
        accuracy,
        time_spent_seconds: timeSpentSeconds,
        subject_scores: Object.fromEntries(subjectResults.map((s) => [s.slug, s.score])),
        created_at: new Date().toISOString(),
      };
      const updatedHistory = [newEntry, ...(Array.isArray(prevHistory) ? prevHistory : [])].slice(0, 30);
      localStorage.setItem("cg_jamb_local_history", JSON.stringify(updatedHistory));
    } catch {}

    navigate("/jamb/results", { state: submissionPayload });
  };

  const textSizePref =
    typeof window !== "undefined" ? localStorage.getItem("cg_cbt_text_size") || "standard" : "standard";
  const highContrastPref =
    typeof window !== "undefined" && localStorage.getItem("cg_cbt_high_contrast") === "true";
  const reducedMotionPref =
    typeof window !== "undefined" && localStorage.getItem("cg_cbt_reduced_motion") === "true";

  const stemSizeClass =
    textSizePref === "xlarge"
      ? "text-xl sm:text-2xl"
      : textSizePref === "large"
      ? "text-lg sm:text-xl"
      : "text-base sm:text-lg";
  const bodySizeClass =
    textSizePref === "xlarge"
      ? "text-base sm:text-lg"
      : textSizePref === "large"
      ? "text-sm sm:text-base"
      : "text-xs sm:text-sm";

  if (!currentQuestion) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] p-6">
        <div className="max-w-5xl mx-auto space-y-6 animate-pulse">
          <div className="h-14 rounded-xl bg-gray-200/80 w-full" />
          <div className="bg-white rounded-2xl border border-gray-200 p-8 space-y-5">
            <div className="h-5 bg-gray-200 rounded w-1/4" />
            <div className="h-6 bg-gray-200 rounded w-5/6" />
            <div className="h-6 bg-gray-200 rounded w-3/4" />
            <div className="space-y-3 pt-4">
              <div className="h-12 bg-gray-100 rounded-xl w-full" />
              <div className="h-12 bg-gray-100 rounded-xl w-full" />
              <div className="h-12 bg-gray-100 rounded-xl w-full" />
              <div className="h-12 bg-gray-100 rounded-xl w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const questionNumberInSubject = currentGlobalIndex - activeSubjectOffset.start + 1;

  return (
    <div
      className={`min-h-screen bg-[#F7F8FA] text-black font-sans pb-16 select-none ${
        highContrastPref ? "contrast-125" : ""
      } ${reducedMotionPref ? "[&_*]:transition-none [&_*]:animate-none" : ""}`}
    >
      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#BFC3C6] px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Left: Single Subject Title (1-subject drill) OR Subject Switcher Tabs (multi-subject exam) - never duplicate */}
          <div>
            {exam.config.subjects.length <= 1 ? (
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827]">
                {activeSubjectMeta.name}
              </h1>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
                {exam.config.subjects.map((sub) => {
                  const isActive = sub.slug === activeSubjectSlug;
                  return (
                    <button
                      key={sub.slug}
                      type="button"
                      onClick={() => handleSelectSubject(sub.slug)}
                      className={`min-h-[44px] px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                        isActive
                          ? "bg-[#2F4EA2] text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      {sub.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Timer & Utilities (Only relevant calculation subjects show calculator) */}
          <div className="flex items-center justify-between md:justify-end gap-3 sm:gap-4 shrink-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Calculator trigger: Strictly enabled only for Mathematics, Physics, Chemistry */}
              {isCalculationSubject && (
                <button
                  type="button"
                  onClick={() => setShowCalculator((prev) => !prev)}
                  title="Open Calculator"
                  aria-label="Open Calculator"
                  className="min-h-[44px] min-w-[44px] rounded-lg border border-[#BFC3C6] bg-white text-gray-700 hover:bg-gray-50 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <PiCalculatorBold className="w-5 h-5 text-gray-700" />
                </button>
              )}

              <button
                type="button"
                onClick={toggleFlagCurrent}
                title={flaggedQuestions[currentGlobalIndex] ? "Unflag Question" : "Flag Question"}
                aria-label="Flag Question"
                className={`min-h-[44px] min-w-[44px] rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                  flaggedQuestions[currentGlobalIndex]
                    ? "border-amber-500 bg-amber-50 text-amber-600 font-bold"
                    : "border-[#BFC3C6] bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                <PiBookmarkSimpleBold className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                title="Toggle Fullscreen"
                aria-label="Toggle Fullscreen"
                className="min-h-[44px] min-w-[44px] rounded-lg border border-[#BFC3C6] bg-white text-gray-700 hover:bg-gray-50 flex items-center justify-center transition-colors cursor-pointer hidden sm:flex"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                </svg>
              </button>
            </div>

            {/* Timer with live color transition and rolling digits (respects Hide Timer & Reduced Motion) */}
            {localStorage.getItem("cg_cbt_hide_timer") !== "true" && (
              <div className="text-right">
                <RollingTimer
                  formattedTime={formatTimer(timeLeft)}
                  reducedMotion={reducedMotionPref}
                  className={`text-xl sm:text-2xl font-bold tracking-tight ${timerColorClass}`}
                />
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Examination Canvas */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6">

        <div className="grid gap-6 lg:grid-cols-[1.9fr_1fr] items-start">
          {/* Left Column: Directive, Question Stem, Diagram & Options */}
          <div className="bg-white rounded-xl border border-[#BFC3C6] p-5 sm:p-7">
            {/* Clean Reading Passage Context if present */}
            {currentQuestion.hasPassage && currentQuestion.section && (
              <div className={`mb-5 p-4 rounded-lg bg-gray-50 border border-gray-200 ${bodySizeClass} leading-relaxed text-gray-800`}>
                <HtmlContent content={currentQuestion.section} as="div" className="max-w-none" />
              </div>
            )}

            {/* Directive instruction (never duplicate when a passage is shown) */}
            {currentQuestion.directive && !currentQuestion.hasPassage && (
              <div className={`${bodySizeClass} font-semibold text-[#2F4EA2] mb-3`}>
                <HtmlContent content={currentQuestion.directive} />
              </div>
            )}

            {/* Question Stem with native HTML / Subscript parsing */}
            <div className="flex items-start gap-3.5 sm:gap-4 mb-6">
              <span className="min-w-[36px] h-9 rounded-full bg-[#2F4EA2] text-white font-bold text-sm flex items-center justify-center shrink-0">
                {questionNumberInSubject}
              </span>
              <div className="flex-1">
                <HtmlContent
                  content={currentQuestion.question}
                  as="h2"
                  className={`${stemSizeClass} font-medium text-black leading-relaxed`}
                />

                {/* Authentic Diagram */}
                {currentQuestion.imageUrl && (
                  <div className="mt-4 p-3 rounded-lg border border-gray-200 bg-white flex justify-center">
                    <img
                      src={currentQuestion.imageUrl}
                      alt={`Question diagram ${questionNumberInSubject}`}
                      className="max-h-64 max-w-full object-contain rounded"
                      loading="eager"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Options List with Subscript/Italics parsing */}
            <div className="space-y-3">
              {(["A", "B", "C", "D"] as const).map((key) => {
                const optionText = currentQuestion.options[key];
                if (!optionText) return null;
                const isSelected = selectedAnswers[currentGlobalIndex] === key;

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleOptionSelect(key)}
                    className={`w-full min-h-[48px] rounded-xl border-2 px-4 sm:px-5 py-3 text-left transition-all ${bodySizeClass} flex items-start gap-3.5 cursor-pointer active:scale-[0.99] ${
                      isSelected
                        ? "bg-[#2F4EA2] text-white border-[#2F4EA2]"
                        : "bg-white text-black border-[#BFC3C6] hover:border-gray-400 hover:bg-gray-50/50"
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 text-xs font-bold ${
                        isSelected
                          ? "border-white bg-white text-[#2F4EA2]"
                          : "border-gray-400 bg-transparent text-gray-700"
                      }`}
                    >
                      {key}
                    </span>
                    <HtmlContent content={optionText} className="flex-1 pt-0.5 leading-normal" />
                  </button>
                );
              })}
            </div>

            {/* Bottom Nav: Report & Previous/Next */}
            <div className="mt-8 pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowReportDialog(true)}
                className="text-xs sm:text-sm text-gray-500 hover:text-red-600 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <svg className="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                Report Question
              </button>

              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={handlePrevQuestion}
                  disabled={currentGlobalIndex === 0}
                  className="min-h-[44px] px-4 sm:px-6 py-2 rounded-lg border-2 border-[#2F4EA2] text-[#2F4EA2] hover:bg-blue-50/40 text-xs sm:text-sm font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Previous
                </button>

                {currentGlobalIndex < exam.questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="min-h-[44px] px-5 sm:px-7 py-2 rounded-lg bg-[#2F4EA2] text-white hover:bg-blue-800 text-xs sm:text-sm font-semibold transition-all cursor-pointer"
                  >
                    Next
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          {/* Right Column: Question Navigator */}
          <div className="bg-white rounded-xl border border-[#BFC3C6] p-4 sm:p-5 lg:sticky lg:top-24">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-sm font-bold text-gray-900">
                Question Navigator
              </h3>
              <span className="text-xs text-gray-500 tabular-nums">
                {subjectAttemptCount} of {activeSubjectOffset.count} Attempted
              </span>
            </div>

            {/* Tiles for Active Subject */}
            <div className="mt-4 flex flex-wrap justify-center gap-2 max-h-[360px] overflow-y-auto p-1">
              {Array.from({ length: activeSubjectOffset.count }).map((_, index) => {
                const globalIndex = activeSubjectOffset.start + index;
                const isAnswered = selectedAnswers[globalIndex] !== "";
                const isCurrent = currentGlobalIndex === globalIndex;
                const isFlagged = flaggedQuestions[globalIndex];

                return (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setCurrentGlobalIndex(globalIndex)}
                    className={`min-h-[44px] min-w-[44px] h-11 w-11 rounded-xl text-sm font-bold transition-all relative flex items-center justify-center tabular-nums cursor-pointer ${
                      isAnswered
                        ? "bg-[#2F4EA2] text-white border border-[#2F4EA2]"
                        : isCurrent
                        ? "bg-[#BFC3C6] text-black border border-gray-400"
                        : "bg-white text-black border border-[#BFC3C6] hover:border-gray-400"
                    }`}
                  >
                    {index + 1}
                    {isFlagged && (
                      <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-400 ring-1 ring-white" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Exactly One Single Submit Test Button */}
            <div className="mt-5">
              <button
                type="button"
                onClick={() => setShowConfirmSubmit(true)}
                className="w-full min-h-[44px] rounded-lg bg-[#ce0404] hover:bg-red-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Submit Test
              </button>
            </div>
          </div>
        </div>

        {exam.id.startsWith("jamb-novel-wounds-to-wings") && (
          <p className="mt-4 text-center text-xs font-medium text-gray-500">
            Practice questions crafted by the Campus Guide team from Wounds to Wings, not official JAMB past questions.
          </p>
        )}
      </main>

      {/* Calculator Modal */}
      {showCalculator && isCalculationSubject && (
        <Calculator onClose={() => setShowCalculator(false)} />
      )}

      {/* Submit Confirmation Dialog */}
      <AlertDialog open={showConfirmSubmit} onOpenChange={setShowConfirmSubmit}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit Test</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to submit? You have answered {totalAttempted} out of {exam.questions.length} questions.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSubmitExam}
              className="bg-[#ce0404] hover:bg-red-700 text-white cursor-pointer"
            >
              Submit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Report Feedback Toast */}
      {reportFeedback && (
        <div className="fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-lg bg-[#111827] text-white text-xs font-semibold">
          {reportFeedback}
        </div>
      )}

      {/* Report Question Dialog */}
      <AlertDialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Report Question #{questionNumberInSubject}</AlertDialogTitle>
            <AlertDialogDescription>
              Found a typographical error, wrong key, or formatting glitch in this question? Let us know:
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-2">
            <textarea
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Describe the issue..."
              className="w-full h-24 p-2.5 text-xs sm:text-sm border border-[#BFC3C6] rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#2F4EA2]/50 focus:border-[#2F4EA2]"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => setReportReason("")}
              disabled={isSubmittingReport}
              className="cursor-pointer"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void handleSubmitReport();
              }}
              disabled={!reportReason.trim() || isSubmittingReport}
              className="bg-[#2F4EA2] hover:bg-blue-800 disabled:opacity-50 text-white cursor-pointer"
            >
              {isSubmittingReport ? "Submitting..." : "Submit Report"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
