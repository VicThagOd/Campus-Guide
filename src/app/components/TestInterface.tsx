import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PiCalculatorBold } from "react-icons/pi";
import { useAuth } from "../../context/AuthContext";
import { generateExam, ExamQuestion } from "../lib/examGenerator";
import {
  getQuestionHistory,
  addQuestionHistory,
  SubjectPerformance,
  saveResult,
  testConfig,
  IncorrectQuestion,
  ExamReviewQuestion,
} from "../lib/appState";
import { fetchUserAccess, isCbtAccessExpired } from "../lib/userAccess";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";
import { Calculator } from "./Calculator";
import { RollingTimer } from "./jamb/RollingTimer";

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
            <strong key={index} style={{ fontWeight: 700, color: "var(--cg-accent-text)" }}>
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith("__") && part.endsWith("__")) {
          return (
            <u key={index} style={{ textDecoration: "underline", color: "var(--cg-accent-text)" }}>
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
      // Paid Post-UTME CBT access only (no free trials)
      const access = userId ? await fetchUserAccess(userId) : null;
      const hasPaidCbt = !!access?.cbt_access && !isCbtAccessExpired(access?.cbt_expires_at ?? null);

      if (!hasPaidCbt) {
        navigate("/post-utme");
        return;
      }

      if (cancelled) return;
      setCanAccessTest(true);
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
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F5]">
        <div className="rounded-2xl border border-[#D4D2C9] bg-white p-8 text-center">
          <p className="text-sm font-semibold text-[#2F4EA2]">
            Preparing your UNIPORT Post-UTME CBT exam...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#181A19] pb-12">
      <header className="sticky top-0 z-30 border-b border-[#E6E4DC] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-[#181A19] truncate">
              UNIPORT Post-UTME CBT
            </h2>
            <p className="text-xs text-[#5C5C57] truncate">{testCourse}</p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <RollingTimer
              formattedTime={`${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`}
              className="text-sm sm:text-base font-bold text-[#2F4EA2] bg-[#EEF2FC] px-3 py-1.5 rounded-xl tabular-nums"
            />
            <button
              type="button"
              onClick={handleSubmitClick}
              className="min-h-[40px] rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              Submit
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pt-6">
        <div className="grid gap-6 lg:grid-cols-[1.9fr_1fr]">
          <div className="rounded-2xl border border-[#D4D2C9] bg-white p-5 sm:p-6">
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between text-xs sm:text-sm">
              <span className="font-medium text-[#5C5C57]">
                Question {currentQuestion + 1} of {testQuestions.length}
              </span>
              <span className="tabular-nums font-semibold text-[#2F4EA2]">
                {answeredCount} answered, {unansweredCount} left
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6E4DC]">
              <div
                className="h-full transition-all duration-200 bg-[#2F4EA2]"
                style={{ width: `${((currentQuestion + 1) / testQuestions.length) * 100}%` }}
              />
            </div>
          </div>

          <div className="mb-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="inline-block rounded-lg bg-[#EEF2FC] px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-[#2F4EA2]">
                {current.subject}
              </span>
              {isCalculationQuestion(current.subject) && (
                <button
                  type="button"
                  onClick={() => setShowCalculator((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D2C9] bg-white hover:border-[#2F4EA2] px-3 py-1.5 text-xs font-semibold text-[#181A19] transition-colors cursor-pointer"
                >
                  <PiCalculatorBold className="w-4 h-4 text-[#2F4EA2]" />
                  {showCalculator ? "Hide Calculator" : "Calculator"}
                </button>
              )}
            </div>

            <h3 className="mb-5 text-sm sm:text-base md:text-lg font-medium leading-relaxed text-[#181A19]">
              {renderFormattedQuestion(current.question)}
            </h3>

            <div className="space-y-2.5 sm:space-y-3">
              {current.options.map((option, index) => {
                const letter = String.fromCharCode(65 + index);
                const selected = selectedAnswers[currentQuestion] === letter;
                return (
                  <button
                    key={index}
                    onClick={() => handleSelectAnswer(index)}
                    className={`w-full min-h-[44px] rounded-xl border-2 px-4 sm:px-5 py-3 text-left transition-all text-xs sm:text-sm flex items-start gap-3 cursor-pointer ${
                      selected
                        ? "bg-[#2F4EA2] text-white border-[#2F4EA2]"
                        : "bg-white text-[#181A19] border-[#D4D2C9] hover:border-[#2F4EA2]"
                    }`}
                  >
                    <span className="font-bold shrink-0">{letter}.</span>
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 pt-4 border-t border-[#E6E4DC]">
            <button
              onClick={() => setCurrentQuestion((value) => Math.max(0, value - 1))}
              disabled={currentQuestion === 0}
              className="min-h-[44px] rounded-xl border border-[#D4D2C9] bg-white hover:border-[#2F4EA2] px-5 py-2.5 transition-colors disabled:opacity-40 text-xs sm:text-sm font-semibold text-[#181A19] cursor-pointer"
            >
              Previous
            </button>

            {currentQuestion < testQuestions.length - 1 ? (
              <button
                onClick={() => setCurrentQuestion((value) => Math.min(testQuestions.length - 1, value + 1))}
                className="min-h-[44px] rounded-xl bg-[#2F4EA2] hover:bg-[#243E85] px-6 py-2.5 transition-colors text-xs sm:text-sm font-semibold text-white cursor-pointer"
              >
                Next
              </button>
            ) : (
              <button
                onClick={handleSubmitClick}
                className="min-h-[44px] rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] px-6 py-2.5 transition-colors text-xs sm:text-sm font-semibold text-white cursor-pointer"
              >
                Submit Exam
              </button>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D4D2C9] bg-white p-5 lg:sticky lg:top-20 self-start">
          <p className="text-center text-xs sm:text-sm font-bold text-[#181A19]">
            Question Navigator
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {testQuestions.map((_, index) => {
              const isAnswered = selectedAnswers[index] !== "";
              const isCurrent = currentQuestion === index;
              return (
                <button
                  key={index}
                  onClick={() => setCurrentQuestion(index)}
                  className={`min-h-[44px] min-w-[44px] h-10 w-10 rounded-xl transition-colors text-xs font-bold flex items-center justify-center tabular-nums cursor-pointer ${
                    isCurrent
                      ? "bg-[#181A19] text-white"
                      : isAnswered
                      ? "bg-[#2F4EA2] text-white"
                      : "bg-[#FAF9F5] text-[#181A19] border border-[#D4D2C9] hover:border-[#2F4EA2]"
                  }`}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
          <div className="mt-5 flex justify-center">
            <button
              onClick={handleSubmitClick}
              className="w-full min-h-[44px] rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] px-6 py-2.5 transition-colors text-xs sm:text-sm font-semibold text-white cursor-pointer"
            >
              Submit Exam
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
