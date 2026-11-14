import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Clock01Icon, ArrowLeft01Icon } from "hugeicons-react";
import { useAuth } from "../../context/AuthContext";
import { generateExam, ExamQuestion } from "../lib/examGenerator";
import {
  getQuestionHistory,
  addQuestionHistory,
  SubjectPerformance,
  saveResult,
  testConfig,
  canStartFreeLiveTest,
  getAppState,
  startLiveTestSession,
  IncorrectQuestion,
  ExamReviewQuestion,
} from "../lib/appState";
import { fetchUserAccess, isCbtAccessExpired } from "../lib/userAccess";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";
import { Calculator } from "./Calculator";

const MATH_SUBJECTS = ["MATHEMATICS", "PHYSICS", "CHEMISTRY"];

function isCalculationQuestion(subject: string): boolean {
  return MATH_SUBJECTS.includes(subject);
}

function renderFormattedQuestion(text: string): JSX.Element {
  // Replace highlighted text patterns like **text**, _text_, ~text~ with formatting
  const parts = text.split(/(\*\*.*?\*\*|__.*?__|~~.*?~~|…)/g);
  
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={index} style={{ fontWeight: 700, color: "#2F4EA2" }}>
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith("__") && part.endsWith("__")) {
          return (
            <u key={index} style={{ textDecoration: "underline", color: "#2F4EA2" }}>
              {part.slice(2, -2)}
            </u>
          );
        }
        if (part.startsWith("~~") && part.endsWith("~~")) {
          return (
            <s key={index} style={{ textDecoration: "line-through", color: "#999" }}>
              {part.slice(2, -2)}
            </s>
          );
        }
        if (part === "…") {
          return <span key={index} className="mx-1 bg-yellow-100 px-2 rounded">_____</span>;
        }
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}

const pointsPerQuestion = testConfig.totalPoints / testConfig.totalQuestions;
const TOTAL_QUESTIONS = 50;

function buildQuestionExplanation(question: ExamQuestion): string {
  const correctIndex = question.correctAnswer.charCodeAt(0) - 65;
  const correctOption = question.options[correctIndex] ?? "";
  return `Correct answer: ${question.correctAnswer}. ${correctOption}`;
}

function buildIncorrectQuestions(questions: ExamQuestion[], selectedAnswers: string[]): IncorrectQuestion[] {
  return questions.reduce<IncorrectQuestion[]>((acc, question, index) => {
    const selectedAnswer = selectedAnswers[index] || "";
    if (selectedAnswer === question.correctAnswer) {
      return acc;
    }

    acc.push({
      id: question.id,
      subject: question.subject,
      question: question.question,
      options: question.options,
      selectedAnswer: selectedAnswer || "No answer",
      correctAnswer: question.correctAnswer,
      explanation: buildQuestionExplanation(question),
    });

    return acc;
  }, []);
}

