import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert02Icon, AnalyticsUpIcon, Download01Icon, PlayIcon } from "hugeicons-react";
import { BackButton } from "./BackButton";
import { useAuth } from "../../context/AuthContext";
import { hasSupabaseEnv } from "../../lib/env";
import { supabase } from "../../lib/supabase";
import { PaymentModal } from "./PaymentModal";
import { ReferralCard } from "./ReferralCard";
import { getFirstName } from "../../lib/userDisplay";
import { UNIPORT_FACULTIES } from "../../lib/uniportFaculties";
import {
  AppState,
  getAppState,
  getWeakSubjects,
  setAppState as setStoredAppState,
  testConfig,
} from "../lib/appState";
import { fetchUserAccess, isCbtAccessExpired, UserAccess } from "../lib/userAccess";
import { createPastQuestionsDownloadUrl, triggerBrowserDownload } from "../lib/pastQuestionsPdf";
import { whatsappLink, whatsappMessages } from "../../lib/whatsapp";

type PaymentType = "pdf" | "cbt" | null;

export function PostUtmeHub() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const firstName = getFirstName(profile, user?.email, "Student");
  const initialCourse =
    profile?.course && profile.course !== "Post UTME Candidate" ? profile.course : "";
  const [course, setCourse] = useState(initialCourse);
  const [pendingFaculty, setPendingFaculty] = useState("");
  const [savingFaculty, setSavingFaculty] = useState(false);
  const userId = user?.id ?? "";
  const email = user?.email ?? "";

  useEffect(() => {
    if (profile?.course && profile.course !== "Post UTME Candidate") {
      setCourse(profile.course);
    }
  }, [profile?.course]);

  const [appState, setAppState] = useState<AppState>(getAppState(userId));
  const [userAccess, setUserAccess] = useState<UserAccess>({
    pdf_access: false,
    cbt_access: false,
    cbt_expires_at: null,
  });
  const [accessLoading, setAccessLoading] = useState(true);
  const [activePayment, setActivePayment] = useState<PaymentType>(null);
  const [pdfDownloading, setPdfDownloading] = useState(false);

  useEffect(() => {
    if (!userId) return;

    async function loadUserData() {
      setAccessLoading(true);
      const access = await fetchUserAccess(userId);
      setUserAccess(access);

      const currentState = getAppState(userId);
      setStoredAppState(() => currentState, userId);
      setAppState(currentState);
      setAccessLoading(false);
    }

    loadUserData();
  }, [userId]);

  const results = appState.results;
  const lastResult = results[0];
  const weakSubjects = getWeakSubjects(results);

  const pdfAccess = userAccess.pdf_access;
  const cbtAccess = userAccess.cbt_access;
  const cbtExpired = isCbtAccessExpired(userAccess.cbt_expires_at);
  const cbtActive = cbtAccess && !cbtExpired;

  const handleSaveFaculty = async () => {
    if (!pendingFaculty || !userId) return;
    setSavingFaculty(true);
    try {
      if (hasSupabaseEnv) {
        await supabase.from("profiles").update({ course: pendingFaculty }).eq("id", userId);
      }
      setCourse(pendingFaculty);
    } finally {
      setSavingFaculty(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!course) {
      alert("Please select your UNIPORT faculty above first.");
      return;
    }
    if (!pdfAccess) {
      setActivePayment("pdf");
      return;
    }
    try {
      setPdfDownloading(true);
      const { url, filename } = await createPastQuestionsDownloadUrl({ course });
      triggerBrowserDownload(url, filename);
    } catch (err: any) {
      alert(err?.message || "Could not download your PDF. Please try again.");
    } finally {
      setPdfDownloading(false);
    }
  };

  const handleStartLiveTest = () => {
    if (!userId) return;
    if (!course) {
      alert("Please select your UNIPORT faculty above first.");
      return;
    }
    if (!cbtActive) {
      setActivePayment("cbt");
      return;
    }
    navigate("/test-warning");
  };

  const handleAccessGranted = async () => {
    setActivePayment(null);
    if (userId) {
      const access = await fetchUserAccess(userId);
      setUserAccess(access);
    }
  };

  const lastScoreDescription = lastResult
    ? `${lastResult.score}% (${lastResult.pointsEarned}/${lastResult.pointsPossible} points)`
    : "No CBT mock taken yet";
  const lastScoreBadge = lastResult
    ? `${lastResult.correct} correct, ${lastResult.unanswered} unanswered`
    : "Take your first mock";
  const weakSubjectDescription =
    weakSubjects.length > 0
      ? weakSubjects.slice(0, 3).map((item) => item.subject).join(", ")
      : "No weak subjects recorded yet";

  const liveTestLinkText = cbtActive
    ? "Start Post-UTME Mock"
    : cbtExpired
      ? `Renew for ₦${testConfig.liveTestPrice.toLocaleString()}`
      : `Pay ₦${testConfig.liveTestPrice.toLocaleString()} to Unlock`;

  const liveTestDescription = cbtActive
    ? "Take your full UNIPORT-style CBT mock examination."
    : cbtExpired
      ? `Your access expired on ${new Date(userAccess.cbt_expires_at!).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}. Renew to continue.`
      : `UNIPORT format: ${testConfig.totalQuestions} questions in 30 minutes, scored over ${testConfig.totalPoints}. Paid access required (free practice mocks are on JAMB).`;

  const cbtBadge = cbtActive && userAccess.cbt_expires_at
    ? `Active until ${new Date(userAccess.cbt_expires_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
    : cbtExpired
      ? "Subscription expired"
      : "Locked · Payment required";

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#111827]">
      {/* Unified Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#BFC3C6] bg-white">
        <div className="mx-auto max-w-5xl px-4 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <BackButton to="/dashboard" label="Back to Dashboard" />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-[#111827] truncate">
                UNIPORT Post-UTME Hub
              </h1>
              <p className="text-xs text-[#6B7280] truncate">{course || "Select UNIPORT Faculty"}</p>
            </div>
          </div>

          <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full bg-[#EEF2FC] text-[#2F4EA2] text-xs font-semibold shrink-0">
            UNIPORT Applicants Only
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
        {/* Welcome Hero Banner */}
        <div className="rounded-xl border border-[#BFC3C6] bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#111827]">
              Ready to practice, {firstName}?
            </h2>
            <p className="text-sm text-[#6B7280]">
              UNIPORT Post-UTME applies strictly to University of Port Harcourt aspirants. Paid access is required for CBT mocks and course PDFs.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/jamb")}
            className="shrink-0 px-4 py-2.5 rounded-xl border border-[#BFC3C6] bg-[#F7F8FA] hover:border-[#2F4EA2] text-xs font-semibold text-[#111827] transition-colors cursor-pointer"
          >
            Go to JAMB UTME
          </button>
        </div>

        {!course && (
          <div className="rounded-xl border border-[#2F4EA2] bg-[#EEF2FC] p-5 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-[#111827]">Select your UNIPORT Faculty</h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Faculty selection is only needed for UNIPORT Post-UTME mocks and study packs.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <select
                value={pendingFaculty}
                onChange={(e) => setPendingFaculty(e.target.value)}
                className="flex-1 rounded-xl border border-[#BFC3C6] bg-white px-3.5 py-2.5 text-sm text-[#111827]"
              >
                <option value="">Choose your faculty...</option>
                {UNIPORT_FACULTIES.map((fac) => (
                  <option key={fac} value={fac}>{fac}</option>
                ))}
              </select>
              <button
                type="button"
                disabled={!pendingFaculty || savingFaculty}
                onClick={handleSaveFaculty}
                className="px-5 py-2.5 rounded-xl bg-[#2F4EA2] hover:bg-[#243E85] disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                {savingFaculty ? "Saving..." : "Save Faculty"}
              </button>
            </div>
          </div>
        )}

        {accessLoading && (
          <div className="rounded-2xl border border-[#E6E4DC] bg-white p-4 text-center text-sm text-[#5C5C57]">
            Loading your access status...
          </div>
        )}

        {/* Primary Action Cards */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <button type="button" onClick={handleStartLiveTest} className="block w-full text-left cursor-pointer">
            <HubCard
              icon={<PlayIcon size={28} color="#2F4EA2" />}
              title="UNIPORT Post-UTME CBT"
              description={liveTestDescription}
              linkText={liveTestLinkText}
              badge={cbtBadge}
              isPrimary={cbtActive}
              isClickable
            />
          </button>

          <button type="button" onClick={handleDownloadPDF} className="block w-full text-left cursor-pointer">
            <HubCard
              icon={<Download01Icon size={28} color="#2F4EA2" />}
              title="Past Questions (PDF)"
              description="One-time unlock for UNIPORT faculty past questions and study packs."
              linkText={
                pdfAccess
                  ? pdfDownloading
                    ? "Preparing download..."
                    : "Download Course PDF"
                  : `Pay ₦${testConfig.pdfPrice.toLocaleString()} Once`
              }
              badge={pdfAccess ? "Unlocked" : "Locked · Separate purchase"}
              isClickable
            />
          </button>

          <HubCard
            icon={<AnalyticsUpIcon size={28} color="#2F4EA2" />}
            title="Last Score"
            description={lastScoreDescription}
            badge={lastScoreBadge}
          />

          <HubCard
            icon={<Alert02Icon size={28} color="#2F4EA2" />}
            title="Weak Subjects"
            description={weakSubjectDescription}
            badge={weakSubjects.length > 0 ? "Based on your lowest subject averages" : "Complete a CBT mock for insights"}
          />
        </div>

        {/* Post-UTME Referral Progress Card */}
        <ReferralCard userId={userId} username={profile?.username} scope="post_utme" />

        {/* Recent Activity */}
        <div className="rounded-2xl border border-[#D4D2C9] bg-white p-6">
          <h3 className="mb-4 text-base font-bold text-[#181A19]">Recent Activity</h3>
          <div className="space-y-3">
            {results.length > 0 ? (
              results.slice(0, 5).map((result) => (
                <ActivityItem
                  key={result.id}
                  subject="UNIPORT Post-UTME Mock"
                  score={result.score}
                  date={new Date(result.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                  meta={`${result.correct}/${result.total} correct | ${result.pointsEarned}/${result.pointsPossible} points`}
                />
              ))
            ) : (
              <p className="text-sm text-[#5C5C57]">No test history yet. Unlock CBT access and take your first mock.</p>
            )}
          </div>
        </div>

        {/* Support Strip */}
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#D1D9F0] bg-[#EEF2FC] p-6 md:flex-row">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white">
              <Alert02Icon size={20} color="#2F4EA2" />
            </span>
            <div>
              <p className="text-sm font-bold text-[#181A19]">Need help with UNIPORT Post-UTME?</p>
              <p className="text-sm text-[#5C5C57]">Talk to the Campus Guide team on WhatsApp.</p>
            </div>
          </div>
          <a
            href={whatsappLink(whatsappMessages.postUtmeHelp())}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
          >
            Chat on WhatsApp
          </a>
        </div>
      </div>

      {activePayment && (
        <PaymentModal
          paymentType={activePayment}
          userId={userId}
          userEmail={email}
          userName={firstName}
          course={course}
          amount={activePayment === "pdf" ? testConfig.pdfPrice : testConfig.liveTestPrice}
          title={activePayment === "pdf" ? "Unlock UNIPORT Past Questions PDF" : "Unlock UNIPORT Post-UTME CBT"}
          description={
            activePayment === "pdf"
              ? "One-time payment for permanent PDF access (UNIPORT applicants only)"
              : "30-day access to UNIPORT Post-UTME CBT mock exams"
          }
          benefitText={
            activePayment === "pdf"
              ? "Instant access to your course PDF after confirmed payment"
              : "Instant 30-day Post-UTME CBT access after confirmed payment"
          }
          onAccessGranted={handleAccessGranted}
          onClose={() => setActivePayment(null)}
        />
      )}
    </div>
  );
}

export default PostUtmeHub;

function HubCard({
  icon,
  title,
  description,
  linkText,
  badge,
  isPrimary = false,
  isClickable = false,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  linkText?: string;
  badge?: string;
  isPrimary?: boolean;
  isClickable?: boolean;
}) {
  return (
    <div
      className={`h-full rounded-2xl border bg-white p-6 flex flex-col justify-between transition-colors ${
        isClickable ? "hover:border-[#2F4EA2]" : ""
      } ${isPrimary ? "border-[#2F4EA2]" : "border-[#D4D2C9]"}`}
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="w-11 h-11 rounded-xl bg-[#EEF2FC] flex items-center justify-center shrink-0">{icon}</div>
          {badge && (
            <span className="rounded-full px-2.5 py-1 text-xs font-semibold bg-[#EEF2FC] text-[#2F4EA2]">
              {badge}
            </span>
          )}
        </div>
        <h3 className="mb-1.5 text-base font-bold text-[#181A19]">{title}</h3>
        <p className="text-sm text-[#5C5C57] leading-relaxed">{description}</p>
      </div>
      {linkText && (
        <div className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#2F4EA2] hover:bg-[#243E85] px-4 py-2.5 text-xs font-semibold text-white transition-colors self-start">
          {linkText}
        </div>
      )}
    </div>
  );
}

function ActivityItem({ subject, score, date, meta }: { subject: string; score: number; date: string; meta: string }) {
  return (
    <div className="flex items-center justify-between border-b border-[#E6E4DC] py-3 last:border-0">
      <div>
        <p className="text-sm font-semibold text-[#181A19]">{subject}</p>
        <p className="text-xs text-[#5C5C57]">{date}</p>
        <p className="text-xs text-[#5C5C57]">{meta}</p>
      </div>
      <div
        className={`rounded-xl px-3.5 py-1.5 text-sm font-bold tabular-nums ${
          score >= 70
            ? "bg-emerald-50 text-emerald-700"
            : score >= 50
            ? "bg-[#EEF2FC] text-[#2F4EA2]"
            : "bg-red-50 text-red-700"
        }`}
      >
        {score}%
      </div>
    </div>
  );
}
