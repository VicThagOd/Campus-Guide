import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SEO } from "./SEO";
import { FaqList } from "./FaqList";
import { useAuth } from "../../context/AuthContext";
import "../../styles/landing.css";

const WHATSAPP_URL = "https://wa.me/2348109030024";

const HERO_JOURNEY_TILES = [
  {
    src: "/landing/hero_1_jamb_prep.png",
    alt: "Student studying JAMB past questions",
    label: "JAMB Prep",
    shapeClass: "rounded-full bg-[#EEF2FC] border-[#BFDBFE]",
    objPos: "object-center",
  },
  {
    src: "/landing/hero_2_utme_reg.png",
    alt: "Student completing UTME registration on laptop",
    label: "UTME Registration",
    shapeClass: "rounded-2xl bg-white border-[#D1D9F0]",
    objPos: "object-[50%_35%]",
  },
  {
    src: "/landing/hero_3_utme_exam.png",
    alt: "Candidate writing UTME mock practice",
    label: "UTME Mock Practice",
    shapeClass: "rounded-tl-[64px] rounded-br-[64px] rounded-tr-xl rounded-bl-xl bg-white border-[#D1D9F0]",
    objPos: "object-[50%_30%]",
  },
  {
    src: "/landing/hero_4_school_reg.png",
    alt: "Students doing school registration on campus",
    label: "School Registration",
    shapeClass: "rounded-tr-[64px] rounded-tl-xl rounded-bl-xl rounded-br-xl bg-[#EEF2FC] border-[#BFDBFE]",
    objPos: "object-[50%_65%]",
  },
  {
    src: "/landing/hero_5_accommodation.png",
    alt: "Student browsing accommodation on phone",
    label: "Accommodation",
    shapeClass: "rounded-full bg-[#EEF2FC] border-[#BFDBFE]",
    objPos: "object-[50%_30%]",
  },
  {
    src: "/landing/hero_6_events.png",
    alt: "Orientation freshers concert and QR ticket",
    label: "Campus Events",
    shapeClass: "rounded-2xl bg-white border-[#D1D9F0]",
    objPos: "object-[50%_55%]",
  },
];

const MOCK_BANK = [
  {
    subIdx: 1,
    q: "A body accelerates from rest at 3 m/s² for 4s. Find its velocity.",
    a: "A. 12 m/s",
    b: "B. 7 m/s",
    correct: "a" as const,
  },
  {
    subIdx: 2,
    q: "What is the oxidation number of S in H₂SO₄?",
    a: "A. +4",
    b: "B. +6",
    correct: "b" as const,
  },
  {
    subIdx: 0,
    q: "Choose the option nearest in meaning to 'candid'.",
    a: "A. Frank",
    b: "B. Secret",
    correct: "a" as const,
  },
];

const TAMMY_REPLIES = [
  "v = u + at = 12 m/s",
  "H₂SO₄ -> S = +6",
  "x² - 9 = (x-3)(x+3)",
];

const RADAR_PROFILES: [number, number][][] = [
  [[90, 34], [134, 80], [90, 122], [50, 80]],
  [[90, 26], [140, 80], [90, 132], [44, 80]],
  [[90, 42], [122, 80], [90, 136], [40, 80]],
];

const HOSTEL_LISTINGS = [
  { name: "Choba Self-Con", price: "₦280,000 / yr" },
  { name: "Aluu Lodge", price: "₦240,000 / yr" },
  { name: "Choba Studio", price: "₦310,000 / yr" },
];

const WITH_US_ITEMS = [
  "Timed 180-question UTME mocks tailored to your 4 subjects",
  "Ask Tammy AI or snap any question for step-by-step working",
  "Clear weak-topic breakdown after every session",
  "One account from JAMB through Post-UTME and 100L clearance",
  "Verified hostels in Choba and Aluu plus campus updates",
];

const WITHOUT_US_ITEMS = [
  "Searching through random PDFs with missing answers",
  "Stuck on calculations with nobody to break them down",
  "No idea which topics are pulling down your score",
  "Guessing admission cutoffs and clearance requirements",
  "Relying on unverified hostel agents and forwarded rumors",
];

