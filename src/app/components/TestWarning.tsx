import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alert01Icon, ArrowLeft01Icon, Clock01Icon, DocumentValidationIcon, Shield01Icon } from "hugeicons-react";
import { useAuth } from "../../context/AuthContext";
import { testConfig } from "../lib/appState";
import { fetchUserAccess, isCbtAccessExpired } from "../lib/userAccess";

export function TestWarning() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function verifyPaidAccess() {
      if (!user?.id) {
        navigate("/post-utme");
        return;
      }
      const access = await fetchUserAccess(user.id);
      const paid = !!access?.cbt_access && !isCbtAccessExpired(access?.cbt_expires_at ?? null);
      if (cancelled) return;
      if (!paid) {
        navigate("/post-utme");
        return;
      }
      setAuthorized(true);
    }
    verifyPaidAccess();
    return () => {
      cancelled = true;
    };
  }, [user?.id, navigate]);

  if (!authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F5] p-6">
        <p className="text-sm font-semibold text-[#5C5C57]">Checking Post-UTME access...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#181A19]">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="mb-6">
          <button
            onClick={() => navigate("/post-utme")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4D2C9] bg-white px-4 py-2 text-sm font-semibold text-[#181A19] hover:border-[#2F4EA2] transition-colors cursor-pointer"
          >
            <ArrowLeft01Icon size={14} />
            Back to Post-UTME Hub
          </button>
        </div>

        <div className="rounded-2xl border border-[#D4D2C9] bg-white p-6 sm:p-8">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#2F4EA2] text-white">
              <Alert01Icon size={32} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#181A19]">
              UNIPORT Post-UTME Instructions
            </h1>
            <p className="mt-1 text-sm text-[#5C5C57]">
              For University of Port Harcourt (UNIPORT) applicants only
            </p>
          </div>

          <div className="mb-8 space-y-4">
            <InstructionCard
              icon={<Clock01Icon size={24} color="#2F4EA2" />}
              title="Timed Test"
              description={`You have 30 minutes to complete ${testConfig.totalQuestions} questions. The test auto-submits when the timer runs out.`}
            />
            <InstructionCard
              icon={<Shield01Icon size={24} color="#2F4EA2" />}
              title="Academic Integrity"
              description="An onscreen calculator is provided for calculation subjects (Mathematics, Physics, Chemistry). Do not use external resources."
            />
            <InstructionCard
              icon={<DocumentValidationIcon size={24} color="#2F4EA2" />}
              title="Scoring Format"
              description={`Scored over ${testConfig.totalPoints} points with subject-by-subject breakdown and review after submission.`}
            />
          </div>

          <div className="mb-8 rounded-xl border border-[#E6E4DC] bg-[#FAF9F5] p-5">
            <h3 className="mb-3 text-sm font-bold text-[#181A19]">Before you begin</h3>
            <ul className="space-y-2 text-sm text-[#5C5C57]">
              <li>- Ensure you have a stable internet connection.</li>
              <li>- Do not refresh your browser during the exam.</li>
              <li>- You can jump between questions before submitting.</li>
            </ul>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/post-utme"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-xl border border-[#D4D2C9] bg-white px-7 py-3 text-sm font-semibold text-[#181A19] hover:border-[#2F4EA2] transition-colors"
            >
              Cancel
            </Link>
            <Link
              to="/test"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#2F4EA2] hover:bg-[#243E85] px-7 py-3 text-sm font-semibold text-white transition-colors"
            >
              Start Exam
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function InstructionCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="flex items-start gap-4 rounded-xl border border-[#E6E4DC] bg-[#FAF9F5] p-4">
      <div className="shrink-0 mt-0.5">{icon}</div>
      <div>
        <h3 className="text-sm font-bold text-[#181A19]">{title}</h3>
        <p className="mt-1 text-sm text-[#5C5C57]">{description}</p>
      </div>
    </div>
  );
}
