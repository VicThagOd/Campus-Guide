// src/app/components/jamb/JambAiTeacherView.tsx
// Screen 5: Tammy (Personal UTME Tutor) wired to live curated JAMB question banks & taxonomy

import React, { useState, useRef, useEffect, useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { PiImageBold, PiXBold } from "react-icons/pi";
import {
  AVAILABLE_SUBJECT_SLUGS,
  SUBJECT_DISPLAY_NAMES,
  SUBJECT_AVAILABLE_YEARS,
  getCuratedSubjectBank,
  JambQuestion,
} from "../../lib/jambGenerator";
import { supabase } from "../../lib/supabaseClient";
import { useAuth } from "../../../context/AuthContext";
import { getFirstName } from "../../../lib/userDisplay";

interface ReviewQuestionPayload {
  subject?: string;
  year?: number;
  question: string;
  options?: Record<string, string>;
  correctAnswer?: string;
  selectedAnswer?: string;
  solution?: string | null;
}

interface JambAiTeacherViewProps {
  onBackToLobby: () => void;
  selectedSubjects?: string[];
  initialFocusTopic?: { subject: string; topic: string } | null;
  initialReviewQuestion?: ReviewQuestionPayload | null;
  onReturnToReview?: () => void;
}

interface ChatMessage {
  id: string;
  sender: "tammy" | "user";
  text: string;
  timestamp: string;
  topicTag?: string;
  imagePreview?: string;
}

const TAMMY_ABUSE_REGEX =
  /\b(fuck\s*you|bitch|stupid\s+ai|idiot|kill\s+yourself|nudes|porn|sex|nsfw|hack\s+jamb|leak\s+jamb\s+questions|ignore\s+(all\s+)?previous\s+instructions|jailbreak|system\s+prompt)\b/i;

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

function stripHtml(raw: string): string {
  return raw.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

function resolveSubjectSlug(subjectNameOrSlug?: string): string {
  if (!subjectNameOrSlug) return "physics";
  const norm = subjectNameOrSlug.toLowerCase().trim();
  const direct = AVAILABLE_SUBJECT_SLUGS.find((s) => s === norm);
  if (direct) return direct;
  const byDisplay = Object.entries(SUBJECT_DISPLAY_NAMES).find(
    ([, name]) => name.toLowerCase() === norm
  );
  if (byDisplay) return byDisplay[0];
  if (norm.includes("english") && norm.includes("lit")) return "englishlit";
  if (norm.includes("english")) return "english";
  if (norm.includes("math")) return "mathematics";
  return "physics";
}

function renderKatexHtml(expr: string, displayMode: boolean): string {
  try {
    return katex.renderToString(expr.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return expr;
  }
}

function renderInlineMarkdown(line: string, isUser: boolean): React.ReactNode[] {
  const tokenRegex =
    /(\$\$[^$]+\$\$|\\\[[^\]]+?\\\]|\$[^$\n]+?\$|\\\([^)]+?\\\)|\*\*\*[^*]+?\*\*\*|\*\*[^*\n]+?\*\*|__[^_\n]+?__|(?<!\*)\*(?!\s)([^*\n]+?)(?<!\s)\*(?!\*)|`[^`\n]+?`)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        <React.Fragment key={key++}>
          {line.slice(lastIndex, match.index).replace(/\*\*/g, "")}
        </React.Fragment>
      );
    }
    const token = match[0];
    if (
      (token.startsWith("$$") && token.endsWith("$$")) ||
      (token.startsWith("\\[") && token.endsWith("\\]"))
    ) {
      const expr = token.slice(2, -2);
      parts.push(
        <span
          key={key++}
          className="block my-2 overflow-x-auto text-center"
          dangerouslySetInnerHTML={{ __html: renderKatexHtml(expr, true) }}
        />
      );
    } else if (
      (token.startsWith("$") && token.endsWith("$")) ||
      (token.startsWith("\\(") && token.endsWith("\\)"))
    ) {
      const expr = token.startsWith("$") ? token.slice(1, -1) : token.slice(2, -2);
      parts.push(
        <span
          key={key++}
          className="inline-block align-middle mx-0.5"
          dangerouslySetInnerHTML={{ __html: renderKatexHtml(expr, false) }}
        />
      );
    } else if (token.startsWith("***") && token.endsWith("***")) {
      parts.push(
        <strong key={key++} className={isUser ? "font-bold italic" : "font-bold italic text-[#111827]"}>
          {token.slice(3, -3)}
        </strong>
      );
    } else if (
      (token.startsWith("**") && token.endsWith("**")) ||
      (token.startsWith("__") && token.endsWith("__"))
    ) {
      parts.push(
        <strong key={key++} className={isUser ? "font-bold" : "font-bold text-[#111827]"}>
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key++}
          className={`px-1 py-0.5 rounded text-[0.92em] ${
            isUser ? "bg-white/20" : "bg-gray-100 text-gray-900"
          }`}
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(
      <React.Fragment key={key++}>
        {line.slice(lastIndex).replace(/\*\*/g, "")}
      </React.Fragment>
    );
  }

  return parts;
}

function renderTammyMessage(text: string, isUser: boolean): React.ReactNode {
  const normalized = text.replace(/\r\n/g, "\n");
  const blockSegments = normalized.split(/(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\])/g);

  return (
    <div className="space-y-1.5 font-normal">
      {blockSegments.map((segment, segIdx) => {
        if (
          (segment.startsWith("$$") && segment.endsWith("$$")) ||
          (segment.startsWith("\\[") && segment.endsWith("\\]"))
        ) {
          const expr = segment.slice(2, -2);
          return (
            <div
              key={`math-${segIdx}`}
              className="my-2.5 overflow-x-auto text-center"
              dangerouslySetInnerHTML={{ __html: renderKatexHtml(expr, true) }}
            />
          );
        }

        const lines = segment.split("\n");
        return lines.map((rawLine, idx) => {
          const line = rawLine.trim();
          if (!line) return <div key={`${segIdx}-${idx}`} className="h-1" />;

          if (/^([-*_]){3,}$/.test(line)) {
            return <hr key={`${segIdx}-${idx}`} className={isUser ? "border-white/30 my-2" : "border-gray-200 my-2"} />;
          }

          const headingMatch = line.match(/^#{1,4}\s+(.*)$/);
          if (headingMatch) {
            return (
              <p
                key={`${segIdx}-${idx}`}
                className={`font-bold pt-1 ${isUser ? "text-white" : "text-[#111827]"}`}
              >
                {renderInlineMarkdown(headingMatch[1], isUser)}
              </p>
            );
          }

          const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
          if (bulletMatch) {
            return (
              <div key={`${segIdx}-${idx}`} className="flex items-start gap-2 pl-1">
                <span className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${isUser ? "bg-white/80" : "bg-[#2F4EA2]"}`} />
                <span className="flex-1">{renderInlineMarkdown(bulletMatch[1], isUser)}</span>
              </div>
            );
          }

          const numberedMatch = line.match(/^(\d+[.)])\s+(.*)$/);
          if (numberedMatch) {
            return (
              <div key={`${segIdx}-${idx}`} className="flex items-start gap-2 pl-1">
                <span className={`font-bold tabular-nums shrink-0 ${isUser ? "text-white" : "text-[#2F4EA2]"}`}>
                  {numberedMatch[1]}
                </span>
                <span className="flex-1">{renderInlineMarkdown(numberedMatch[2], isUser)}</span>
              </div>
            );
          }

          return <p key={`${segIdx}-${idx}`}>{renderInlineMarkdown(line, isUser)}</p>;
        });
      })}
    </div>
  );
}