const FAQS = [
  {
    question: "If I sign up for JAMB now, do I need a new account for Post-UTME or 100L?",
    answer: "No. One account stays with you from JAMB practice through Post-UTME, clearance, and campus life.",
  },
  {
    question: "I am not applying to UNIPORT. Can I still use Campus Guide?",
    answer: "Yes. JAMB mocks, Tammy AI, and analytics work for every candidate across Nigeria. School-specific Post-UTME and hostel hubs are live for UNIPORT and expanding.",
  },
  {
    question: "How do 1-month access codes differ from paying on Flutterwave?",
    answer: "An access code activates 30 days of UTME Pro right away. Paying on Flutterwave lets you cover 1 to 4 months at once from your profile.",
  },
  {
    question: "What happens if my network drops in the middle of a timed mock?",
    answer: "Your answers and timer stay saved in your browser, and loaded subjects stay cached so you can finish your exam without losing progress.",
  },
  {
    question: "How does Tammy handle equations or handwritten textbook questions?",
    answer: "You can type your question or upload a photo directly in chat. Tammy reads the problem and walks through every step clearly.",
  },
  {
    question: "Do the mock exams cover the full JAMB UTME syllabus?",
    answer: "Yes. We tried our best to cover the full official UTME syllabus across all supported subjects so every key topic is represented before exam day.",
  },
];

function CheckSvg({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 10.5l3.5 3.5 7.5-7.5" />
    </svg>
  );
}

function CloseSvg({ className = "w-3 h-3" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="M5 5l10 10M15 5L5 15" />
    </svg>
  );
}

