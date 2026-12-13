import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnalyticsUpIcon, Award01Icon, Home01Icon, RefreshIcon } from "hugeicons-react";
import { useAuth } from "../../context/AuthContext";
import { SubjectPerformance, IncorrectQuestion, getAppState, testConfig } from "../lib/appState";

export function Results() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const latestSaved = getAppState(user?.id).results[0];
  const result = location.state || latestSaved;

  const score = result?.score ?? 0;
  const total = result?.total ?? testConfig.totalQuestions;
  const correct = result?.correct ?? 0;
  const incorrect = result?.incorrect ?? 0;
  const unanswered = result?.unanswered ?? total;
  const pointsEarned = result?.pointsEarned ?? 0;
  const pointsPossible = result?.pointsPossible ?? testConfig.totalPoints;
  const subjectBreakdown: SubjectPerformance[] = result?.subjectBreakdown ?? [];
  const incorrectQuestions: IncorrectQuestion[] = result?.incorrectQuestions ?? [];

  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--cg-bg)" }}>
      <div className="mx-auto max-w-3xl px-4 py-8">
        <div className="mb-6 rounded-xl border bg-white p-8 text-center" style={{ borderColor: "var(--cg-border)" }}>
          <div className="mb-6">
            <Award01Icon size={64} color="#2F4EA2" className="mx-auto mb-4" />
            <h1 style={{ fontSize: "2rem", fontWeight: 600, color: "var(--cg-ink)", marginBottom: "0.5rem" }}>Test Completed!</h1>
            <p style={{ color: "var(--cg-ink)", opacity: 0.7 }}>Here&apos;s how you performed in the test.</p>
          </div>

          <div className="mb-8">
            <div
              className="mb-4 inline-flex h-40 w-40 items-center justify-center rounded-full"
              style={{
                backgroundColor: score >= 70 ? "#2F4EA2" : score >= 50 ? "#BFC3C6" : "#ffebee",
              }}
            >
              <span className="tabular-nums" style={{ fontSize: "3rem", fontWeight: 700, color: score >= 50 ? "#FFFFFF" : "#000000", fontVariantNumeric: "tabular-nums" }}>{score}%</span>
            </div>
            <p className="tabular-nums" style={{ color: "var(--cg-ink)", fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>{correct} out of {total} questions correct</p>
            <p className="tabular-nums" style={{ color: "var(--cg-ink)", opacity: 0.7, marginTop: "0.35rem", fontVariantNumeric: "tabular-nums" }}>{pointsEarned} out of {pointsPossible} points earned</p>
          </div>

          <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            <MetricTile label="Correct" value={String(correct)} />
            <MetricTile label="Incorrect" value={String(incorrect)} />
            <MetricTile label="Unanswered" value={String(unanswered)} />
            <MetricTile label="Points" value={`${pointsEarned}/${pointsPossible}`} />
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
            <Link
              to="/post-utme"
              className="min-h-[44px] flex items-center justify-center gap-2 rounded-lg px-6 py-3 transition-opacity duration-150 hover:opacity-90 text-sm font-semibold"
              style={{ backgroundColor: "#2F4EA2", color: "#FFFFFF" }}
            >
              <RefreshIcon size={18} />
              Take Another Test
            </Link>
            <Link
              to="/post-utme"
              className="min-h-[44px] flex items-center justify-center gap-2 rounded-lg border-2 px-6 py-3 transition-colors duration-150 hover:bg-gray-50 text-sm font-semibold"
              style={{ borderColor: "#2F4EA2", color: "var(--cg-accent-text)" }}
            >
              <Home01Icon size={18} />
              Back to Practice Hub
            </Link>
          </div>
        </div>

        <div className="mb-6 rounded-xl border bg-white p-6" style={{ borderColor: "var(--cg-border)" }}>
          <h3 className="mb-4 flex items-center gap-2 text-lg font-bold tracking-tight" style={{ color: "var(--cg-ink)" }}>
            <AnalyticsUpIcon size={24} color="#2F4EA2" />
            Performance Breakdown
          </h3>
          <div className="space-y-4">
            {subjectBreakdown.map((item) => (
              <div key={item.subject}>
                <div className="mb-2 flex items-center justify-between">
                  <span style={{ fontWeight: 500, color: "var(--cg-ink)" }}>{item.subject}</span>
                  <span className="tabular-nums" style={{ fontWeight: 600, color: "var(--cg-accent-text)", fontVariantNumeric: "tabular-nums" }}>
                    {item.correct}/{item.total} correct ({item.score}%)
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full transition-all"
                    style={{
                      width: `${item.score}%`,
                      backgroundColor: item.score >= 70 ? "#2F4EA2" : item.score >= 50 ? "#BFC3C6" : "#ff6b6b",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 flex justify-center">
          {result?.exam?.questions?.length ? (
            <Link
              to={`/review/${result.id}`}
              state={{ exam: result.exam }}
              className="min-h-[44px] flex items-center justify-center gap-2 rounded-lg px-8 py-3 transition-opacity duration-150 hover:opacity-90 text-sm font-semibold"
              style={{ backgroundColor: "#16a34a", color: "#FFFFFF" }}
            >
              Review Full Exam
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function MetricTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-gray-50 p-4">
      <p style={{ color: "var(--cg-ink)", opacity: 0.6, fontSize: "0.875rem" }}>{label}</p>
      <p className="tabular-nums" style={{ color: "var(--cg-accent-text)", fontWeight: 700, marginTop: "0.35rem", fontVariantNumeric: "tabular-nums" }}>{value}</p>
    </div>
  );
}