// src/app/components/jamb/JambScoreShare.tsx
// Full-page Campus Guide Score Graphic for sharing to the WhatsApp Group

import React, { useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  PiArrowLeftBold,
  PiWhatsappLogoBold,
  PiDownloadSimpleBold,
  PiLinkBold,
  PiCheckBold,
} from "react-icons/pi";
import { useAuth } from "../../../context/AuthContext";

// Campus Guide JAMB Community WhatsApp Group invite link
export const CAMPUS_GUIDE_WHATSAPP_GROUP_URL = "https://chat.whatsapp.com/CWhOMZCwTzu2ruLhCI20tn";

interface ShareSubjectItem {
  name: string;
  score: number;
  correct?: number;
  total?: number;
}

interface ShareState {
  course?: string;
  totalScore400?: number;
  maxScore?: number;
  accuracy?: number;
  subjectResults?: ShareSubjectItem[];
  candidateName?: string;
}

export function JambScoreShare() {
  const { profile, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [copied, setCopied] = useState(false);

  const shareData = useMemo(() => {
    const locState = (location.state as ShareState | null) || null;
    let saved: ShareState | null = null;
    try {
      const raw = localStorage.getItem("jamb_last_review");
      if (raw) saved = JSON.parse(raw) as ShareState;
    } catch {}

    const qScore = searchParams.get("score");
    const qMax = searchParams.get("max");
    const qCourse = searchParams.get("course");
    const qName = searchParams.get("name");
    const qAcc = searchParams.get("acc");

    const source = locState || saved;
    const subjects = source?.subjectResults || [];
    const maxScore = qMax
      ? Number(qMax)
      : source?.maxScore ?? Math.max(100, (subjects.length || 4) * 100);
    const score = qScore ? Number(qScore) : source?.totalScore400 ?? 0;
    const course = qCourse || source?.course || "UTME Mock";
    const candidateName =
      qName ||
      source?.candidateName ||
      profile?.name ||
      user?.email?.split("@")[0] ||
      "Campus Guide Candidate";

    let accuracy = qAcc ? Number(qAcc) : source?.accuracy;
    if (typeof accuracy !== "number" && subjects.length > 0) {
      const tot = subjects.reduce((s, x) => s + (x.total || 0), 0);
      const cor = subjects.reduce((s, x) => s + (x.correct || 0), 0);
      accuracy = tot > 0 ? Math.round((cor / tot) * 100) : Math.round((score / maxScore) * 100);
    }

    return {
      score,
      maxScore,
      course,
      candidateName,
      accuracy: typeof accuracy === "number" ? accuracy : Math.round((score / maxScore) * 100),
      subjects,
    };
  }, [location.state, searchParams, profile?.name, user?.email]);

  const shareUrl = useMemo(() => {
    return `${window.location.origin}/`;
  }, []);

  const buildScoreCardCanvas = (): HTMLCanvasElement | null => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#1E3576";
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(72, 72, 936, 936, 36);
    ctx.fill();

    ctx.fillStyle = "#2F4EA2";
    ctx.font = "700 30px system-ui, -apple-system, sans-serif";
    ctx.fillText("CAMPUS GUIDE · JAMB UTME CBT", 136, 170);

    ctx.fillStyle = "#111827";
    ctx.font = "800 54px system-ui, -apple-system, sans-serif";
    ctx.fillText(`I scored ${shareData.score} / ${shareData.maxScore}`, 136, 280);

    ctx.fillStyle = "#374151";
    ctx.font = "600 36px system-ui, -apple-system, sans-serif";
    ctx.fillText("on my Campus Guide UTME mock", 136, 338);

    ctx.fillStyle = "#EEF2FC";
    ctx.beginPath();
    ctx.roundRect(136, 390, 808, 210, 24);
    ctx.fill();

    ctx.fillStyle = "#2F4EA2";
    ctx.font = "800 112px system-ui, -apple-system, sans-serif";
    ctx.fillText(`${shareData.score}`, 184, 526);

    ctx.fillStyle = "#4B5563";
    ctx.font = "700 32px system-ui, -apple-system, sans-serif";
    ctx.fillText(`OVER ${shareData.maxScore}`, 188, 570);

    ctx.fillStyle = "#16A34A";
    ctx.font = "700 40px system-ui, -apple-system, sans-serif";
    ctx.fillText(`${shareData.accuracy}% Accuracy`, 560, 514);

    if (shareData.subjects.length > 0) {
      shareData.subjects.slice(0, 4).forEach((sub, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = 136 + col * 412;
        const y = 640 + row * 72;
        ctx.fillStyle = "#F7F8FA";
        ctx.beginPath();
        ctx.roundRect(x, y, 396, 56, 12);
        ctx.fill();
        ctx.fillStyle = "#111827";
        ctx.font = "600 24px system-ui, -apple-system, sans-serif";
        ctx.fillText(sub.name.slice(0, 18), x + 20, y + 36);
        ctx.fillStyle = "#2F4EA2";
        ctx.font = "800 24px system-ui, -apple-system, sans-serif";
        ctx.fillText(`${sub.score}`, x + 325, y + 36);
      });
    }

    ctx.fillStyle = "#111827";
    ctx.font = "700 30px system-ui, -apple-system, sans-serif";
    ctx.fillText(shareData.candidateName, 136, 845);

    ctx.fillStyle = "#6B7280";
    ctx.font = "600 26px system-ui, -apple-system, sans-serif";
    ctx.fillText(shareData.course, 136, 888);

    ctx.fillStyle = "#2F4EA2";
    ctx.font = "700 24px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      `campusguide.ng · ${new Date().toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}`,
      136,
      952
    );

    return canvas;
  };

  const renderScoreCardFile = async (): Promise<File | null> => {
    const canvas = buildScoreCardCanvas();
    if (!canvas) return null;
    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (!blob) return resolve(null);
        resolve(new File([blob], `campus-guide-score-${shareData.score}.png`, { type: "image/png" }));
      }, "image/png");
    });
  };

  const handleNativeShare = async () => {
    const message = `I scored ${shareData.score} / ${shareData.maxScore} (${shareData.accuracy}% accuracy) on my Campus Guide JAMB mock (${shareData.course})!`;
    const file = await renderScoreCardFile();
    if (file && navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
      try {
        await navigator.share({
          files: [file],
          title: "Campus Guide UTME Mock Score",
          text: message,
        });
        return;
      } catch {
        // user cancelled or browser fell back
      }
    }
    handleDownloadGraphic();
    handleOpenWhatsApp();
  };

  const handleOpenWhatsApp = async () => {
    const message = `I scored ${shareData.score} / ${shareData.maxScore} (${shareData.accuracy}% accuracy) on my Campus Guide JAMB mock (${shareData.course})!`;
    const file = await renderScoreCardFile();
    if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: "Campus Guide UTME Mock Score",
          text: message,
        });
        return;
      } catch {
        // fall through to download + WhatsApp group
      }
    }
    handleDownloadGraphic();
    window.open(
      CAMPUS_GUIDE_WHATSAPP_GROUP_URL || `https://wa.me/?text=${encodeURIComponent(`${message}\n${shareUrl}`)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleDownloadGraphic = () => {
    const canvas = buildScoreCardCanvas();
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `campus-guide-score-${shareData.score}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const todayLabel = new Date().toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-[#162758] text-white flex flex-col justify-between p-4 sm:p-8">
      {/* Top Action Bar */}
      <div className="max-w-3xl w-full mx-auto flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <PiArrowLeftBold className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            {copied ? <PiCheckBold className="w-4 h-4 text-emerald-300" /> : <PiLinkBold className="w-4 h-4" />}
            <span>{copied ? "Copied" : "Copy Link"}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadGraphic}
            className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <PiDownloadSimpleBold className="w-4 h-4" />
            <span>Save Image</span>
          </button>
        </div>
      </div>

      {/* Center Full-Page Campus Guide Graphic Card */}
      <main className="max-w-2xl w-full mx-auto my-8">
        <div className="bg-white text-[#111827] rounded-3xl p-7 sm:p-10 border border-white/20 space-y-7">
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt="Campus Guide"
                width={40}
                height={40}
                className="w-10 h-10 rounded-lg object-contain shrink-0"
              />
              <div>
                <span className="block text-sm font-extrabold text-[#111827]">Campus Guide</span>
                <span className="block text-[11px] font-bold text-[#2F4EA2] uppercase tracking-[0.06em]">
                  JAMB UTME CBT
                </span>
              </div>
            </div>
            <span className="text-xs font-semibold text-gray-500 tabular-nums">{todayLabel}</span>
          </div>

          {/* Required Headline */}
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[#111827] leading-tight tracking-[-0.02em]">
              I scored {shareData.score} today on my mock exam
            </h1>
            <p className="text-sm font-semibold text-gray-600">
              {shareData.candidateName} · {shareData.course}
            </p>
          </div>

          {/* Score Showcase */}
          <div className="grid grid-cols-2 gap-4 p-6 rounded-2xl bg-[#EEF2FC] border border-[#2F4EA2]/15">
            <div>
              <span className="text-xs font-bold text-[#2F4EA2] block">Score</span>
              <div className="text-4xl sm:text-6xl font-extrabold text-[#2F4EA2] tabular-nums leading-none mt-1">
                {shareData.score}
              </div>
              <span className="text-xs font-semibold text-gray-600 mt-1 block">
                Over {shareData.maxScore}
              </span>
            </div>
            <div className="flex flex-col justify-center items-end text-right">
              <span className="text-xs font-bold text-gray-600 block">Accuracy</span>
              <div className="text-3xl sm:text-4xl font-extrabold text-[#16A34A] tabular-nums mt-1">
                {shareData.accuracy}%
              </div>
            </div>
          </div>

          {/* Subject Chips */}
          {shareData.subjects.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {shareData.subjects.map((sub, i) => (
                <div key={i} className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-center">
                  <span className="block text-[11px] font-semibold text-gray-600 truncate">
                    {sub.name}
                  </span>
                  <span className="block text-base font-extrabold text-[#111827] tabular-nums mt-0.5">
                    {sub.score}/100
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Share CTA */}
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="w-full min-h-[52px] rounded-xl bg-[#2F4EA2] hover:bg-blue-800 text-white font-bold text-sm flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
          >
            <span>Share</span>
          </button>
        </div>
      </main>

      <div className="text-center text-xs text-white/70 font-medium">
        campusguide.ng
      </div>
    </div>
  );
}
