import { useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft01Icon } from 'hugeicons-react';
import { PiWhatsappLogoBold } from 'react-icons/pi';
import { JambQuestion, generateJambMockExam, cleanPassageText, cleanQuestionStem } from '../../lib/jambGenerator';
import { CAMPUS_GUIDE_WHATSAPP_GROUP_URL } from './JambScoreShare';
import { HtmlContent } from '../ui/HtmlContent';

interface SubjectResult {
  slug: string;
  name: string;
  correct: number;
  total: number;
  score: number;
  timeSpentSeconds?: number;
}

interface ReviewState {
  examId: string;
  course: string;
  isOfficialMock: boolean;
  totalScore400: number;
  timeSpentSeconds: number;
  subjectResults: SubjectResult[];
  questions: JambQuestion[];
  selectedAnswers: string[];
  flaggedQuestions?: boolean[];
}

function getOptionClasses(params: { letter: string; selected: string; correct: string }) {
  const { letter, selected, correct } = params;
  const isCorrect = letter === correct;
  const isSelected = letter === selected;
  const isSelectedWrong = isSelected && selected !== '' && selected !== correct;

  if (isCorrect) {
    return {
      card: 'bg-emerald-50/70 border-2 border-emerald-500 text-emerald-950 font-semibold',
      badge: 'bg-emerald-600 text-white',
      tag: isSelected ? 'Your Choice · Correct' : '',
      tagColor: 'text-emerald-700',
    };
  }
  if (isSelectedWrong) {
    return {
      card: 'bg-red-50/70 border-2 border-red-400 text-red-950 font-medium',
      badge: 'bg-red-600 text-white',
      tag: 'Your Choice',
      tagColor: 'text-red-600',
    };
  }
  return {
    card: 'bg-white border border-gray-200 text-gray-800',
    badge: 'bg-gray-100 text-gray-600',
    tag: '',
    tagColor: 'text-gray-400',
  };
}

