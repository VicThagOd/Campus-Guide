// src/app/components/jamb/JambResults.tsx
// JAMB Exam Results: Score Count-Up (/400), Subject Pace & Topic-Level Exam Analytics

import { useState, useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PiArrowLeftBold, PiCheckCircleBold, PiXCircleBold, PiMinusCircleBold, PiClockBold, PiTrophyBold, PiShareNetworkBold } from "react-icons/pi";
import { JambQuestion, SUBJECT_DISPLAY_NAMES } from "../../lib/jambGenerator";
import { saveJambResult } from "../../lib/jambService";
import { useAuth } from "../../../context/AuthContext";
import { BackButton } from "../BackButton";

interface SubjectResult {
  slug: string;
  name: string;
  correct: number;
  total: number;
  score: number;
  timeSpentSeconds?: number;
}

interface ResultsState {
  examId: string;
  course: string;
  examType?: "mock" | "custom" | "year" | "text";
  isOfficialMock: boolean;
  totalScore400: number;
  maxScore?: number;
  timeSpentSeconds: number;
  subjectResults: SubjectResult[];
  questions: JambQuestion[];
  selectedAnswers: string[];
  flaggedQuestions: boolean[];
}

interface TopicStat {
  topic: string;
  rawTopic: string;
  subject: string;
  subjectSlug: string;
  correct: number;
  total: number;
  accuracy: number;
}