function formatMockTimer(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export function Landing() {
  const { user } = useAuth();
  const rootRef = useRef<HTMLDivElement>(null);

  const signedInTarget = user ? "/dashboard" : "/login";
  const signupState = user ? undefined : { isSignup: true };

  // Card 1: UTME Mock Exams state
  const [mockIdx, setMockIdx] = useState(0);
  const [mockTyped, setMockTyped] = useState(MOCK_BANK[0].q);
  const [mockTyping, setMockTyping] = useState(false);
  const [mockSelected, setMockSelected] = useState<"a" | "b" | null>("a");
  const [mockSeconds, setMockSeconds] = useState(1 * 3600 + 58 * 60 + 14);
  const [mockPlaying, setMockPlaying] = useState(false);
  const mockTimersRef = useRef<{ interval?: number; timeout?: number; settle?: number }>({});

  // Card 2: Single PDF state
  const [pdfProgress, setPdfProgress] = useState(0);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [pdfDone, setPdfDone] = useState(false);
  const [pdfPlaying, setPdfPlaying] = useState(false);
  const pdfTimersRef = useRef<number[]>([]);

  // Card 3: Tammy AI state
  const [tammyBlinking, setTammyBlinking] = useState(false);
  const [tammyStatus, setTammyStatus] = useState("Tammy AI Tutor");
  const [tammyReplyIdx, setTammyReplyIdx] = useState(-1);
  const [tammyShowReply, setTammyShowReply] = useState(false);
  const tammyTimersRef = useRef<number[]>([]);

  // Card 4: Radar state
  const [radarIdx, setRadarIdx] = useState(0);
  const [radarPts, setRadarPts] = useState<[number, number][]>(RADAR_PROFILES[0]);
  const [radarPlaying, setRadarPlaying] = useState(false);
  const radarRafRef = useRef<number | null>(null);
  const radarSettleRef = useRef<number | null>(null);

  // Hostels state
  const [hostelIdx, setHostelIdx] = useState(-1);
  const [hostelPlaying, setHostelPlaying] = useState(false);
  const hostelSettleRef = useRef<number | null>(null);

  // Scroll reveal observer
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    root.querySelectorAll(".landing-reveal, .landing-fan-group").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (mockTimersRef.current.interval) clearInterval(mockTimersRef.current.interval);
      if (mockTimersRef.current.timeout) clearTimeout(mockTimersRef.current.timeout);
      if (mockTimersRef.current.settle) clearTimeout(mockTimersRef.current.settle);
      pdfTimersRef.current.forEach(clearTimeout);
      tammyTimersRef.current.forEach(clearTimeout);
      if (radarRafRef.current) cancelAnimationFrame(radarRafRef.current);
      if (radarSettleRef.current) clearTimeout(radarSettleRef.current);
      if (hostelSettleRef.current) clearTimeout(hostelSettleRef.current);
    };
  }, []);

  const triggerMockCard = () => {
    if (mockTimersRef.current.interval) clearInterval(mockTimersRef.current.interval);
    if (mockTimersRef.current.timeout) clearTimeout(mockTimersRef.current.timeout);
    if (mockTimersRef.current.settle) clearTimeout(mockTimersRef.current.settle);

    const nextIdx = (mockIdx + 1) % MOCK_BANK.length;
    const item = MOCK_BANK[nextIdx];
    setMockIdx(nextIdx);
    setMockSelected(null);
    setMockTyped("");
    setMockTyping(true);
    setMockPlaying(true);

    let charPos = 0;
    let ticks = 0;
    mockTimersRef.current.interval = window.setInterval(() => {
      charPos += 2;
      ticks += 1;
      if (ticks % 12 === 0) {
        setMockSeconds((prev) => Math.max(0, prev - 1));
      }
      if (charPos >= item.q.length) {
        setMockTyped(item.q);
        setMockTyping(false);
        clearInterval(mockTimersRef.current.interval);
        mockTimersRef.current.timeout = window.setTimeout(() => {
          setMockSelected(item.correct);
          mockTimersRef.current.settle = window.setTimeout(() => setMockPlaying(false), 650);
        }, 260);
      } else {
        setMockTyped(item.q.slice(0, charPos));
      }
    }, 26);
  };

  const triggerPdfCard = () => {
    pdfTimersRef.current.forEach(clearTimeout);
    pdfTimersRef.current = [];
    setPdfPlaying(true);
    setPdfDownloading(false);
    setPdfDone(false);
    setPdfProgress(0);

    pdfTimersRef.current.push(
      window.setTimeout(() => {
        setPdfDownloading(true);
        setPdfProgress(100);
        pdfTimersRef.current.push(
          window.setTimeout(() => {
            setPdfDownloading(false);
            setPdfDone(true);
            pdfTimersRef.current.push(
              window.setTimeout(() => setPdfPlaying(false), 450)
            );
          }, 520)
        );
      }, 40)
    );
  };

  const triggerTammyCard = () => {
    tammyTimersRef.current.forEach(clearTimeout);
    tammyTimersRef.current = [];
    setTammyBlinking(false);
    setTammyShowReply(false);
    setTammyStatus("Tammy is solving...");

    const nextReply = (tammyReplyIdx + 1) % TAMMY_REPLIES.length;
    setTammyReplyIdx(nextReply);

    tammyTimersRef.current.push(
      window.setTimeout(() => {
        setTammyBlinking(true);
        tammyTimersRef.current.push(
          window.setTimeout(() => {
            setTammyStatus("Tammy AI Tutor");
            setTammyShowReply(true);
          }, 420)
        );
        tammyTimersRef.current.push(
          window.setTimeout(() => {
            setTammyBlinking(false);
          }, 1200)
        );
      }, 20)
    );
  };

  const triggerRadarCard = () => {
    if (radarRafRef.current) cancelAnimationFrame(radarRafRef.current);
    if (radarSettleRef.current) clearTimeout(radarSettleRef.current);

    const nextIdx = (radarIdx + 1) % RADAR_PROFILES.length;
    const target = RADAR_PROFILES[nextIdx];
    setRadarIdx(nextIdx);
    setRadarPlaying(true);

    const center: [number, number][] = [
      [90, 80],
      [90, 80],
      [90, 80],
      [90, 80],
    ];
    const startTime = performance.now();
    const duration = 560;

    const frame = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const e = 1 - Math.pow(1 - t, 3);
      const nextPts = center.map((c, i): [number, number] => [
        c[0] + (target[i][0] - c[0]) * e,
        c[1] + (target[i][1] - c[1]) * e,
      ]);
      setRadarPts(nextPts);
      if (t < 1) {
        radarRafRef.current = requestAnimationFrame(frame);
      } else {
        radarSettleRef.current = window.setTimeout(() => setRadarPlaying(false), 300);
      }
    };
    radarRafRef.current = requestAnimationFrame(frame);
  };

  const triggerHostelCard = () => {
    if (hostelSettleRef.current) clearTimeout(hostelSettleRef.current);
    setHostelPlaying(true);
    setHostelIdx((prev) => (prev + 1) % HOSTEL_LISTINGS.length);
    hostelSettleRef.current = window.setTimeout(() => setHostelPlaying(false), 550);
  };

  const handleCardKeyDown = (fn: () => void) => (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fn();
    }
  };

  const activeMock = MOCK_BANK[mockIdx];
  const radarPolyStr = radarPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

  return (
    <div ref={rootRef} className="landing-root min-h-screen">
      <SEO
        title="Campus Guide | From JAMB to Campus Life, All in One Place"
        description="Practice real JAMB CBT exams, UNIPORT Post-UTME mocks, get step-by-step explanations from Tammy AI, and navigate university admission and accommodation."
        canonical="https://campusguide.ng"
      />

      <main id="top">
        {/* SECTION 01: HERO */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 pt-8 pb-16 md:pt-12 md:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-12">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6 landing-reveal">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <img src="/logo.png" alt="Campus Guide" className="w-9 h-9 rounded-lg object-cover" />
                <span className="text-base font-bold tracking-[-0.02em] text-[#111827]">Campus Guide</span>
              </Link>

              <h1 className="text-4xl sm:text-[52px] font-bold tracking-[-0.03em] leading-[1.06] text-[#111827]">
                From JAMB to<br />
                campus life,<br />
                <span className="landing-marker-line">all in one place</span>
              </h1>

              <p className="text-base sm:text-lg text-[#6B7280] leading-relaxed max-w-md">
                Practice real JAMB CBT exams, UNIPORT Post-UTME mocks, and navigate admission into university.
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-4">
                <Link
                  to={signedInTarget}
                  state={signupState}
                  className="px-6 py-3.5 rounded-xl bg-[#2F4EA2] hover:bg-[#243E85] text-white text-sm font-semibold transition-colors"
                >
                  Get started
                </Link>
                <Link
                  to={signedInTarget}
                  className="px-6 py-3.5 rounded-xl border border-[#BFC3C6] bg-white hover:border-[#2F4EA2] text-[#111827] text-sm font-semibold transition-colors"
                >
                  Log in
                </Link>
              </div>
            </div>

            {/* Right: 2x3 Journey Grid */}
            <div className="lg:col-span-6 landing-reveal" style={{ transitionDelay: "100ms" }}>
              <div className="rounded-3xl bg-[#EEF2FC] p-5 sm:p-6">
                <div className="grid grid-cols-2 gap-4 max-w-[400px] mx-auto">
                  {HERO_JOURNEY_TILES.map((tile) => (
                    <div
                      key={tile.label}
                      className={`group relative aspect-square border overflow-hidden landing-keep-light ${tile.shapeClass}`}
                    >
                      <img
                        src={tile.src}
                        alt={tile.alt}
                        className={`w-full h-full object-cover ${tile.objPos} transition-transform duration-300 group-hover:scale-105`}
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#111827]/85 via-[#111827]/40 to-transparent flex items-end justify-center pb-2.5">
                        <span className="text-[11px] font-semibold tracking-wide text-white">{tile.label}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 02: PROBLEM */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 py-16 md:py-24 border-t border-[#E5E7EB]">
          <div className="text-center max-w-xl mx-auto landing-reveal">
            <h2 className="text-3xl sm:text-[40px] font-bold tracking-[-0.025em] leading-tight text-[#111827]">
              Admission preparation can be easier.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F7F8FA] p-5 space-y-5 landing-reveal">
              <div className="h-48 rounded-xl bg-[#F7F8FA] landing-keep-light border border-[#E5E7EB] overflow-hidden flex items-center justify-center p-3">
                <img src="/landing/problem_files_colored.png" alt="No more scattered study files" className="h-full w-auto object-contain" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-[#111827]">No more scattered study files</h3>
                <p className="text-sm text-[#6B7280] leading-relaxed">
                  No more jumping between random PDFs, old booklets, and broken links every week.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F7F8FA] p-5 space-y-5 landing-reveal" style={{ transitionDelay: "80ms" }}>
              <div className="h-48 rounded-xl bg-[#FFFFFF] landing-keep-light border border-[#E5E7EB] overflow-hidden">
                <img src="/landing/problem_confused.png" alt="No more practicing without feedback" className="w-full h-full object-cover" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-[#111827]">No more practicing without feedback</h3>
                <p className="text-sm text-[#6B7280] leading-relaxed">
                  No more guessing why an option is wrong without seeing the steps to solve it.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F7F8FA] p-5 space-y-5 landing-reveal" style={{ transitionDelay: "160ms" }}>
              <div className="h-48 rounded-xl bg-[#EEF2FC] landing-keep-light-soft border border-[#E5E7EB] overflow-hidden">
                <img src="/landing/problem_calendar.jpg" alt="No more missed dates and deadlines" className="w-full h-full object-cover" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-[#111827]">No more missed dates and deadlines</h3>
                <p className="text-sm text-[#6B7280] leading-relaxed">
                  No more losing important screening dates, hostel info, and clearance steps in group chats.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 03: 5 INTERACTIVE FANNED CARDS */}
        <section id="features" className="mx-auto max-w-6xl px-5 sm:px-8 py-16 md:py-24 border-t border-[#E5E7EB] overflow-hidden">
          <div className="text-center max-w-xl mx-auto landing-reveal">
            <h2 className="text-3xl sm:text-[40px] font-bold tracking-[-0.025em] leading-tight text-[#111827]">
              Everything from JAMB to campus life
            </h2>
          </div>

          <div className="landing-fan-group mt-14 flex flex-col lg:flex-row items-center justify-center gap-6 lg:gap-0">
            {/* Card 1: UTME Mock Exams */}
            <div
              role="button"
              tabIndex={0}
              aria-label="Play UTME Mock Exams preview animation"
              onClick={triggerMockCard}
              onKeyDown={handleCardKeyDown(triggerMockCard)}
              className={`landing-fan-card landing-fan-1 ${mockPlaying ? "is-playing" : ""} w-full max-w-[245px] h-[340px] rounded-2xl border border-[#BFC3C6] bg-white p-5 lg:-mr-5 z-10 flex flex-col justify-between`}
            >
              <div className="rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] p-3.5 space-y-2.5 min-h-[196px] flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#2F4EA2]">UTME Mock</span>
                    <span className="tabular-nums text-[#111827]">{formatMockTimer(mockSeconds)}</span>
                  </div>
                  <div className="flex gap-1.5 text-xs font-semibold">
                    {["ENG", "PHY", "CHM"].map((sub, i) => (
                      <span
                        key={sub}
                        className={`px-2 py-0.5 rounded transition-colors ${
                          i === activeMock.subIdx
                            ? "bg-[#2F4EA2] text-white"
                            : "bg-white border border-[#E5E7EB] text-[#6B7280]"
                        }`}
                      >
                        {sub}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs font-medium text-[#111827] leading-snug pt-0.5 min-h-[48px]">
                    {mockTyped}
                    {mockTyping && <span className="landing-type-caret" />}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-xs font-semibold">
                  {(["a", "b"] as const).map((opt) => {
                    const isSelected = mockSelected === opt;
                    const text = opt === "a" ? activeMock.a : activeMock.b;
                    return (
                      <div
                        key={opt}
                        className={`px-2 py-1.5 rounded-lg flex items-center justify-between transition-colors ${
                          isSelected
                            ? "bg-[#EEF2FC] border border-[#2F4EA2] text-[#2F4EA2] landing-opt-pop"
                            : "bg-white border border-[#E5E7EB] text-[#6B7280]"
                        }`}
                      >
                        <span>{text}</span>
                        {isSelected && <CheckSvg className="w-3 h-3 shrink-0" />}
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#111827]">UTME Mock Exams</h3>
                <p className="text-sm text-[#6B7280]">Timed JAMB and Post-UTME CBT.</p>
              </div>
            </div>

            {/* Card 2: Single Past Questions PDF */}
            <div
              role="button"
              tabIndex={0}
              aria-label="Play Past Questions PDF download animation"
              onClick={triggerPdfCard}
              onKeyDown={handleCardKeyDown(triggerPdfCard)}
              className={`landing-fan-card landing-fan-2 ${pdfPlaying ? "is-playing" : ""} w-full max-w-[245px] h-[340px] rounded-2xl border border-[#BFC3C6] bg-white p-5 lg:-mr-5 z-20 flex flex-col justify-between`}
            >
              <div className="rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] p-4 flex items-center justify-center min-h-[196px]">
                <div className={`${pdfDownloading ? "landing-pdf-downloading" : ""} w-full rounded-xl bg-white border border-[#E5E7EB] p-4 flex flex-col items-center justify-center gap-3 relative overflow-hidden`}>
                  <div className="relative flex items-center justify-center">
                    <svg className="landing-pdf-icon w-12 h-12 text-[#DC2626]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                    </svg>
                    <span
                      className={`transition-all duration-200 absolute -right-2 -bottom-1 w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center ${
                        pdfDone ? "opacity-100 scale-100" : "opacity-0 scale-50"
                      }`}
                    >
                      <CheckSvg className="w-3 h-3" />
                    </span>
                  </div>
                  <div className="text-center space-y-0.5">
                    <span className="block text-xs font-bold text-[#111827]">Medical Sciences.pdf</span>
                    <span className="block text-[11px] text-[#6B7280]">UNIPORT Past Questions</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#E5E7EB] overflow-hidden">
                    <div
                      className="w-full h-full rounded-full bg-[#2F4EA2]"
                      style={{
                        transform: `scaleX(${Math.max(0, Math.min(1, pdfProgress / 100))})`,
                        transformOrigin: "left center",
                        transition: pdfProgress === 0 ? "none" : "transform 500ms cubic-bezier(0.22, 1, 0.36, 1)",
                      }}
                    />
                  </div>
                </div>
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#111827]">Past Questions PDF</h3>
                <p className="text-sm text-[#6B7280]">Organized by faculty for UNIPORT.</p>
              </div>
            </div>

            {/* Card 3 (CENTER): Ask Tammy */}
            <div
              role="button"
              tabIndex={0}
              aria-label="Play Tammy AI blink and reply animation"
              onClick={triggerTammyCard}
              onKeyDown={handleCardKeyDown(triggerTammyCard)}
              className={`landing-fan-card landing-fan-3 ${
                tammyBlinking ? "landing-tammy-blinking is-playing" : "landing-tammy-idle"
              } w-full max-w-[265px] h-[365px] rounded-2xl border-2 border-[#111827] bg-white p-6 z-30 flex flex-col justify-between`}
            >
              <div className="flex-1 flex flex-col items-center justify-center rounded-xl bg-[#111827] text-white p-5 space-y-3.5 overflow-hidden">
                <div className="landing-tammy-avatar w-24 h-24 rounded-2xl bg-[#2F4EA2] flex items-center justify-center">
                  <svg className="w-14 h-14 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="4" y="6" width="16" height="11" rx="4.5" />
                    <path d="M2.5 10.5v2M21.5 10.5v2" />
                    <rect className="landing-tammy-eye" x="8.5" y="9.5" width="2" height="2.4" rx="0.6" fill="currentColor" stroke="none" />
                    <rect className="landing-tammy-eye" x="13.5" y="9.5" width="2" height="2.4" rx="0.6" fill="currentColor" stroke="none" />
                    <path d="M10 14h4" />
                    <path className="landing-tammy-sparkle" d="M19.5 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" fill="currentColor" stroke="none" />
                  </svg>
                </div>
                <div className="text-center min-h-[38px] flex flex-col items-center justify-center">
                  <span className="text-sm font-semibold text-blue-200 transition-opacity duration-200">{tammyStatus}</span>
                  <span
                    className={`text-xs text-emerald-300 font-medium tabular-nums mt-0.5 transition-opacity duration-200 ${
                      tammyShowReply ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    {tammyReplyIdx >= 0 ? TAMMY_REPLIES[tammyReplyIdx] : TAMMY_REPLIES[0]}
                  </span>
                </div>
              </div>
              <div className="pt-4 space-y-1">
                <h3 className="text-lg font-bold text-[#111827]">Ask Tammy</h3>
                <p className="text-sm text-[#6B7280]">Step-by-step working for any question.</p>
              </div>
            </div>

            {/* Card 4: Review & Analytics Radar */}
            <div
              role="button"
              tabIndex={0}
              aria-label="Play Review and Analytics radar animation"
              onClick={triggerRadarCard}
              onKeyDown={handleCardKeyDown(triggerRadarCard)}
              className={`landing-fan-card landing-fan-4 ${radarPlaying ? "is-playing" : ""} w-full max-w-[245px] h-[340px] rounded-2xl border border-[#BFC3C6] bg-white p-5 lg:-ml-5 z-20 flex flex-col justify-between`}
            >
              <div className="rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] p-3 flex items-center justify-center h-[196px]">
                <svg viewBox="0 0 180 160" className="w-full h-full max-w-[170px]" fill="none">
                  <polygon points="90,20 145,80 90,140 35,80" stroke="#D1D5DB" strokeWidth="1.4" strokeDasharray="3 3" />
                  <polygon points="90,42 125,80 90,118 55,80" stroke="#E5E7EB" strokeWidth="1.2" />
                  <line x1="90" y1="20" x2="90" y2="140" stroke="#E5E7EB" strokeWidth="1.2" />
                  <line x1="35" y1="80" x2="145" y2="80" stroke="#E5E7EB" strokeWidth="1.2" />
                  <polygon points={radarPolyStr} fill="#2F4EA2" fillOpacity="0.22" stroke="#2F4EA2" strokeWidth="2.4" strokeLinejoin="round" />
                  <circle cx={radarPts[0][0]} cy={radarPts[0][1]} r="4.5" fill="#2F4EA2" stroke="#FFF" strokeWidth="1.5" />
                  <circle cx={radarPts[1][0]} cy={radarPts[1][1]} r="4.5" fill="#0EA5E9" stroke="#FFF" strokeWidth="1.5" />
                  <circle cx={radarPts[2][0]} cy={radarPts[2][1]} r="4.5" fill="#16A34A" stroke="#FFF" strokeWidth="1.5" />
                  <circle cx={radarPts[3][0]} cy={radarPts[3][1]} r="4.5" fill="#DC2626" stroke="#FFF" strokeWidth="1.5" />
                  <text x="90" y="13" textAnchor="middle" fill="#111827" fontSize="11" fontWeight="700">ENG</text>
                  <text x="160" y="84" textAnchor="middle" fill="#111827" fontSize="11" fontWeight="700">MTH</text>
                  <text x="90" y="155" textAnchor="middle" fill="#111827" fontSize="11" fontWeight="700">PHY</text>
                  <text x="20" y="84" textAnchor="middle" fill="#111827" fontSize="11" fontWeight="700">CHM</text>
                </svg>
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#111827]">Review &amp; Analytics</h3>
                <p className="text-sm text-[#6B7280]">Track coverage and weak topics.</p>
              </div>
            </div>

            {/* Card 5: Hostels & Events */}
            <div
              role="button"
              tabIndex={0}
              aria-label="Cycle available hostels highlight"
              onClick={triggerHostelCard}
              onKeyDown={handleCardKeyDown(triggerHostelCard)}
              className={`landing-fan-card landing-fan-5 ${hostelPlaying ? "is-playing" : ""} w-full max-w-[245px] h-[340px] rounded-2xl border border-[#BFC3C6] bg-white p-5 lg:-ml-5 z-10 flex flex-col justify-between`}
            >
              <div className="rounded-xl bg-[#F7F8FA] border border-[#E5E7EB] p-3 space-y-2.5 min-h-[196px]">
                {HOSTEL_LISTINGS.map((hostel, i) => {
                  const selected = i === hostelIdx;
                  return (
                    <div
                      key={hostel.name}
                      className={`landing-hostel-row ${selected ? "hostel-selected" : ""} rounded-lg bg-white border border-[#E5E7EB] p-2.5 flex items-center justify-between`}
                    >
                      <div>
                        <p className="text-xs font-bold text-[#111827]">{hostel.name}</p>
                        <p className="text-xs text-[#6B7280] tabular-nums">{hostel.price}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                          selected ? "bg-[#2F4EA2] text-white" : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {selected ? "Verified" : "Open"}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#111827]">Hostels &amp; Events</h3>
                <p className="text-sm text-[#6B7280]">Verified rooms in Choba and Aluu.</p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 04: COMPARISON */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 py-16 md:py-24 border-t border-[#E5E7EB]">
          <div className="mb-10 landing-reveal">
            <h2 className="text-3xl sm:text-[40px] font-bold tracking-[-0.025em] leading-tight text-[#111827]">
              Why you need Campus Guide
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 rounded-2xl bg-[#F7F8FA] p-2.5 gap-2.5 landing-reveal">
            <div className="rounded-xl border-[1.5px] border-[#111827] bg-white p-7 space-y-5">
              <h3 className="text-base font-bold text-[#111827]">With us</h3>
              <ul className="space-y-3.5 text-sm sm:text-[15px] text-[#111827]">
                {WITH_US_ITEMS.map((text) => (
                  <li key={text} className="flex items-start gap-3">
                    <span className="mt-0.5 w-5 h-5 rounded-full bg-[#EEF2FC] text-[#2F4EA2] flex items-center justify-center shrink-0">
                      <CheckSvg />
                    </span>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl p-7 space-y-5">
              <h3 className="text-base font-bold text-[#6B7280]">Without us</h3>
              <ul className="space-y-3.5 text-sm sm:text-[15px] text-[#6B7280]">
                {WITHOUT_US_ITEMS.map((text) => (
                  <li key={text} className="flex items-start gap-3">
                    <span className="mt-0.5 w-5 h-5 rounded-full bg-[#E5E7EB] text-[#666661] flex items-center justify-center shrink-0">
                      <CloseSvg />
                    </span>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* SECTION 05: FREQUENTLY ASKED QUESTIONS (Unified with Dashboard) */}
        <section id="faq" className="mx-auto max-w-4xl px-5 sm:px-8 py-16 md:py-24 border-t border-[#E5E7EB]">
          <div className="mb-8 landing-reveal">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#111827]">
              Frequently asked questions
            </h2>
          </div>

          <div className="landing-reveal">
            <FaqList items={FAQS} defaultOpenIndex={0} />
          </div>
        </section>

        {/* SECTION 06: DARK FOOTER CTA */}
        <section className="mx-auto max-w-6xl px-5 sm:px-8 pb-10">
          <div className="landing-footer-cta landing-reveal relative overflow-hidden rounded-3xl bg-[#111827] border border-[#273247] text-white px-6 pt-14 pb-14 sm:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-end gap-6">
              <div className="hidden lg:flex lg:col-span-3 justify-center relative">
                <img
                  src="/landing/footer_student_male.png"
                  alt="Nigerian student practicing on laptop"
                  className="landing-student-left w-56 h-auto object-contain select-none pointer-events-none"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#111827] via-[#111827]/70 to-transparent" />
              </div>

              <div className="lg:col-span-6 text-center space-y-5 z-10 pb-4">
                <h2 className="text-3xl sm:text-[42px] font-bold tracking-[-0.025em] leading-tight">
                  Your university journey starts here
                </h2>
                <p className="text-sm sm:text-base text-gray-300 max-w-md mx-auto">
                  Join Campus Guide and stay prepared at every stage.
                </p>
                <div className="pt-1">
                  <Link
                    to={signedInTarget}
                    state={signupState}
                    className="landing-btn-white inline-block px-6 py-3.5 rounded-xl bg-white text-[#111827] text-sm font-bold hover:bg-gray-100 transition-colors"
                  >
                    Get started
                  </Link>
                </div>
              </div>

              <div className="hidden lg:flex lg:col-span-3 justify-center relative">
                <img
                  src="/landing/footer_student_female.png"
                  alt="Nigerian student on campus"
                  className="landing-student-right w-52 h-auto object-contain select-none pointer-events-none"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#111827] via-[#111827]/70 to-transparent" />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="w-full border-t border-[#D1D9F0] bg-[#EEF2FC]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-7 sm:py-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-6 flex items-center justify-start">
              <div className="rounded-2xl landing-keep-light-soft px-3 py-2 inline-flex items-center">
                <img
                  src="/landing/footer_logo.png"
                  alt="Campus Guide"
                  className="w-full max-w-[300px] h-auto object-contain select-none"
                />
              </div>
            </div>

            <div className="md:col-span-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-8">
                <div>
                  <h3 className="text-sm font-semibold text-[#111827] mb-3">Platform</h3>
                  <ul className="space-y-2 text-sm text-[#4B5563]">
                    <li><Link to="/about" className="hover:text-[#111827] transition-colors">About</Link></li>
                    <li><Link to="/contact" className="hover:text-[#111827] transition-colors">Contact</Link></li>
                    <li><Link to="/login" className="hover:text-[#111827] transition-colors">Sign In</Link></li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#111827] mb-3">Legal</h3>
                  <ul className="space-y-2 text-sm text-[#4B5563]">
                    <li><Link to="/terms" className="hover:text-[#111827] transition-colors">Terms of Service</Link></li>
                    <li><Link to="/privacy" className="hover:text-[#111827] transition-colors">Privacy Policy</Link></li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#111827] mb-3">Social</h3>
                  <ul className="space-y-2 text-sm text-[#4B5563]">
                    <li><a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="hover:text-[#111827] transition-colors">WhatsApp</a></li>
                    <li><a href="https://www.facebook.com/profile.php?id=61555729226768" target="_blank" rel="noreferrer" className="hover:text-[#111827] transition-colors">Facebook</a></li>
                    <li><a href="https://www.tiktok.com/@campus.guide?_r=1&_t=ZS-95tEylhdaOT" target="_blank" rel="noreferrer" className="hover:text-[#111827] transition-colors">TikTok</a></li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#D1D9F0] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#4B5563]">
            <span>Copyright © Campus Guide</span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="inline-flex items-center gap-2 font-medium text-[#111827] hover:opacity-75 transition-opacity cursor-pointer"
            >
              Back to top
              <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#111827]/30 text-[11px]">
                ↑
              </span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