export function TestInterface() {
  const { profile, user } = useAuth();
  const course = profile?.course ?? "Post UTME Candidate";
  const userId = user?.id;
  const [testQuestions, setTestQuestions] = useState<ExamQuestion[]>([]);
  const [testCourse, setTestCourse] = useState(course);
  const [selectedAnswers, setSelectedAnswers] = useState<string[]>([]); // Now stores letters A/B/C/D
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [timeLeft, setTimeLeft] = useState(testConfig.durationSeconds);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [canAccessTest, setCanAccessTest] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const hasConsumedTrialRef = useRef(false);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((previous) => (previous <= 1 ? 0 : previous - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (timeLeft === 0) {
      submitTest();
    }
  }, [timeLeft]);

  useEffect(() => {
    let cancelled = false;

    async function checkAccessAndStart() {
      const appState = getAppState(userId);

      // Paid access (Supabase) OR free trials (local)
      const access = userId ? await fetchUserAccess(userId) : null;
      const hasPaidCbt = !!access?.cbt_access && !isCbtAccessExpired(access?.cbt_expires_at ?? null);
      const hasFreeTrial = canStartFreeLiveTest(appState);

      if (!hasPaidCbt && !hasFreeTrial) {
        navigate("/post-utme");
        return;
      }

      if (cancelled) return;
      setCanAccessTest(true);

      // Only consume a free trial when user is NOT paid, strictly once per test instance
      if (!hasPaidCbt && !hasConsumedTrialRef.current) {
        hasConsumedTrialRef.current = true;
        await startLiveTestSession(userId);
      }
    }

    checkAccessAndStart();
    return () => {
      cancelled = true;
    };
  }, [userId, navigate]);

  useEffect(() => {
    if (!canAccessTest || (testQuestions.length > 0 && course === testCourse)) {
      return;
    }

    const history = getQuestionHistory(userId);
    const questions = generateExam(course, history, TOTAL_QUESTIONS);

    setTestQuestions(questions);
    setSelectedAnswers(new Array(questions.length).fill(""));
    setCurrentQuestion(0);
    setTestCourse(course);
    addQuestionHistory(questions.map((question) => question.id), userId);
  }, [canAccessTest, course, testCourse, testQuestions.length, userId]);

  // Convert answer index to letter
  const handleSelectAnswer = (optionIndex: number) => {
    const nextAnswers = [...selectedAnswers];
    nextAnswers[currentQuestion] = String.fromCharCode(65 + optionIndex); // Convert 0→A, 1→B, etc.
    setSelectedAnswers(nextAnswers);
  };

  const handleSubmitClick = () => {
    setShowConfirmDialog(true);
  };

  const confirmSubmit = () => {
    setShowConfirmDialog(false);
    submitTest();
  };

  const submitTest = () => {
    // Count correct answers
    const correct = selectedAnswers.reduce((total, answer, index) => {
      return total + (answer === testQuestions[index].correctAnswer ? 1 : 0);
    }, 0);

    const answered = selectedAnswers.filter((answer) => answer !== "").length;
    const unanswered = testQuestions.length - answered;
    const incorrect = answered - correct;
    const score = Math.round((correct / testQuestions.length) * 100);
    const pointsEarned = correct * pointsPerQuestion;
    const subjectBreakdown = buildSubjectBreakdown(selectedAnswers, testQuestions);

    const result = {
      id: `result-${Date.now()}`,
      createdAt: new Date().toISOString(),
      score,
      total: testQuestions.length,
      correct,
      incorrect,
      unanswered,
      pointsEarned,
      pointsPossible: testConfig.totalPoints,
      subjectBreakdown,
      incorrectQuestions: buildIncorrectQuestions(testQuestions, selectedAnswers),
      exam: {
        questions: testQuestions.map(
          (q): ExamReviewQuestion => ({
            id: q.id,
            subject: q.subject,
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer,
          }),
        ),
        selectedAnswers,
      },
    };

    saveResult(result, userId);
    navigate("/results", { state: result });
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const answeredCount = selectedAnswers.filter((answer) => answer !== "").length;
  const unansweredCount = testQuestions.length - answeredCount;
  const current = testQuestions[currentQuestion];

  if (testQuestions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: "#BFC3C6" }}>
        <div className="rounded-lg bg-white p-8 shadow-lg text-center">
          <p style={{ fontSize: "1rem", color: "#2F4EA2", fontWeight: 600 }}>
            Preparing your course-specific CBT questions...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F7F8FA" }}>
      <div className="mx-auto max-w-5xl px-3 sm:px-4 py-4 sm:py-8">
        <div className="grid gap-6 lg:grid-cols-[1.9fr_1fr]">
          <div className="rounded-xl border bg-white p-4 sm:p-6 shadow-sm" style={{ borderColor: "#BFC3C6" }}>
          <div className="mb-4 sm:mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
            <div>
              <h2 className="text-lg sm:text-xl font-bold" style={{ color: "#2F4EA2" }}>Post UTME Practice Test</h2>
              <p className="text-xs sm:text-sm text-gray-500">
                UNIPORT format: {testConfig.totalQuestions} questions, 30 mins, scored over {testConfig.totalPoints}
              </p>
            </div>
            <div className="flex items-center gap-2 bg-blue-50 px-3 py-1.5 rounded-lg shrink-0" style={{ color: "#2F4EA2", fontWeight: 700 }}>
              <Clock01Icon size={18} />
              <span className="font-mono text-sm sm:text-base tabular-nums" style={{ fontVariantNumeric: "tabular-nums" }}>
                {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
              </span>
            </div>
          </div>

          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between text-xs sm:text-sm">
              <span style={{ color: "#000000", opacity: 0.7 }}>
                Question {currentQuestion + 1} of {testQuestions.length}
              </span>
              <span className="tabular-nums" style={{ color: "#2F4EA2", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                {answeredCount} answered, {unansweredCount} left
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full transition-all"
                style={{
                  width: `${((currentQuestion + 1) / testQuestions.length) * 100}%`,
                  backgroundColor: "#2F4EA2",
                }}
              />
            </div>
          </div>

          <div className="mb-6">
            <p className="mb-2 text-xs sm:text-sm uppercase tracking-wide" style={{ color: "#2F4EA2", fontWeight: 700 }}>
              {current.subject}
            </p>
            <h3 className="mb-5 text-sm sm:text-base md:text-lg font-medium leading-relaxed" style={{ color: "#000000" }}>
              {renderFormattedQuestion(current.question)}
            </h3>
            {isCalculationQuestion(current.subject) && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-blue-50/80 border border-blue-200/70 px-3.5 py-2.5">
                <span className="text-xs font-medium" style={{ color: "#2F4EA2" }}>
                  Calculation subject: Onscreen calculator is active
                </span>
                <button
                  type="button"
                  onClick={() => setShowCalculator((prev) => !prev)}
                  className="text-xs font-semibold underline underline-offset-2 transition-colors hover:opacity-80"
                  style={{ color: "#2F4EA2" }}
                >
                  {showCalculator ? "Hide Calculator" : "Open Calculator"}
                </button>
              </div>
            )}

            <div className="space-y-2.5 sm:space-y-3">
              {current.options.map((option, index) => (
                <button
                  key={index}
                  onClick={() => handleSelectAnswer(index)}
                  className="w-full min-h-[44px] rounded-xl border-2 px-4 sm:px-6 py-3 sm:py-3.5 text-left transition-all text-xs sm:text-sm flex items-start gap-2.5 active:scale-[0.99]"
                  style={{
                    backgroundColor: selectedAnswers[currentQuestion] === String.fromCharCode(65 + index) ? "#2F4EA2" : "#FFFFFF",
                    color: selectedAnswers[currentQuestion] === String.fromCharCode(65 + index) ? "#FFFFFF" : "#000000",
                    borderColor: selectedAnswers[currentQuestion] === String.fromCharCode(65 + index) ? "#2F4EA2" : "#BFC3C6",
                  }}
                >
                  <span className="font-bold shrink-0">
                    {String.fromCharCode(65 + index)}.
                  </span>
                  <span>{option}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-4 pt-2 border-t border-gray-100">
            {isCalculationQuestion(current.subject) && (
              <button
                type="button"
                onClick={() => setShowCalculator((prev) => !prev)}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg px-4 py-2 sm:py-2.5 transition-all text-xs sm:text-sm font-semibold active:scale-[0.98]"
                style={{ backgroundColor: "#2F4EA2", color: "#FFFFFF" }}
              >
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                {showCalculator ? "Close Calculator" : "Calculator"}
              </button>
            )}
            <button
              onClick={() => setCurrentQuestion((value) => Math.max(0, value - 1))}
              disabled={currentQuestion === 0}
              className="min-h-[44px] rounded-lg border-2 px-4 sm:px-6 py-2 sm:py-2.5 transition-all disabled:opacity-40 text-xs sm:text-sm font-semibold"
              style={{ borderColor: "#2F4EA2", color: "#2F4EA2" }}
            >
              Previous
            </button>

            {currentQuestion < testQuestions.length - 1 ? (
              <button
                onClick={() => setCurrentQuestion((value) => Math.min(testQuestions.length - 1, value + 1))}
                className="min-h-[44px] rounded-lg px-5 sm:px-6 py-2 sm:py-2.5 transition-all text-xs sm:text-sm font-semibold"
                style={{ backgroundColor: "#2F4EA2", color: "#FFFFFF" }}
              >
                Next
              </button>
            ) : (
              <button
                onClick={handleSubmitClick}
                className="min-h-[44px] rounded-lg px-5 sm:px-6 py-2 sm:py-2.5 transition-all text-xs sm:text-sm font-semibold"
                style={{ backgroundColor: "#ce0404", color: "#FFFFFF" }}
              >
                Submit Test
              </button>
            )}
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 shadow-sm lg:sticky lg:top-8" style={{ borderColor: "#BFC3C6" }}>
          <p className="text-center text-xs sm:text-sm font-semibold" style={{ color: "#111827" }}>
            Question Navigator
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {testQuestions.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentQuestion(index)}
                className="min-h-[44px] min-w-[44px] h-11 w-11 rounded-xl transition-all text-sm font-semibold flex items-center justify-center tabular-nums"
                style={{
                  backgroundColor: selectedAnswers[index] !== "" ? "#2F4EA2" : currentQuestion === index ? "#BFC3C6" : "#FFFFFF",
                  color: selectedAnswers[index] !== "" || currentQuestion === index ? "#FFFFFF" : "#000000",
                  border: "1px solid #BFC3C6",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {index + 1}
              </button>
            ))}
          </div>
          <div className="mt-4 flex justify-center">
            <button
              onClick={handleSubmitClick}
              className="w-full sm:w-auto min-h-[44px] rounded-lg px-6 py-2.5 transition-all text-xs sm:text-sm font-semibold"
              style={{ backgroundColor: "#ce0404", color: "#FFFFFF" }}
            >
              Submit Test
            </button>
          </div>
        </div>
      </div>
      </div>
      {showCalculator && isCalculationQuestion(current.subject) && (
        <Calculator onClose={() => setShowCalculator(false)} />
      )}

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit Test</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to submit the test? You have answered {answeredCount} out of {testQuestions.length} questions.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmSubmit}>Submit</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function buildSubjectBreakdown(answers: string[], questions: ExamQuestion[]): SubjectPerformance[] {
  const grouped = new Map<string, { correct: number; total: number }>();

  for (let index = 0; index < questions.length; index += 1) {
    const question = questions[index];
    const current = grouped.get(question.subject) ?? { correct: 0, total: 0 };
    grouped.set(question.subject, {
      total: current.total + 1,
      correct: current.correct + (answers[index] === question.correctAnswer ? 1 : 0),
    });
  }

  return Array.from(grouped.entries()).map(([subject, value]) => ({
    subject: subject as string,
    correct: value.correct,
    total: value.total,
    score: Math.round((value.correct / value.total) * 100),
  }));
}
