// src/app/components/jamb/JambAnalyticsView.tsx
// Performance Analytics wired to real JAMB exam history and adaptive mastery telemetry

import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { getSubjectMastery, SUBJECT_DISPLAY_NAMES } from "../../lib/jambGenerator";
import taxonomyData from "../../../data/jamb/aloc_taxonomy.json";

interface JambAnalyticsViewProps {
  onBackToLobby: () => void;
  onFocusTammyTopic?: (subject: string, topic: string) => void;
  selectedSubjects?: string[];
}

interface HistoryRecord {
  id?: string;
  total_score: number;
  max_score?: number;
  accuracy?: number;
  exam_type?: "mock" | "custom" | "year" | "text";
  subject_scores?: Record<string, number>;
  time_spent_seconds?: number;
  is_official_mock?: boolean;
  faculty_course?: string;
  created_at?: string;
}

const EXAM_TYPE_LABELS: Record<string, string> = {
  mock: "Full Mock",
  custom: "Custom Drill",
  year: "Past Paper",
  text: "Prescribed Text",
};

const PALETTE = ["#2F4EA2", "#0EA5E9", "#DC2626", "#16A34A"];

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${Math.max(1, m)}m`;
}

function formatTopicName(raw: string): string {
  return raw
    .replace(/[_-]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((w, i) => (i > 0 && ["and", "or", "of", "the", "in", "on", "to", "for"].includes(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

export function JambAnalyticsView({
  onBackToLobby,
  onFocusTammyTopic,
  selectedSubjects = ["english", "mathematics", "physics", "chemistry"],
}: JambAnalyticsViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<"pillars" | "history">("pillars");
  const [inspectedSlug, setInspectedSlug] = useState<string | null>(null);
  const [showFullHistory, setShowFullHistory] = useState(false);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("cg_jamb_local_history");
      const parsed = raw ? JSON.parse(raw) : [];
      setHistory(Array.isArray(parsed) ? parsed : []);
    } catch {
      setHistory([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const subjectPillars = useMemo(() => {
    const slugs = selectedSubjects.length === 4 ? selectedSubjects : ["english", "mathematics", "physics", "chemistry"];
    return slugs.map((slug, idx) => {
      const label = SUBJECT_DISPLAY_NAMES[slug] || slug;
      const shortLabel = slug === "english" ? "English" : slug === "mathematics" ? "Math" : label;
      const mastery = getSubjectMastery(slug);

      // Compute accuracy from mastery topics first, fallback to exam subject_scores
      const topicEntries = Object.entries(mastery.topics);
      let topicCorrect = 0;
      let topicTotal = 0;
      const weakTopics: { topic: string; accuracy: number }[] = [];

      topicEntries.forEach(([topicKey, stat]) => {
        topicCorrect += stat.correct;
        topicTotal += stat.total;
        const acc = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
        if (acc < 70 && stat.total > 0) {
          weakTopics.push({ topic: formatTopicName(topicKey), accuracy: acc });
        }
      });
      weakTopics.sort((a, b) => a.accuracy - b.accuracy);

      const scoreSamples = history
        .map((h) => h.subject_scores?.[slug])
        .filter((v): v is number => typeof v === "number");

      const avgSubjectScore =
        scoreSamples.length > 0
          ? Math.round(scoreSamples.reduce((a, b) => a + b, 0) / scoreSamples.length)
          : null;

      const accuracy =
        topicTotal > 0
          ? Math.round((topicCorrect / topicTotal) * 100)
          : avgSubjectScore !== null
          ? avgSubjectScore
          : 0;

      // Syllabus Mastery: sum of per-topic accuracy (0..1) divided by total syllabus topics.
      // Wrong answers stay at 0 (center); answering more topics correctly widens the web toward 100%.
      const taxSubject = (taxonomyData as Record<string, any>)[slug];
      const syllabusTopicList = taxSubject?.topics
        ? Array.isArray(taxSubject.topics)
          ? taxSubject.topics
          : Object.keys(taxSubject.topics)
        : [];
      const totalSyllabusTopics = Math.max(syllabusTopicList.length, 12);
      const masteredTopicSum = topicEntries.reduce((sum, [, stat]) => {
        if (stat.total <= 0) return sum;
        return sum + stat.correct / stat.total;
      }, 0);
      const syllabusMastery =
        masteredTopicSum > 0
          ? Math.min(100, Math.round((masteredTopicSum / totalSyllabusTopics) * 100))
          : 0;

      // Estimate practice time share from recorded attempts
      let totalSubSeconds = 0;
      history.forEach((h) => {
        if (h.subject_scores && h.subject_scores[slug] !== undefined && h.time_spent_seconds) {
          const count = Math.max(1, Object.keys(h.subject_scores).length);
          totalSubSeconds += Math.round(h.time_spent_seconds / count);
        }
      });

      return {
        slug,
        label,
        shortLabel,
        seconds: totalSubSeconds,
        timeText: totalSubSeconds > 0 ? formatDuration(totalSubSeconds) : "0m",
        accuracy,
        syllabusCoverage: syllabusMastery,
        color: PALETTE[idx % PALETTE.length],
        weakTopics: weakTopics.slice(0, 4),
      };
    });
  }, [selectedSubjects, history]);

  const allWeakTopics = useMemo(() => {
    const list: { subject: string; topic: string; accuracy: number }[] = [];
    subjectPillars.forEach((s) => {
      s.weakTopics.forEach((wt) => {
        list.push({ subject: s.label, topic: wt.topic, accuracy: wt.accuracy });
      });
    });
    return list.sort((a, b) => a.accuracy - b.accuracy).slice(0, 5);
  }, [subjectPillars]);

  const avgScore = useMemo(() => {
    const fullMocks = history.filter((h) => h.is_official_mock || (h.max_score ?? 400) === 400);
    const pool = fullMocks.length > 0 ? fullMocks : history;
    if (pool.length === 0) return { avg: 0, max: 400 };
    const max = fullMocks.length > 0 ? 400 : pool[0].max_score || 100;
    const avg = Math.round(pool.reduce((sum, h) => sum + (h.total_score || 0), 0) / pool.length);
    return { avg, max };
  }, [history]);

  const scoreDelta = useMemo(() => {
    const fullMocks = history.filter((h) => h.is_official_mock || (h.max_score ?? 400) === 400);
    if (fullMocks.length < 2) return null;
    return (fullMocks[0].total_score || 0) - (fullMocks[1].total_score || 0);
  }, [history]);

  const overallAccuracy = useMemo(() => {
    if (history.length > 0) {
      const sumAcc = history.reduce((sum, h) => {
        if (typeof h.accuracy === "number") return sum + h.accuracy;
        const max = h.max_score ?? Math.max(100, Object.keys(h.subject_scores || {}).length * 100);
        return sum + Math.round(((h.total_score || 0) / Math.max(1, max)) * 100);
      }, 0);
      return Math.round(sumAcc / history.length);
    }
    const active = subjectPillars.filter((s) => s.accuracy > 0);
    if (active.length === 0) return 0;
    return Math.round(active.reduce((sum, s) => sum + s.accuracy, 0) / active.length);
  }, [history, subjectPillars]);

  const totalSeconds = subjectPillars.reduce((acc, s) => acc + s.seconds, 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let pieOffset = 0;

  const s0 = subjectPillars[0] || { shortLabel: "Sub 1", accuracy: 0, syllabusCoverage: 0 };
  const s1 = subjectPillars[1] || { shortLabel: "Sub 2", accuracy: 0, syllabusCoverage: 0 };
  const s2 = subjectPillars[2] || { shortLabel: "Sub 3", accuracy: 0, syllabusCoverage: 0 };
  const s3 = subjectPillars[3] || { shortLabel: "Sub 4", accuracy: 0, syllabusCoverage: 0 };
  const rMax = 82;

  const p0 = { x: 170, y: Math.round(140 - (s0.syllabusCoverage / 100) * rMax) };
  const p1 = { x: Math.round(170 + (s1.syllabusCoverage / 100) * rMax), y: 140 };
  const p2 = { x: 170, y: Math.round(140 + (s2.syllabusCoverage / 100) * rMax) };
  const p3 = { x: Math.round(170 - (s3.syllabusCoverage / 100) * rMax), y: 140 };

  const labelColor = (acc: number) => (acc >= 75 ? "#16A34A" : acc > 0 && acc < 65 ? "#DC2626" : "var(--cg-ink)");
  const inspectedSubject = subjectPillars.find((s) => s.slug === inspectedSlug);

  const avgTimeSeconds = useMemo(() => {
    const timed = history.filter((h) => (h.time_spent_seconds || 0) > 0);
    if (timed.length === 0) return 0;
    return Math.round(timed.reduce((sum, h) => sum + (h.time_spent_seconds || 0), 0) / timed.length);
  }, [history]);

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 pb-28 md:pb-12">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl lg:text-2xl font-bold text-[#111827]">Performance Analytics</h2>
      </div>

      {/* Mobile Sub-Tabs */}
      <div className="lg:hidden flex items-center p-1 bg-gray-100 rounded-full">
        <button
          type="button"
          onClick={() => setActiveSubTab("pillars")}
          className={`flex-1 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === "pillars"
              ? "bg-[#2F4EA2] text-white"
              : "text-gray-600 hover:text-black"
          }`}
        >
          Performance Pillars
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab("history")}
          className={`flex-1 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === "history"
              ? "bg-[#2F4EA2] text-white"
              : "text-gray-600 hover:text-black"
          }`}
        >
          Exam History
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse">
          <div className="lg:col-span-5 space-y-6">
            <div className="h-20 rounded-2xl bg-gray-200/80" />
            <div className="h-52 rounded-3xl bg-gray-200/80" />
            <div className="h-64 rounded-3xl bg-gray-200/80" />
          </div>
          <div className="lg:col-span-7 space-y-4">
            <div className="h-36 rounded-3xl bg-gray-200/80" />
            <div className="h-32 rounded-3xl bg-gray-200/80" />
            <div className="h-32 rounded-3xl bg-gray-200/80" />
          </div>
        </div>
      ) : history.length === 0 && allWeakTopics.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-200 p-10 text-center space-y-4">
          <h3 className="text-base font-bold text-[#111827]">No Exam Data Yet</h3>
          <p className="text-xs text-gray-600 max-w-md mx-auto">
            Complete your first UTME mock or topic drill to unlock live accuracy charts, weak-topic diagnostics, and pacing insights.
          </p>
          <button
            type="button"
            onClick={onBackToLobby}
            className="px-6 py-2.5 rounded-lg bg-[#2F4EA2] text-white text-xs font-bold hover:bg-blue-900 cursor-pointer"
          >
            Go to Exam Lobby
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN: SCORE, PIE CHART, CLICKABLE RADAR & DIAGNOSTIC SUMMARY */}
          <div className={`space-y-6 lg:col-span-5 ${activeSubTab === "pillars" ? "block" : "hidden lg:block"}`}>
            {/* Metric Summary Card */}
            <div className="p-4 rounded-2xl bg-white border border-gray-200 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-gray-500 font-semibold">Average Exam Score</p>
                <h3 className="text-xl font-bold text-[#111827] tabular-nums">
                  {avgScore.avg} / {avgScore.max}{" "}
                  {scoreDelta !== null && (
                    <span className={`text-xs font-bold ${scoreDelta >= 0 ? "text-[#16A34A]" : "text-[#DC2626]"}`}>
                      {scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta} pts
                    </span>
                  )}
                </h3>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-gray-500 font-semibold">Overall Accuracy</p>
                <h3 className="text-sm font-bold text-[#2F4EA2] tabular-nums">{overallAccuracy}%</h3>
              </div>
            </div>

            {/* Dynamic SVG Pie Chart: Practice Time by Subject */}
            <div className="bg-white rounded-3xl p-5 border border-gray-200 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-gray-900">Practice Time by Subject</h4>
                <span className="text-[10px] text-gray-500 font-semibold">{history.length} Sessions</span>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-5">
                <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                    {totalSeconds === 0 ? (
                      <circle cx="60" cy="60" r={radius} fill="transparent" stroke="var(--cg-border)" strokeWidth="18" />
                    ) : (
                      subjectPillars.map((s) => {
                        const pct = s.seconds / totalSeconds;
                        const dash = pct * circumference;
                        const currentOffset = pieOffset;
                        pieOffset += dash;
                        return (
                          <circle
                            key={s.slug}
                            cx="60"
                            cy="60"
                            r={radius}
                            fill="transparent"
                            stroke={s.color}
                            strokeWidth="18"
                            strokeDasharray={`${dash} ${circumference}`}
                            strokeDashoffset={-currentOffset}
                          />
                        );
                      })
                    )}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-sm font-extrabold text-[#111827] tabular-nums">
                      {totalSeconds > 0 ? formatDuration(totalSeconds) : "0m"}
                    </span>
                    <span className="text-[9px] text-gray-500 font-semibold uppercase">Total</span>
                  </div>
                </div>

                <div className="flex-1 w-full space-y-2 text-xs">
                  {subjectPillars.map((s) => {
                    const pct = totalSeconds > 0 ? Math.round((s.seconds / totalSeconds) * 100) : 0;
                    return (
                      <div key={s.slug} className="flex items-center justify-between py-1">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                          <span className="font-semibold text-gray-800">{s.shortLabel}</span>
                        </div>
                        <span className="font-bold text-gray-900 tabular-nums">
                          {s.timeText} <span className="text-gray-400 font-normal">({pct}%)</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Clickable 4-Axis Syllabus Radar Chart */}
            <div className="bg-white rounded-3xl p-5 border border-gray-200 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-gray-900">Syllabus Mastery Radar</h4>
              </div>

              <div className="flex items-center justify-center">
                <div className="relative w-full max-w-[300px] h-[250px]">
                  <svg viewBox="0 0 340 280" className="w-full h-full">
                    <polygon points="170,119 191,140 170,161 149,140" fill="none" stroke="var(--cg-border)" strokeWidth="1" />
                    <polygon points="170,99 211,140 170,181 129,140" fill="none" stroke="var(--cg-border)" strokeWidth="1" />
                    <polygon points="170,78 232,140 170,202 108,140" fill="none" stroke="var(--cg-border)" strokeWidth="1" />
                    <polygon
                      points="170,58 252,140 170,222 88,140"
                      fill="none"
                      stroke="var(--cg-border)"
                      strokeWidth="1.5"
                      strokeDasharray="3 3"
                    />
                    <line x1="170" y1="58" x2="170" y2="222" stroke="var(--cg-border)" strokeWidth="1" />
                    <line x1="88" y1="140" x2="252" y2="140" stroke="var(--cg-border)" strokeWidth="1" />
                    <polygon
                      points={`${p0.x},${p0.y} ${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y}`}
                      fill="var(--cg-accent-text)"
                      fillOpacity="0.22"
                      stroke="var(--cg-accent-text)"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    {[
                      { p: p0, sub: subjectPillars[0] },
                      { p: p1, sub: subjectPillars[1] },
                      { p: p2, sub: subjectPillars[2] },
                      { p: p3, sub: subjectPillars[3] },
                    ].map(
                      ({ p, sub }, idx) =>
                        sub && (
                          <circle
                            key={sub.slug + idx}
                            cx={p.x}
                            cy={p.y}
                            r="5"
                            fill={sub.color}
                            stroke="#FFF"
                            strokeWidth="1.5"
                            className="cursor-pointer"
                            onClick={() => setInspectedSlug(sub.slug)}
                          />
                        )
                    )}
                    <text
                      x="170"
                      y="42"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="bold"
                      fill={labelColor(s0.syllabusCoverage)}
                      className="cursor-pointer hover:underline"
                      onClick={() => subjectPillars[0] && setInspectedSlug(subjectPillars[0].slug)}
                    >
                      {s0.shortLabel} ({s0.syllabusCoverage}%)
                    </text>
                    <text
                      x="260"
                      y="144"
                      textAnchor="start"
                      fontSize="11"
                      fontWeight="bold"
                      fill={labelColor(s1.syllabusCoverage)}
                      className="cursor-pointer hover:underline"
                      onClick={() => subjectPillars[1] && setInspectedSlug(subjectPillars[1].slug)}
                    >
                      {s1.shortLabel} ({s1.syllabusCoverage}%)
                    </text>
                    <text
                      x="170"
                      y="246"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="bold"
                      fill={labelColor(s2.syllabusCoverage)}
                      className="cursor-pointer hover:underline"
                      onClick={() => subjectPillars[2] && setInspectedSlug(subjectPillars[2].slug)}
                    >
                      {s2.shortLabel} ({s2.syllabusCoverage}%)
                    </text>
                    <text
                      x="80"
                      y="144"
                      textAnchor="end"
                      fontSize="11"
                      fontWeight="bold"
                      fill={labelColor(s3.syllabusCoverage)}
                      className="cursor-pointer hover:underline"
                      onClick={() => subjectPillars[3] && setInspectedSlug(subjectPillars[3].slug)}
                    >
                      {s3.shortLabel} ({s3.syllabusCoverage}%)
                    </text>
                  </svg>
                </div>
              </div>

              {inspectedSubject && (
                <div className="pt-3 border-t border-gray-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#111827]">{inspectedSubject.label} Weak Topics</span>
                    <button
                      type="button"
                      onClick={() => setInspectedSlug(null)}
                      className="text-[11px] text-gray-400 hover:text-gray-700 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  {inspectedSubject.weakTopics.length === 0 ? (
                    <p className="text-xs text-gray-500 py-1">No weak topics recorded yet for this subject.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {inspectedSubject.weakTopics.map((wt) => (
                        <div
                          key={wt.topic}
                          className="p-2.5 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between gap-2"
                        >
                          <span className="text-xs font-semibold text-gray-800">
                            {wt.topic} ({wt.accuracy}%)
                          </span>
                          <button
                            type="button"
                            onClick={() => onFocusTammyTopic?.(inspectedSubject.label, wt.topic)}
                            className="px-2.5 py-1 rounded-lg bg-[#2F4EA2] text-white text-[11px] font-bold cursor-pointer"
                          >
                            Learn
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Compact Weak Topics to Fix (shown only when no subject drawer is open to avoid duplicate lists) */}
            {!inspectedSubject && (
            <div className="p-4 rounded-2xl bg-white border border-gray-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-[#111827] uppercase tracking-wider">Weak Topics to Fix</h4>
                <span className="text-[11px] font-bold text-[#DC2626] tabular-nums">{allWeakTopics.length} Active</span>
              </div>

              {allWeakTopics.length === 0 ? (
                <p className="text-[11px] text-gray-500 py-1">
                  No weak topics flagged below 70% yet.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {allWeakTopics.slice(0, 5).map((wt) => (
                    <div
                      key={`${wt.subject}-${wt.topic}`}
                      className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#111827] truncate">{wt.topic}</p>
                        <p className="text-[10px] text-[#DC2626] font-semibold truncate">
                          {wt.subject} · {wt.accuracy}%
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onFocusTammyTopic?.(wt.subject, wt.topic)}
                        className="px-2.5 py-1 rounded-lg bg-[#EEF2FC] text-[#2F4EA2] text-[11px] font-bold hover:bg-blue-100 cursor-pointer shrink-0"
                      >
                        Study
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            )}
          </div>

          {/* RIGHT COLUMN: EXAM ATTEMPTS ONLY (CAPPED AT 5) */}
          <div className={`space-y-4 lg:col-span-7 ${activeSubTab === "history" ? "block" : "hidden lg:block"}`}>
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#111827]">Completed Exam Attempts</h4>
              <span className="text-xs text-gray-500 tabular-nums">{history.length} Total Attempts</span>
            </div>

            {history.length === 0 ? (
              <div className="p-6 rounded-3xl bg-white border border-gray-200 text-center text-xs text-gray-500">
                No completed exam attempts recorded on this device yet.
              </div>
            ) : (
              <>
                {history.slice(0, showFullHistory ? history.length : 5).map((attempt, idx) => {
                  const subEntries = Object.entries(attempt.subject_scores || {});
                  const attemptMax = attempt.max_score ?? Math.max(100, subEntries.length * 100);
                  const typeLabel =
                    EXAM_TYPE_LABELS[attempt.exam_type || (attempt.is_official_mock ? "mock" : "custom")] || "Practice";
                  const dateLabel = attempt.created_at
                    ? new Date(attempt.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })
                    : "Recent";
                  const timeLabel = attempt.time_spent_seconds ? formatDuration(attempt.time_spent_seconds) : "--";
                  return (
                    <div
                      key={attempt.id || idx}
                      onClick={() => {
                        if (idx === 0 && localStorage.getItem("jamb_last_review")) {
                          navigate(`/jamb/review/${attempt.id || "latest"}`);
                        }
                      }}
                      className="p-5 rounded-3xl bg-white border border-gray-200 hover:border-[#2F4EA2] transition-all space-y-3 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-gray-900 truncate">
                              {attempt.faculty_course || typeLabel}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#EEF2FC] text-[#2F4EA2] shrink-0">
                              {typeLabel}
                            </span>
                          </div>
                          <span className="text-[11px] text-gray-500 tabular-nums">
                            {timeLabel} spent · {dateLabel}
                          </span>
                        </div>
                        {idx === 0 && <span className="text-xs font-bold text-[#2F4EA2] shrink-0">Review →</span>}
                      </div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-3xl font-extrabold text-[#2F4EA2] tabular-nums">
                          {attempt.total_score}{" "}
                          <span className="text-xs font-normal text-gray-500">/ {attemptMax}</span>
                        </span>
                        {typeof attempt.accuracy === "number" && (
                          <span className="text-xs font-bold text-gray-700 tabular-nums">
                            {attempt.accuracy}% Accuracy
                          </span>
                        )}
                      </div>
                      {subEntries.length > 0 && (
                        <div
                          className="grid gap-2 pt-2 border-t border-gray-100 text-center"
                          style={{ gridTemplateColumns: `repeat(${Math.min(4, subEntries.length)}, minmax(0, 1fr))` }}
                        >
                          {subEntries.slice(0, 4).map(([slug, score]) => (
                            <div key={slug} className="bg-gray-50 rounded-xl py-1.5">
                              <span className="text-[10px] text-gray-500 block uppercase">{slug.slice(0, 3)}</span>
                              <span className="text-xs font-bold tabular-nums">{score}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                {history.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setShowFullHistory((v) => !v)}
                    className="w-full py-3 rounded-xl bg-white border border-gray-200 hover:border-[#2F4EA2] text-xs font-bold text-[#2F4EA2] transition-colors cursor-pointer"
                  >
                    {showFullHistory ? "Show Less" : `See More (${history.length - 5} more)`}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