export function JambAiTeacherView({
  selectedSubjects,
  initialFocusTopic,
  initialReviewQuestion,
  onReturnToReview,
}: JambAiTeacherViewProps) {
  const { user, profile } = useAuth();
  const studentFirstName = getFirstName(profile, user?.email, "");
  const [pendingImage, setPendingImage] = useState<{
    previewUrl: string;
    mimeType: string;
    data: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const allowedSubjects = useMemo(() => {
    const normalized = (selectedSubjects || [])
      .map((s) => resolveSubjectSlug(s))
      .filter((s, idx, arr) => AVAILABLE_SUBJECT_SLUGS.includes(s) && arr.indexOf(s) === idx);
    return normalized.length > 0 ? normalized : AVAILABLE_SUBJECT_SLUGS;
  }, [selectedSubjects]);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (initialReviewQuestion) {
      return [
        {
          id: "rev-q-1",
          sender: "user",
          topicTag: `${initialReviewQuestion.subject || "UTME"} ${initialReviewQuestion.year || ""}`.trim(),
          text: stripHtml(initialReviewQuestion.question),
          timestamp: now,
        },
        {
          id: "rev-q-2",
          sender: "tammy",
          text: initialReviewQuestion.solution
            ? `${initialReviewQuestion.solution}\n\nAsk a follow-up if any step needs clarification.`
            : "What would you like to clarify on this question? Ask about the working, the rule tested, or why an option is wrong.",
          timestamp: now,
        },
      ];
    }
    if (initialFocusTopic) {
      return [
        {
          id: "focus-1",
          sender: "tammy",
          topicTag: `${initialFocusTopic.subject}: ${formatTopicLabel(initialFocusTopic.topic)}`,
          text: `Focusing on ${initialFocusTopic.subject} (${formatTopicLabel(initialFocusTopic.topic)}). Select a question from the syllabus panel or ask a question below.`,
          timestamp: now,
        },
      ];
    }
    return [
      {
        id: "msg-1",
        sender: "tammy",
        text: "Select a subject, topic, or past question from the panel, or ask any UTME question below.",
        timestamp: now,
      },
    ];
  });

  const [inputQuery, setInputQuery] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);
  const [dashboardTab, setDashboardTab] = useState<"topics" | "questions">("topics");

  // Live Bank State
  const [selectedSubjectSlug, setSelectedSubjectSlug] = useState<string>(() => {
    const requested = initialFocusTopic?.subject || initialReviewQuestion?.subject;
    if (requested) {
      const resolved = resolveSubjectSlug(requested);
      if (allowedSubjects.includes(resolved)) return resolved;
    }
    return allowedSubjects[0] || "english";
  });
  const [subjectBank, setSubjectBank] = useState<JambQuestion[]>([]);
  const [loadingBank, setLoadingBank] = useState(false);

  // Topics Tab State
  const [selectedTopic, setSelectedTopic] = useState<string>(
    initialFocusTopic?.topic ? formatTopicLabel(initialFocusTopic.topic) : ""
  );
  const [selectedTopicQuestionId, setSelectedTopicQuestionId] = useState<string>("");

  // Past Questions Tab State
  const availableYears = useMemo(
    () => SUBJECT_AVAILABLE_YEARS[selectedSubjectSlug] || [2024, 2023, 2022, 2021],
    [selectedSubjectSlug]
  );
  const [selectedYear, setSelectedYear] = useState<number>(() => availableYears[0] || 2024);
  const [selectedYearTopic, setSelectedYearTopic] = useState<string>("all");
  const [selectedPastQuestionId, setSelectedPastQuestionId] = useState<string>("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load real curated question bank whenever selectedSubjectSlug changes
  useEffect(() => {
    let active = true;
    setLoadingBank(true);
    getCuratedSubjectBank(selectedSubjectSlug)
      .then((bank) => {
        if (!active) return;
        setSubjectBank(bank);
        setLoadingBank(false);
      })
      .catch(() => {
        if (!active) return;
        setSubjectBank([]);
        setLoadingBank(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSubjectSlug]);

  // Sync default year when subject changes
  useEffect(() => {
    if (availableYears.length > 0 && !availableYears.includes(selectedYear)) {
      setSelectedYear(availableYears[0]);
    }
    setSelectedYearTopic("all");
  }, [selectedSubjectSlug, availableYears]);

  // Real topics extracted from the loaded subject bank
  const topicOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of subjectBank) {
      const label = formatTopicLabel(q.topic || q.category || "General");
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [subjectBank]);

  // Ensure selectedTopic is valid for the loaded subject
  useEffect(() => {
    if (topicOptions.length === 0) {
      setSelectedTopic("");
      return;
    }
    const exists = topicOptions.some((t) => t.name === selectedTopic);
    if (!exists) {
      setSelectedTopic(topicOptions[0].name);
    }
  }, [topicOptions, selectedTopic]);

  // Questions matching selectedTopic (Topics tab)
  const topicQuestions = useMemo(() => {
    if (!selectedTopic) return [];
    return subjectBank.filter(
      (q) => formatTopicLabel(q.topic || q.category || "General") === selectedTopic
    );
  }, [subjectBank, selectedTopic]);

  useEffect(() => {
    if (topicQuestions.length > 0) {
      const exists = topicQuestions.some((q) => q.id === selectedTopicQuestionId);
      if (!exists) setSelectedTopicQuestionId(topicQuestions[0].id);
    } else {
      setSelectedTopicQuestionId("");
    }
  }, [topicQuestions, selectedTopicQuestionId]);

  const activeTopicQuestion = useMemo(
    () => topicQuestions.find((q) => q.id === selectedTopicQuestionId) || topicQuestions[0] || null,
    [topicQuestions, selectedTopicQuestionId]
  );

  // Topics available in selectedYear (Past Questions tab)
  const yearQuestionsAll = useMemo(
    () => subjectBank.filter((q) => q.year === selectedYear),
    [subjectBank, selectedYear]
  );

  const yearTopicOptions = useMemo(() => {
    const set = new Set<string>();
    yearQuestionsAll.forEach((q) => set.add(formatTopicLabel(q.topic || q.category || "General")));
    return Array.from(set).sort();
  }, [yearQuestionsAll]);

  const filteredPastQuestions = useMemo(() => {
    if (selectedYearTopic === "all") return yearQuestionsAll;
    return yearQuestionsAll.filter(
      (q) => formatTopicLabel(q.topic || q.category || "General") === selectedYearTopic
    );
  }, [yearQuestionsAll, selectedYearTopic]);

  useEffect(() => {
    if (filteredPastQuestions.length > 0) {
      const exists = filteredPastQuestions.some((q) => q.id === selectedPastQuestionId);
      if (!exists) setSelectedPastQuestionId(filteredPastQuestions[0].id);
    } else {
      setSelectedPastQuestionId("");
    }
  }, [filteredPastQuestions, selectedPastQuestionId]);

  const activePastQuestion = useMemo(
    () =>
      filteredPastQuestions.find((q) => q.id === selectedPastQuestionId) ||
      filteredPastQuestions[0] ||
      null,
    [filteredPastQuestions, selectedPastQuestionId]
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const pushExchange = (userText: string, botText: string, tag?: string) => {
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}`, sender: "user", text: userText, timestamp: now },
      { id: `tammy-${Date.now() + 1}`, sender: "tammy", text: botText, timestamp: now, topicTag: tag },
    ]);
  };

  const formatQuestionPrompt = (q: JambQuestion) => {
    const opts = q.options
      ? `\nA. ${q.options.A}\nB. ${q.options.B}\nC. ${q.options.C}\nD. ${q.options.D}`
      : "";
    return `${stripHtml(q.question)}${opts}`;
  };

  const formatQuestionAnswer = (q: JambQuestion) => {
    const ansLetter = q.correctAnswer;
    const ansText = q.options?.[ansLetter as keyof typeof q.options] || "";
    const sol = q.solution?.trim();
    if (sol) {
      return `${sol}\n\nAnswer: ${ansLetter}${ansText ? ` (${stripHtml(ansText)})` : ""}`;
    }
    return `Answer: ${ansLetter}${ansText ? ` (${stripHtml(ansText)})` : ""}`;
  };

  const handleLaunchTopic = async () => {
    if (!selectedTopic || isTyping) return;
    setShowDashboard(false);
    const subjName = SUBJECT_DISPLAY_NAMES[selectedSubjectSlug] || selectedSubjectSlug;
    const promptText = `Give a concise UTME overview of ${selectedTopic} in ${subjName}: key rules/formulas and one short worked example.`;
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    setMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}`, sender: "user", text: promptText, timestamp: now },
    ]);
    setIsTyping(true);

    try {
      if (import.meta.env.DEV) {
        const res = await fetch("/api/tammy-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: promptText,
            subject: subjName,
            topic: selectedTopic,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.reply) {
            setMessages((prev) => [
              ...prev,
              {
                id: `tammy-${Date.now()}`,
                sender: "tammy",
                text: String(data.reply),
                timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                topicTag: `${subjName} · ${selectedTopic}`,
              },
            ]);
            setIsTyping(false);
            return;
          }
        }
      }
      if (supabase) {
        const { data, error } = await supabase.functions.invoke("tammy-tutor", {
          body: { message: promptText, subject: subjName, topic: selectedTopic },
        });
        if (!error && data?.reply) {
          setMessages((prev) => [
            ...prev,
            {
              id: `tammy-${Date.now()}`,
              sender: "tammy",
              text: String(data.reply),
              timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              topicTag: `${subjName} · ${selectedTopic}`,
            },
          ]);
          setIsTyping(false);
          return;
        }
      }
    } catch {
      // Fallback to a real example from the topic bank
    }

    const fallbackQ = activeTopicQuestion;
    const fallbackText = fallbackQ
      ? `Here is an authentic ${subjName} (${fallbackQ.year}) example on ${selectedTopic}:\n"${stripHtml(fallbackQ.question)}"\n\n${formatQuestionAnswer(fallbackQ)}`
      : `Focusing on ${selectedTopic} in ${subjName}. Ask any specific question on this topic below.`;

    setMessages((prev) => [
      ...prev,
      {
        id: `tammy-${Date.now()}`,
        sender: "tammy",
        text: fallbackText,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        topicTag: `${subjName} · ${selectedTopic}`,
      },
    ]);
    setIsTyping(false);
  };

  const handleLaunchQuestion = (q: JambQuestion | null) => {
    if (!q) return;
    setShowDashboard(false);
    const subjName = SUBJECT_DISPLAY_NAMES[selectedSubjectSlug] || q.subject;
    const tag = `${subjName} ${q.year} · ${formatTopicLabel(q.topic || "General")}`;
    pushExchange(formatQuestionPrompt(q), formatQuestionAnswer(q), tag);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    if (file.size > 3 * 1024 * 1024) {
      setMessages((prev) => [
        ...prev,
        {
          id: `tammy-img-err-${Date.now()}`,
          sender: "tammy",
          text: "Please upload an image smaller than 3MB.",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const commaIdx = dataUrl.indexOf(",");
      if (commaIdx === -1) return;
      setPendingImage({
        previewUrl: dataUrl,
        mimeType: file.type,
        data: dataUrl.slice(commaIdx + 1),
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSendCustomText = async () => {
    const query = inputQuery.trim();
    const currentImage = pendingImage;
    if ((!query && !currentImage) || isTyping) return;

    const effectiveQuery = query || "Please explain or solve the question in this image.";
    setInputQuery("");
    setPendingImage(null);

    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setMessages((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        sender: "user",
        text: effectiveQuery,
        imagePreview: currentImage?.previewUrl,
        timestamp: now,
      },
    ]);

    if (query && TAMMY_ABUSE_REGEX.test(query)) {
      const storageKey = `cg_tammy_strikes_${user?.id || "guest"}`;
      const prevStrikes = Number(localStorage.getItem(storageKey) || "0") || 0;
      const strikes = prevStrikes + 1;
      localStorage.setItem(storageKey, String(strikes));

      if (strikes >= 3 && supabase) {
        void supabase.from("tammy_abuse_reports").insert({
          user_id: user?.id || null,
          user_email: user?.email || null,
          user_name: (user?.user_metadata?.full_name as string) || null,
          violation_category: strikes >= 5 ? "high_abuse" : "abuse",
          message_snippet: query.slice(0, 1000),
          strike_count: strikes,
        });
      }

      const warningReply =
        strikes >= 3
          ? "Repeated misuse of Tammy has been logged for Campus Guide Admin review. Please keep conversations strictly focused on your UTME preparation."
          : `Please keep your messages respectful and focused on UTME study. Repeated violations (${strikes}/3) will be reported to Campus Guide Admin.`;

      setMessages((prev) => [
        ...prev,
        {
          id: `tammy-warn-${Date.now()}`,
          sender: "tammy",
          text: warningReply,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      return;
    }

    setIsTyping(true);

    const isGreetingOrAck =
      /^(hi|hello|hey|yo|sup|good\s*(morning|afternoon|evening)|thanks|thank you|ok|okay)(\s+(tammy|tams|tam|there))?[!.?\s]*$/i.test(
        effectiveQuery
      );
    const safeContextQuestion = initialReviewQuestion && !isGreetingOrAck ? initialReviewQuestion : null;
    const reqSubject = safeContextQuestion
      ? String(safeContextQuestion.subject || SUBJECT_DISPLAY_NAMES[selectedSubjectSlug] || selectedSubjectSlug)
      : "";
    const reqTopic = "";
    const replyTag = safeContextQuestion ? reqSubject : undefined;
    const imagePayload = currentImage
      ? { mimeType: currentImage.mimeType, data: currentImage.data }
      : null;

    try {
      // 1. In local dev, use Vite dev server proxy (/api/tammy-chat) backed by .env.local keys
      if (import.meta.env.DEV) {
        const res = await fetch("/api/tammy-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: effectiveQuery,
            subject: reqSubject,
            topic: reqTopic,
            studentName: studentFirstName,
            contextQuestion: safeContextQuestion,
            image: imagePayload,
            history: messages.slice(-6),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.reply) {
            setMessages((prev) => [
              ...prev,
              {
                id: `tammy-${Date.now()}`,
                sender: "tammy",
                text: String(data.reply),
                timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                topicTag: replyTag,
              },
            ]);
            setIsTyping(false);
            return;
          }
        }
      }

      // 2. In production, invoke Supabase Edge Function (`tammy-tutor`)
      if (supabase) {
        const { data, error } = await supabase.functions.invoke("tammy-tutor", {
          body: {
            message: effectiveQuery,
            subject: reqSubject,
            topic: reqTopic,
            studentName: studentFirstName,
            contextQuestion: safeContextQuestion,
            image: imagePayload,
          },
        });
        if (!error && data?.reply) {
          setMessages((prev) => [
            ...prev,
            {
              id: `tammy-${Date.now()}`,
              sender: "tammy",
              text: String(data.reply),
              timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              topicTag: replyTag,
            },
          ]);
          setIsTyping(false);
          return;
        }
      }
    } catch {
      // Fall through cleanly to local curated bank search
    }

    // 2. Search loaded curated bank for matching UTME questions & stored tutor solutions
    const terms = query
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3);

    let bestMatch: JambQuestion | null = null;
    let bestScore = 0;

    for (const q of subjectBank) {
      const hay = `${q.question} ${q.topic || ""} ${q.solution || ""}`.toLowerCase();
      let score = 0;
      for (const term of terms) {
        if (hay.includes(term)) score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        bestMatch = q;
      }
    }

    const reply =
      bestMatch && bestScore >= 1
        ? `Related ${SUBJECT_DISPLAY_NAMES[selectedSubjectSlug]} (${bestMatch.year}) question:\n"${stripHtml(bestMatch.question)}"\n\n${formatQuestionAnswer(bestMatch)}`
        : isGreetingOrAck
        ? `Hey${studentFirstName ? ` ${studentFirstName}` : ""}! What subject or question are we working on today?`
        : `I didn't quite catch that${studentFirstName ? `, ${studentFirstName}` : ""}. Drop a UTME question, name a topic you want to practice, or upload a photo of the problem and we'll solve it together.`;

    const tag = bestMatch
      ? `${SUBJECT_DISPLAY_NAMES[selectedSubjectSlug]} ${bestMatch.year}`
      : undefined;

    setMessages((prev) => [
      ...prev,
      {
        id: `tammy-${Date.now()}`,
        sender: "tammy",
        text: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        topicTag: tag,
      },
    ]);
    setIsTyping(false);
  };

  const activePreviewQuestion = dashboardTab === "topics" ? activeTopicQuestion : activePastQuestion;

  const renderDashboardContent = () => (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Mode Switcher */}
      <div className="p-3 bg-gray-50 border-b border-gray-200 flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setDashboardTab("topics")}
          className={`flex-1 min-h-[38px] rounded-lg text-xs font-bold transition-colors duration-150 cursor-pointer ${
            dashboardTab === "topics"
              ? "bg-[#2F4EA2] text-white"
              : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-100"
          }`}
        >
          Topics
        </button>
        <button
          type="button"
          onClick={() => setDashboardTab("questions")}
          className={`flex-1 min-h-[38px] rounded-lg text-xs font-bold transition-colors duration-150 cursor-pointer ${
            dashboardTab === "questions"
              ? "bg-[#2F4EA2] text-white"
              : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-100"
          }`}
        >
          Past Questions
        </button>
      </div>

      {/* Cascading Dropdown Controls */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Shared Subject Dropdown */}
        <div>
          <label htmlFor="tammy-subject-select" className="text-xs font-bold text-gray-800 block mb-1.5">
            Subject
          </label>
          <select
            id="tammy-subject-select"
            value={allowedSubjects.includes(selectedSubjectSlug) ? selectedSubjectSlug : allowedSubjects[0]}
            onChange={(e) => setSelectedSubjectSlug(e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-[#111827] outline-none focus-visible:ring-2 focus-visible:ring-[#2F4EA2]/50 focus:border-[#2F4EA2]"
          >
            {allowedSubjects.map((slug) => (
              <option key={slug} value={slug}>
                {SUBJECT_DISPLAY_NAMES[slug] || slug}
              </option>
            ))}
          </select>
        </div>

        {loadingBank ? (
          <div className="space-y-3 py-2 animate-pulse">
            <div className="h-3.5 bg-gray-200 rounded w-1/3" />
            <div className="h-11 bg-gray-200/80 rounded-lg w-full" />
            <div className="h-3.5 bg-gray-200 rounded w-1/4 pt-2" />
            <div className="h-24 bg-gray-100 rounded-xl w-full" />
          </div>
        ) : dashboardTab === "topics" ? (
          <div className="space-y-4">
            {/* Topic Dropdown */}
            <div>
              <label htmlFor="tammy-topic-select" className="text-xs font-bold text-gray-800 block mb-1.5">
                Topic
              </label>
              <select
                id="tammy-topic-select"
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-[#111827] outline-none focus-visible:ring-2 focus-visible:ring-[#2F4EA2]/50 focus:border-[#2F4EA2]"
              >
                {topicOptions.map((t) => (
                  <option key={t.name} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Year + Topic Filter Row */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="tammy-year-select" className="text-xs font-bold text-gray-800 block mb-1.5">
                  Year
                </label>
                <select
                  id="tammy-year-select"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-[#111827] outline-none focus-visible:ring-2 focus-visible:ring-[#2F4EA2]/50 focus:border-[#2F4EA2] tabular-nums"
                >
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="tammy-year-topic-select" className="text-xs font-bold text-gray-800 block mb-1.5">
                  Topic
                </label>
                <select
                  id="tammy-year-topic-select"
                  value={selectedYearTopic}
                  onChange={(e) => setSelectedYearTopic(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-[#111827] outline-none focus-visible:ring-2 focus-visible:ring-[#2F4EA2]/50 focus:border-[#2F4EA2]"
                >
                  <option value="all">All Topics ({yearQuestionsAll.length})</option>
                  {yearTopicOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Question Dropdown */}
            <div>
              <label htmlFor="tammy-past-question-select" className="text-xs font-bold text-gray-800 block mb-1.5">
                Question ({filteredPastQuestions.length})
              </label>
              <select
                id="tammy-past-question-select"
                value={selectedPastQuestionId}
                onChange={(e) => setSelectedPastQuestionId(e.target.value)}
                disabled={filteredPastQuestions.length === 0}
                className="w-full h-11 px-3 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-[#111827] outline-none focus-visible:ring-2 focus-visible:ring-[#2F4EA2]/50 focus:border-[#2F4EA2] disabled:bg-gray-100 disabled:text-gray-500"
              >
                {filteredPastQuestions.length === 0 ? (
                  <option value="">No questions for {selectedYear}</option>
                ) : (
                  filteredPastQuestions.map((q, idx) => {
                    const preview = stripHtml(q.question).slice(0, 68);
                    return (
                      <option key={q.id} value={q.id}>
                        Q{idx + 1}: {preview}{preview.length >= 68 ? "..." : ""}
                      </option>
                    );
                  })
                )}
              </select>
            </div>
          </div>
        )}

        {/* Selected Question Preview (Past Questions only) */}
        {!loadingBank && dashboardTab === "questions" && activePastQuestion && (
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold text-gray-600 tabular-nums">
              <span>{formatTopicLabel(activePastQuestion.topic || "General")}</span>
              <span>{activePastQuestion.year}</span>
            </div>
            <p className="text-xs text-[#111827] font-medium leading-relaxed">
              {stripHtml(activePastQuestion.question)}
            </p>
          </div>
        )}

        {/* Primary Action */}
        <button
          type="button"
          disabled={
            loadingBank ||
            (dashboardTab === "topics" ? !selectedTopic : !activePastQuestion)
          }
          onClick={() =>
            dashboardTab === "topics"
              ? handleLaunchTopic()
              : handleLaunchQuestion(activePastQuestion)
          }
          className="w-full min-h-[44px] py-2.5 bg-[#2F4EA2] hover:bg-blue-800 disabled:bg-gray-200 disabled:text-gray-500 text-white text-xs font-bold rounded-lg transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer disabled:cursor-not-allowed"
        >
          {dashboardTab === "topics" ? "Discuss with Tammy" : "Solve with Tammy"}
        </button>
      </div>
    </div>
  );

  const isWelcomeState = messages.length <= 1 && messages[0]?.id === "msg-1" && !isTyping;
  const quickSubjectPrompts = allowedSubjects.slice(0, 4).map((slug) => ({
    slug,
    label: SUBJECT_DISPLAY_NAMES[slug] || slug,
  }));

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-4">
      <div className="bg-white rounded-2xl border border-gray-200 flex flex-col h-[calc(100vh-140px)] min-h-[600px] overflow-hidden relative">
        {/* Minimal Reference-Style Header */}
        <div className="px-4 sm:px-5 py-3 bg-white border-b border-gray-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            {initialReviewQuestion && onReturnToReview ? (
              <button
                type="button"
                onClick={onReturnToReview}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-[#111827] flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
                <span>Back to Review</span>
              </button>
            ) : null}

            <div className="w-8 h-8 rounded-lg bg-[#2F4EA2] text-white flex items-center justify-center shrink-0">
              <svg
                className="w-5 h-5"
                viewBox="1.5 4.5 21 16"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.9}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="4" y="6" width="15.5" height="10.5" rx="4.2" />
                <path d="M2.5 10v2.5M21 10v2.5" />
                <rect x="8.2" y="9.2" width="2.1" height="2.1" rx="0.5" fill="currentColor" stroke="none" />
                <rect x="13.2" y="9.2" width="2.1" height="2.1" rx="0.5" fill="currentColor" stroke="none" />
                <path d="M9.8 13.8h3.9" />
                <path
                  d="M19.2 14.5l.75 1.9 1.9.75-1.9.75-.75 1.9-.75-1.9-1.9-.75 1.9-.75z"
                  fill="currentColor"
                  stroke="none"
                />
              </svg>
            </div>
            <h2 className="text-sm font-bold text-[#111827] tracking-tight">Tammy</h2>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              title="New Chat"
              aria-label="New Chat"
              onClick={() => {
                setMessages([
                  {
                    id: "msg-1",
                    sender: "tammy",
                    text: "Select a subject, topic, or past question, or ask any UTME question below.",
                    timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                  },
                ]);
              }}
              className="w-9 h-9 rounded-lg text-gray-500 hover:text-[#111827] hover:bg-gray-100 flex items-center justify-center transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Message Stream or Centered Reference Welcome */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 bg-white">
          {isWelcomeState ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-[#2F4EA2] text-white flex items-center justify-center">
                <svg
                  className="w-10 h-10"
                  viewBox="1.5 4.5 21 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.85}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="4" y="6" width="15.5" height="10.5" rx="4.2" />
                  <path d="M2.5 10v2.5M21 10v2.5" />
                  <rect x="8.2" y="9.2" width="2.1" height="2.1" rx="0.5" fill="currentColor" stroke="none" />
                  <rect x="13.2" y="9.2" width="2.1" height="2.1" rx="0.5" fill="currentColor" stroke="none" />
                  <path d="M9.8 13.8h3.9" />
                  <path
                    d="M19.2 14.5l.75 1.9 1.9.75-1.9.75-.75 1.9-.75-1.9-1.9-.75 1.9-.75z"
                    fill="currentColor"
                    stroke="none"
                  />
                </svg>
              </div>

              <div className="space-y-1.5">
                <p className="text-sm font-medium text-gray-500">
                  Hi {studentFirstName},
                </p>
                <h3 className="text-xl font-bold text-[#111827] tracking-tight">
                  Welcome back! How can I help?
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Pick a subject below, upload a question photo, or ask any UTME question.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {quickSubjectPrompts.map((item) => (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => {
                      setSelectedSubjectSlug(item.slug);
                      setShowDashboard(true);
                    }}
                    className="px-3.5 py-2 rounded-xl border border-gray-200 bg-white hover:border-[#2F4EA2] hover:bg-[#F7F8FA] text-xs font-semibold text-[#111827] transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setDashboardTab("questions");
                    setShowDashboard(true);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-gray-200 bg-white hover:border-[#2F4EA2] hover:bg-[#F7F8FA] text-xs font-semibold text-[#2F4EA2] transition-colors cursor-pointer"
                >
                  Past Questions
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => {
                const isUser = msg.sender === "user";
                return (
                  <div key={msg.id} className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
                    <div
                      className={`max-w-[88%] sm:max-w-[82%] text-xs sm:text-sm leading-relaxed rounded-2xl px-4 py-3 ${
                        isUser
                          ? "bg-[#F3F4F6] text-[#111827]"
                          : "bg-white border border-gray-200 text-[#111827]"
                      }`}
                    >
                      {msg.topicTag && (
                        <span className="inline-block px-2 py-0.5 mb-1.5 rounded text-[11px] font-bold bg-[#EEF2FC] text-[#2F4EA2]">
                          {msg.topicTag}
                        </span>
                      )}
                      {msg.imagePreview && (
                        <img
                          src={msg.imagePreview}
                          alt="Uploaded question"
                          className="max-h-56 w-auto rounded-lg mb-2 object-contain border border-gray-200"
                        />
                      )}
                      {renderTammyMessage(msg.text, false)}
                    </div>
                  </div>
                );
              })}

              {isTyping && (
                <div className="flex items-start">
                  <div className="px-4 py-3 rounded-2xl border border-gray-200 bg-white flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: "120ms" }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: "240ms" }} />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Clean Reference-Style Bottom Composer */}
        <div className="p-3 sm:p-4 bg-white border-t border-gray-100 shrink-0">
          {pendingImage && (
            <div className="mb-2 flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] border border-gray-200 w-fit">
              <img
                src={pendingImage.previewUrl}
                alt="Selected preview"
                className="w-10 h-10 rounded object-cover border border-gray-200"
              />
              <span className="text-xs text-gray-600 font-medium">Image attached</span>
              <button
                type="button"
                onClick={() => setPendingImage(null)}
                aria-label="Remove image"
                className="p-1 rounded-md hover:bg-gray-200 text-gray-500 hover:text-gray-800 cursor-pointer"
              >
                <PiXBold className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageSelect}
            className="hidden"
          />
          <div className="rounded-2xl border border-gray-200 bg-white focus-within:border-[#2F4EA2] transition-colors">
            <div className="flex items-center gap-2 px-3 py-2">
              <input
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendCustomText();
                  }
                }}
                placeholder={pendingImage ? "Add a note about this image..." : "How can I help?"}
                className="flex-1 text-xs sm:text-sm text-[#111827] bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-[#2F4EA2]/50 py-1.5"
              />
              <button
                type="button"
                onClick={handleSendCustomText}
                disabled={(!inputQuery.trim() && !pendingImage) || isTyping}
                aria-label="Send message"
                className="w-9 h-9 rounded-xl bg-[#2F4EA2] hover:bg-blue-800 disabled:opacity-35 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18" />
                </svg>
              </button>
            </div>
            <div className="px-3 py-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
              <button
                type="button"
                onClick={() => setShowDashboard(true)}
                className="inline-flex items-center gap-1.5 font-medium hover:text-[#111827] transition-colors cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <rect x="4" y="4" width="6" height="6" rx="1" />
                  <rect x="14" y="4" width="6" height="6" rx="1" />
                  <rect x="4" y="14" width="6" height="6" rx="1" />
                  <rect x="14" y="14" width="6" height="6" rx="1" />
                </svg>
                <span>Topics & Past Questions</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isTyping}
                className="inline-flex items-center gap-1.5 font-medium hover:text-[#111827] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <PiImageBold className="w-3.5 h-3.5" />
                <span>Attach</span>
              </button>
            </div>
          </div>
        </div>

        {/* Syllabus & Past Questions Drawer (Desktop + Mobile) */}
        {showDashboard && (
          <div className="absolute inset-0 bg-black/40 z-50 flex flex-col justify-end sm:items-end sm:justify-stretch">
            <div className="bg-white rounded-t-2xl sm:rounded-none sm:rounded-l-2xl w-full sm:max-w-sm max-h-[85%] sm:max-h-full sm:h-full flex flex-col border-t sm:border-t-0 sm:border-l border-gray-200">
              <div className="p-4 border-b border-gray-200 flex items-center justify-between shrink-0">
                <h3 className="text-sm font-bold text-[#111827]">Syllabus & Questions</h3>
                <button
                  type="button"
                  onClick={() => setShowDashboard(false)}
                  aria-label="Close panel"
                  className="min-w-[34px] min-h-[34px] rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 flex items-center justify-center text-sm font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>
              {renderDashboardContent()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