function formatTopicLabel(raw: string): string {
  const cleaned = raw.replace(/[_-]+/g, " ").trim();
  if (!cleaned) return "General";
  const minor = new Set(["and", "or", "of", "the", "in", "on", "to", "for", "with", "a", "an"]);
  return cleaned
    .split(/\s+/)
    .map((word, idx) => {
      if (word === word.toUpperCase() && word.length > 1) return word;
      const lower = word.toLowerCase();
      if (idx > 0 && minor.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

export function JambResults() {
  const { user, profile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const state = useMemo<ResultsState | null>(() => {
    if (location.state) return location.state as ResultsState;
    try {
      const saved = localStorage.getItem("jamb_last_review");
      if (saved) return JSON.parse(saved) as ResultsState;
    } catch {}
    return null;
  }, [location.state]);

  if (!state) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-8 max-w-md w-full text-center space-y-4">
          <h1 className="text-lg font-bold text-[#111827]">No Exam Result Found</h1>
          <p className="text-xs text-gray-600">
            Complete a UTME mock or practice drill to view your score breakdown and topic mastery.
          </p>
          <button
            type="button"
            onClick={() => navigate("/jamb")}
            className="px-6 py-2.5 rounded-lg bg-[#2F4EA2] text-white text-xs font-bold hover:bg-blue-900 cursor-pointer"
          >
            Back to JAMB Lobby
          </button>
        </div>
      </div>
    );
  }

  const totalScore400 = state.totalScore400 ?? 0;
  const course = state.course ?? "UTME Practice";
  const subjectResults = state.subjectResults ?? [];
  const maxScore = state.maxScore ?? Math.max(100, subjectResults.length * 100);
  const canPublishLeaderboard = Boolean(state.isOfficialMock && subjectResults.length === 4);
  const questions = state.questions ?? [];
  const selectedAnswers = state.selectedAnswers ?? [];
  const timeSpentSeconds =
    state.timeSpentSeconds && state.timeSpentSeconds > 0
      ? state.timeSpentSeconds
      : subjectResults.reduce((sum, s) => sum + (s.timeSpentSeconds || 0), 0);

  // Animated ease-out score count-up
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    const duration = 900;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(easeOut * totalScore400));

      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };

    window.requestAnimationFrame(step);
  }, [totalScore400]);

  const analytics = useMemo(() => {
    let correctCount = 0;
    let incorrectCount = 0;
    let skippedCount = 0;

    const topicMap = new Map<string, { subject: string; correct: number; total: number }>();

    if (questions.length > 0) {
      questions.forEach((q, idx) => {
        const ans = selectedAnswers[idx] || "";
        const isCorrect = ans === q.correctAnswer;
        if (!ans) {
          skippedCount++;
        } else if (isCorrect) {
          correctCount++;
        } else {
          incorrectCount++;
        }

        const subjectLabel = SUBJECT_DISPLAY_NAMES[q.subjectSlug] || q.subject || "General";
        const rawTopic = (q.topic || q.category || "General").trim();
        const topicLabel = formatTopicLabel(rawTopic);
        const key = `${q.subjectSlug}::${rawTopic}`;
        const entry = topicMap.get(key) || {
          subject: subjectLabel,
          subjectSlug: q.subjectSlug || "english",
          rawTopic,
          topicLabel,
          correct: 0,
          total: 0,
        };
        entry.total += 1;
        if (isCorrect) entry.correct += 1;
        topicMap.set(key, entry);
      });
    } else {
      subjectResults.forEach((sub) => {
        correctCount += sub.correct;
        incorrectCount += Math.max(0, sub.total - sub.correct);
      });
    }

    const totalQuestions = questions.length > 0
      ? questions.length
      : subjectResults.reduce((sum, s) => sum + s.total, 0);

    const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const avgPace = totalQuestions > 0 ? Math.round(timeSpentSeconds / totalQuestions) : 0;

    const topicStats: TopicStat[] = Array.from(topicMap.values())
      .map((val: any) => ({
        topic: val.topicLabel,
        rawTopic: val.rawTopic,
        subject: val.subject,
        subjectSlug: val.subjectSlug,
        correct: val.correct,
        total: val.total,
        accuracy: Math.round((val.correct / val.total) * 100),
      }))
      .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total);

    return {
      totalQuestions,
      correctCount,
      incorrectCount,
      skippedCount,
      accuracy,
      avgPace,
      topicStats,
    };
  }, [questions, selectedAnswers, subjectResults, timeSpentSeconds]);

  const minutesSpent = Math.floor(timeSpentSeconds / 60);
  const secondsSpent = timeSpentSeconds % 60;

  const accuracyColor =
    analytics.accuracy >= 70
      ? "text-emerald-700"
      : analytics.accuracy >= 50
      ? "text-[#2F4EA2]"
      : "text-rose-700";

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#111827] pb-20">
      {/* Top Bar */}
      <header className="bg-white border-b border-gray-200 px-4 sm:px-8 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-bold tracking-[-0.02em] text-[#111827] truncate">
              Exam Results
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-0.5 truncate">{course}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="https://chat.whatsapp.com/CWhOMZCwTzu2ruLhCI20tn"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-3.5 py-2 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[#15803D] text-xs font-bold flex items-center gap-1.5 transition-colors duration-150 shrink-0"
            >
              <span>Join JAMB Community</span>
            </a>
            <button
              type="button"
              onClick={() =>
                navigate("/jamb/share", {
                  state: {
                    course,
                    totalScore400,
                    maxScore,
                    accuracy: analytics.accuracy,
                    subjectResults,
                    candidateName:
                      profile?.name || user?.email?.split("@")[0] || "Candidate",
                  },
                })
              }
              title="Share"
              className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#2F4EA2]/25 bg-[#EEF2FC] hover:bg-blue-100 text-[#2F4EA2] text-xs font-bold flex items-center gap-1.5 transition-colors duration-150 cursor-pointer shrink-0"
            >
              <PiShareNetworkBold className="w-4 h-4 text-[#2F4EA2] shrink-0" />
              <span>Share</span>
            </button>

            <BackButton to="/jamb" label="Back" />
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-8 pt-6 sm:pt-8 space-y-6">
        {/* Score & Subject Breakdown */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1.9fr] gap-8 items-center">
            {/* Left: Aggregate Score */}
            <div className="flex flex-col items-center justify-center p-6 rounded-lg bg-[#F4F7FC] text-center">
              <span className="text-xs font-semibold text-[#2F4EA2]">
                {maxScore === 400 ? "Aggregate Score" : "Exam Score"}
              </span>
              <div className="text-5xl sm:text-6xl font-extrabold text-[#2F4EA2] tabular-nums leading-none tracking-[-0.02em] my-2.5">
                {animatedScore}
              </div>
              <span className="text-xs text-gray-600 font-medium">Over {maxScore}</span>

              <div className="mt-5 pt-4 border-t border-blue-200/70 w-full grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="block text-gray-600 text-[11px] font-medium">Duration</span>
                  <span className="font-bold text-gray-900 tabular-nums mt-0.5 block">
                    {minutesSpent}m {secondsSpent}s
                  </span>
                </div>
                <div>
                  <span className="block text-gray-600 text-[11px] font-medium">Accuracy</span>
                  <span className={`font-bold tabular-nums mt-0.5 block ${accuracyColor}`}>
                    {analytics.accuracy}%
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Subject Breakdown */}
            <div className="space-y-4">
              <h2 className="text-sm font-bold text-gray-900">
                Subject Breakdown
              </h2>
              <div className="space-y-3.5">
                {subjectResults.map((sub) => {
                  const barColor =
                    sub.score >= 70
                      ? "bg-emerald-600"
                      : sub.score >= 50
                      ? "bg-[#2F4EA2]"
                      : "bg-rose-600";

                  const seconds = sub.timeSpentSeconds || 0;
                  const mins = Math.floor(seconds / 60);
                  const secs = seconds % 60;
                  const pacePerQ = sub.total > 0 ? Math.round(seconds / sub.total) : 0;

                  return (
                    <div key={sub.slug} className="space-y-1.5">
                      <div className="flex justify-between items-baseline text-xs sm:text-sm gap-2">
                        <span className="font-semibold text-gray-900 truncate">{sub.name}</span>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs text-gray-600 tabular-nums">
                            {mins}m {secs}s ({pacePerQ}s/q)
                          </span>
                          <span className="font-bold text-gray-900 tabular-nums">
                            {sub.score}/100{" "}
                            <span className="text-xs font-normal text-gray-500">
                              ({sub.correct}/{sub.total})
                            </span>
                          </span>
                        </div>
                      </div>
                      <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${barColor}`}
                          style={{ width: `${sub.score}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Primary Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(`/jamb/review/${state?.examId || "current"}`, { state })}
            className="w-full sm:w-auto min-h-[48px] px-10 py-3 rounded-lg bg-[#16a34a] hover:bg-green-700 text-white font-bold text-sm transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] flex items-center justify-center cursor-pointer active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-green-700"
          >
            Review Full Exam
          </button>

          {canPublishLeaderboard && (
            <button
              type="button"
              disabled={publishing || published}
              onClick={async () => {
                if (publishing || published) return;
                setPublishing(true);
                setPublishError(null);
                try {
                  const candidateLabel =
                    profile?.name || user?.email?.split("@")[0] || "Candidate";
                  const res = await saveJambResult({
                    userId: user?.id,
                    userName: candidateLabel,
                    facultyCourse: course,
                    subjects: subjectResults.map((s) => s.slug),
                    totalScore: totalScore400,
                    subjectScores: Object.fromEntries(subjectResults.map((s) => [s.slug, s.score])),
                    totalQuestions: analytics.totalQuestions,
                    correctCount: analytics.correctCount,
                    incorrectCount: analytics.incorrectCount,
                    unansweredCount: analytics.skippedCount,
                    timeSpentSeconds,
                    isOfficialMock: true,
                    requireCloud: true,
                    answersSummary: { selectedAnswers },
                  });
                  if (res.error || !res.id) {
                    setPublishError(res.error || "Unable to publish score.");
                  } else {
                    setPublished(true);
                  }
                } finally {
                  setPublishing(false);
                }
              }}
              className={`w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-lg border font-semibold text-sm transition-all duration-150 flex items-center justify-center gap-2 ${
                published
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800 cursor-default"
                  : "bg-white hover:bg-gray-50 border-gray-300 text-[#111827] cursor-pointer active:scale-[0.98]"
              }`}
            >
              <PiTrophyBold className={`w-4 h-4 shrink-0 ${published ? "text-emerald-700" : "text-[#2F4EA2]"}`} />
              <span>
                {published
                  ? "Published to Leaderboard"
                  : publishing
                  ? "Publishing..."
                  : "Publish to Daily Leaderboard"}
              </span>
            </button>
          )}
        </div>
        {publishError && (
          <p className="text-center text-xs font-semibold text-rose-700">{publishError}</p>
        )}

        {/* Exam Analytics */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 sm:p-8 space-y-8">
          {/* Unified 4-Metric Response & Pace Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="flex items-center gap-1.5 text-emerald-700 text-xs font-semibold">
                <PiCheckCircleBold className="w-4 h-4 shrink-0" />
                <span>Correct</span>
              </div>
              <div className="text-2xl font-extrabold text-gray-900 tabular-nums mt-1">
                {analytics.correctCount}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-rose-700 text-xs font-semibold">
                <PiXCircleBold className="w-4 h-4 shrink-0" />
                <span>Incorrect</span>
              </div>
              <div className="text-2xl font-extrabold text-gray-900 tabular-nums mt-1">
                {analytics.incorrectCount}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-gray-600 text-xs font-semibold">
                <PiMinusCircleBold className="w-4 h-4 shrink-0" />
                <span>Skipped</span>
              </div>
              <div className="text-2xl font-extrabold text-gray-900 tabular-nums mt-1">
                {analytics.skippedCount}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-[#2F4EA2] text-xs font-semibold">
                <PiClockBold className="w-4 h-4 shrink-0" />
                <span>Average Pace</span>
              </div>
              <div className="text-2xl font-extrabold text-gray-900 tabular-nums mt-1">
                {analytics.avgPace}s
                <span className="text-xs font-medium text-gray-600 ml-1">/ q</span>
              </div>
            </div>
          </div>

          {/* Topic Mastery Breakdown */}
          {analytics.topicStats.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-bold text-[#111827]">Topic Mastery</h2>
                <span className="text-xs font-semibold text-gray-600 tabular-nums">
                  {analytics.topicStats.length} {analytics.topicStats.length === 1 ? "topic" : "topics"}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                {analytics.topicStats.map((t, idx) => {
                  const isStrong = t.accuracy >= 70;
                  const isMid = t.accuracy >= 50 && t.accuracy < 70;
                  const textColor = isStrong
                    ? "text-emerald-700"
                    : isMid
                    ? "text-[#2F4EA2]"
                    : "text-rose-700";
                  const barFill = isStrong
                    ? "bg-emerald-600"
                    : isMid
                    ? "bg-[#2F4EA2]"
                    : "bg-rose-600";

                  return (
                    <div key={`${t.subject}-${t.topic}-${idx}`} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <span className="font-semibold text-gray-900 truncate block">{t.topic}</span>
                          {subjectResults.length > 1 && (
                            <span className="text-[11px] text-gray-600 font-medium">{t.subject}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0 tabular-nums">
                          <span className="text-gray-600">
                            {t.correct}/{t.total}
                          </span>
                          <span className={`font-bold ${textColor}`}>{t.accuracy}%</span>
                        </div>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${barFill}`}
                          style={{ width: `${t.accuracy}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