function formatTopicLabel(raw: string): string {
  const cleaned = raw.replace(/[_-]+/g, ' ').trim();
  if (!cleaned) return 'Solution';
  const minor = new Set(['and', 'or', 'of', 'the', 'in', 'on', 'to', 'for', 'with', 'a', 'an']);
  return cleaned
    .split(/\s+/)
    .map((word, idx) => {
      if (word === word.toUpperCase() && word.length > 1) return word;
      const lower = word.toLowerCase();
      if (idx > 0 && minor.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

export function JambReview() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as ReviewState | null;

  // Use state, cached exam, or instant live sample mock
  const fallbackExam = useMemo(() => {
    try {
      const saved = localStorage.getItem('jamb_last_review');
      if (saved) return JSON.parse(saved);
    } catch {}
    const sample = generateJambMockExam('Medicine & Surgery');
    return {
      questions: sample.questions,
      selectedAnswers: sample.questions.map((q, i) => (i % 3 === 0 ? q.correctAnswer : i % 3 === 1 ? 'A' : '')),
      subjectResults: [],
    };
  }, []);

  const rawQuestions: JambQuestion[] = state?.questions?.length ? state.questions : fallbackExam.questions;
  const questions: JambQuestion[] = useMemo(
    () =>
      rawQuestions.map((q) => ({
        ...q,
        question: cleanQuestionStem(q.question || ''),
        section: q.hasPassage && q.section ? cleanPassageText(q.section) : q.section,
        directive: q.hasPassage ? null : q.directive,
      })),
    [rawQuestions]
  );
  const selectedAnswers: string[] = state?.selectedAnswers?.length ? state.selectedAnswers : fallbackExam.selectedAnswers;
  const subjectResults: SubjectResult[] = state?.subjectResults || [];

  const [currentGlobalIndex, setCurrentGlobalIndex] = useState(0);
  const [sharedCopied, setSharedCopied] = useState(false);

  const stripTags = (raw: string) =>
    raw
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/\s+\n/g, '\n')
      .trim();

  const handleShareQuestionToGc = async () => {
    if (!currentQuestion) return;
    const stem = stripTags(currentQuestion.question || '');
    const opts = currentQuestion.options
      ? (['A', 'B', 'C', 'D'] as const)
          .filter((k) => currentQuestion.options?.[k])
          .map((k) => `${k}. ${stripTags(currentQuestion.options[k])}`)
          .join('\n')
      : '';
    const header = `*${currentQuestion.subject || 'UTME'}${currentQuestion.year ? ` (${currentQuestion.year})` : ''}*`;
    const shareText = `${header}\n${stem}${opts ? `\n\n${opts}` : ''}\n\n_Shared from Campus Guide_`;

    try {
      await navigator.clipboard.writeText(shareText);
      setSharedCopied(true);
      setTimeout(() => setSharedCopied(false), 2500);
    } catch {}

    window.open(CAMPUS_GUIDE_WHATSAPP_GROUP_URL, '_blank', 'noopener,noreferrer');
  };

  // Group questions by subject for subject tabs
  const subjects = useMemo(() => {
    const map = new Map<string, { slug: string; name: string; startIndex: number; count: number }>();
    questions.forEach((q, idx) => {
      const slug = q.subjectSlug || 'general';
      if (!map.has(slug)) {
        map.set(slug, {
          slug,
          name: q.subject || slug,
          startIndex: idx,
          count: 0,
        });
      }
      map.get(slug)!.count++;
    });
    return Array.from(map.values());
  }, [questions]);

  // Active subject based on current question
  const currentQuestion = questions[currentGlobalIndex];
  const activeSubjectSlug = currentQuestion?.subjectSlug || subjects[0]?.slug;

  // Compute correctness tallies
  const counts = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;

    questions.forEach((q, idx) => {
      const selected = selectedAnswers[idx] || '';
      if (!selected) unanswered++;
      else if (selected === q.correctAnswer) correct++;
      else wrong++;
    });

    return { correct, wrong, unanswered };
  }, [questions, selectedAnswers]);

  if (!questions.length) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F8FA]">
        <div className="rounded-xl border border-[#BFC3C6] bg-white p-8 text-center max-w-md">
          <h2 className="text-xl font-bold text-gray-900">No Review Data Found</h2>
          <p className="mt-2 text-sm text-gray-600">
            Please complete an exam session first to review your responses and solutions.
          </p>
          <button
            type="button"
            onClick={() => navigate('/jamb')}
            className="mt-5 rounded-lg px-6 py-2.5 bg-[#2F4EA2] text-white font-medium text-sm hover:bg-blue-800 transition-colors cursor-pointer"
          >
            Back to Practice Hub
          </button>
        </div>
      </div>
    );
  }

  const selectedAnswer = selectedAnswers[currentGlobalIndex] || '';
  const isCorrect = selectedAnswer === currentQuestion.correctAnswer;

  const textSizePref =
    typeof window !== 'undefined' ? localStorage.getItem('cg_cbt_text_size') || 'standard' : 'standard';
  const stemSizeClass =
    textSizePref === 'xlarge'
      ? 'text-xl sm:text-2xl'
      : textSizePref === 'large'
      ? 'text-lg sm:text-xl'
      : 'text-base sm:text-lg';
  const bodySizeClass =
    textSizePref === 'xlarge'
      ? 'text-base sm:text-lg'
      : textSizePref === 'large'
      ? 'text-sm sm:text-base'
      : 'text-xs sm:text-sm';

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-black font-sans pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-6">
        {/* Top Header Bar (Clean, Zero Pill Overload) */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-gray-200 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/jamb/results', { state })}
              className="w-9 h-9 rounded-full border border-gray-200 bg-gray-50 hover:bg-gray-100 flex items-center justify-center text-gray-700 transition-colors cursor-pointer"
              title="Back to Results"
            >
              <ArrowLeft01Icon size={16} />
            </button>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-[#111827]">Exam Review & Derivations</h1>
              <div className="flex items-center gap-2 text-xs text-gray-500 tabular-nums mt-0.5">
                <span className="text-emerald-700 font-semibold">{counts.correct} Correct</span>
                <span>·</span>
                <span className="text-red-600 font-semibold">{counts.wrong} Missed</span>
                {counts.unanswered > 0 && (
                  <>
                    <span>·</span>
                    <span>{counts.unanswered} Unanswered</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/jamb')}
              className="text-xs font-bold text-[#2F4EA2] hover:underline cursor-pointer"
            >
              Exit to Lobby
            </button>
          </div>
        </div>

        {/* Subject Tabs (Clean Segmented Bar) */}
        {subjects.length > 1 && (
          <div className="mb-5 inline-flex items-center gap-1 bg-gray-200/70 p-1 rounded-xl overflow-x-auto no-scrollbar max-w-full">
            {subjects.map((sub) => {
              const isActive = sub.slug === activeSubjectSlug;
              return (
                <button
                  key={sub.slug}
                  type="button"
                  onClick={() => setCurrentGlobalIndex(sub.startIndex)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#111827]'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {sub.name}
                </button>
              );
            })}
          </div>
        )}

        {/* 2-Column Review Canvas */}
        <div className="grid gap-6 lg:grid-cols-[1.9fr_1fr] items-start">
          {/* Left Column: Active Question, Options, and Teacher Solution */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#2F4EA2] uppercase tracking-wider">{currentQuestion.subject}</span>
                <span className="text-gray-300">·</span>
                <span className="text-gray-500 font-medium tabular-nums">
                  Question {currentGlobalIndex + 1} of {questions.length}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className={`font-bold ${!selectedAnswer ? 'text-gray-400' : isCorrect ? 'text-emerald-600' : 'text-red-600'}`}>
                  {!selectedAnswer ? 'Not Answered' : isCorrect ? 'Answered Correctly' : `Answered ${selectedAnswer} (Incorrect)`}
                </span>
                <button
                  type="button"
                  onClick={() => void handleShareQuestionToGc()}
                  title="Copy question and open JAMB WhatsApp Group"
                  className="px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-bold text-[#15803D] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <PiWhatsappLogoBold className="w-3.5 h-3.5 shrink-0" />
                  <span>{sharedCopied ? 'Copied · Opening GC' : 'Share to GC'}</span>
                </button>
              </div>
            </div>

            {/* Reading passage if present */}
            {currentQuestion.hasPassage && currentQuestion.section && (
              <div className={`mb-5 p-4 rounded-xl bg-gray-50 border border-gray-200 ${bodySizeClass} leading-relaxed text-gray-800`}>
                <HtmlContent content={currentQuestion.section} as="div" className="max-w-none" />
              </div>
            )}

            {/* Directive instruction (never duplicate passage) */}
            {currentQuestion.directive && !currentQuestion.hasPassage && (
              <div className={`${bodySizeClass} font-semibold text-[#2F4EA2] mb-3`}>
                <HtmlContent content={currentQuestion.directive} />
              </div>
            )}

            {/* Question Stem */}
            <div className="mb-6">
              <HtmlContent
                content={currentQuestion.question}
                as="h3"
                className={`${stemSizeClass} font-semibold text-[#111827] leading-relaxed`}
              />

              {/* Diagram Image */}
              {currentQuestion.imageUrl && (
                <div className="mt-4 p-3 rounded-xl border border-gray-200 bg-white flex justify-center max-w-sm">
                  <img
                    src={currentQuestion.imageUrl}
                    alt={`Question diagram ${currentGlobalIndex + 1}`}
                    className="max-h-56 object-contain rounded"
                  />
                </div>
              )}
            </div>

            {/* Option Cards (Refined Soft Surfaces, Zero Loud Saturated Fills) */}
            <div className="space-y-2.5">
              {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                const text = currentQuestion.options[letter];
                if (!text) return null;

                const optStyle = getOptionClasses({
                  letter,
                  selected: selectedAnswer,
                  correct: currentQuestion.correctAnswer,
                });

                return (
                  <div
                    key={`${currentQuestion.id}-${letter}`}
                    className={`w-full rounded-xl px-4 py-3 transition-all ${bodySizeClass} flex items-center justify-between gap-4 ${optStyle.card}`}
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <span className={`w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center shrink-0 ${optStyle.badge}`}>
                        {letter}
                      </span>
                      <HtmlContent content={text} className="leading-normal" />
                    </div>

                    {optStyle.tag && (
                      <div className={`shrink-0 text-xs font-bold ${optStyle.tagColor}`}>
                        {optStyle.tag}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Solution & Working Box (Zero Repeated Correct Key) */}
            <div className="mt-6 rounded-xl border border-gray-200 bg-[#F8FAFC] p-5 sm:p-6">
              {currentQuestion.solution ? (
                <>
                  <div className="mb-2.5">
                    <span className="text-xs font-bold text-[#2F4EA2]">
                      {currentQuestion.topic ? formatTopicLabel(currentQuestion.topic) : 'Solution'}
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm text-gray-800 leading-relaxed whitespace-pre-line">
                    {/<(math|sub|sup|b|i|strong|em|p|br|table)\b/i.test(currentQuestion.solution) ? (
                      <HtmlContent
                        content={currentQuestion.solution.replace(/^Topic:\s*[^\n]+\n*/i, '').trim()}
                        as="div"
                      />
                    ) : (
                      currentQuestion.solution.replace(/^Topic:\s*[^\n]+\n*/i, '').trim()
                    )}
                  </div>
                </>
              ) : null}

              <div className={`${currentQuestion.solution ? 'mt-4 pt-3 border-t border-gray-200/60' : ''} flex items-center justify-between`}>
                <span className="text-xs text-gray-500">
                  {currentQuestion.solution ? 'Need further clarification on a step?' : 'Want a step-by-step derivation for this question?'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    navigate('/jamb', {
                      state: {
                        openTammyWithQuestion: {
                          subject: currentQuestion.subject,
                          year: currentQuestion.year,
                          question: currentQuestion.question,
                          options: currentQuestion.options,
                          correctAnswer: currentQuestion.correctAnswer,
                          selectedAnswer,
                        },
                      },
                    })
                  }
                  className="px-3.5 py-2 rounded-xl bg-[#EEF2FC] hover:bg-blue-100 text-[#2F4EA2] text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="1.5 4.5 21 16" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                    <rect x="4" y="6" width="15.5" height="10.5" rx="4.2" />
                    <path d="M2.5 10v2.5M21 10v2.5" />
                    <rect x="8.2" y="9.2" width="2.1" height="2.1" rx="0.5" fill="currentColor" stroke="none" />
                    <rect x="13.2" y="9.2" width="2.1" height="2.1" rx="0.5" fill="currentColor" stroke="none" />
                    <path d="M9.8 13.8h3.9" />
                    <path d="M19.2 14.5l.75 1.9 1.9.75-1.9.75-.75 1.9-.75-1.9-1.9-.75 1.9-.75z" fill="currentColor" stroke="none" />
                  </svg>
                  <span>Ask Tammy</span>
                </button>
              </div>
            </div>

            {/* Previous and Next Navigation */}
            <div className="mt-8 pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setCurrentGlobalIndex((prev) => Math.max(0, prev - 1))}
                disabled={currentGlobalIndex === 0}
                className="min-h-[44px] px-5 sm:px-6 py-2 rounded-lg border-2 border-[#2F4EA2] text-[#2F4EA2] hover:bg-blue-50/50 text-xs sm:text-sm font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Previous
              </button>

              <button
                type="button"
                onClick={() => setCurrentGlobalIndex((prev) => Math.min(questions.length - 1, prev + 1))}
                disabled={currentGlobalIndex >= questions.length - 1}
                className="min-h-[44px] px-6 sm:px-8 py-2 rounded-lg bg-[#2F4EA2] text-white hover:bg-blue-800 text-xs sm:text-sm font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>

          {/* Right Column: Question Navigator */}
          <div className="rounded-xl border border-[#BFC3C6] bg-white p-4 sm:p-5 lg:sticky lg:top-8">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Question Navigator
              </span>
              <span className="text-xs text-gray-500 tabular-nums">
                {currentGlobalIndex + 1} of {questions.length}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap justify-center gap-2 max-h-[420px] overflow-y-auto p-1">
              {questions.map((q, index) => {
                const answer = selectedAnswers[index] || '';
                const isTileCorrect = answer === q.correctAnswer;
                const isTileWrong = answer !== '' && !isTileCorrect;
                const isActive = currentGlobalIndex === index;

                let bg = '#FFFFFF';
                let fg = '#000000';
                let border = '1px solid #BFC3C6';

                if (isTileCorrect) {
                  bg = '#16A34A';
                  fg = '#FFFFFF';
                  border = '1px solid #16A34A';
                } else if (isTileWrong) {
                  bg = '#DC2626';
                  fg = '#FFFFFF';
                  border = '1px solid #DC2626';
                }

                if (isActive) {
                  bg = '#2F4EA2';
                  fg = '#FFFFFF';
                  border = '2px solid #1E3A8A';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentGlobalIndex(index)}
                    className="min-h-[40px] min-w-[40px] h-10 w-10 rounded-xl text-xs font-bold transition-all relative flex items-center justify-center tabular-nums cursor-pointer"
                    style={{ backgroundColor: bg, color: fg, border }}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
