import {
  CheckCircle2,
  Clock,
  Flag,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardHeader,
  CardSkeleton,
  ErrorState,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { careerPrepService } from '../../services';
import type {
  QuizAttemptResult,
  QuizCompanyId,
  QuizCompanyMeta,
  QuizQuestionPublic,
} from '../../types/careerPrep';
import { cn } from '../../utils';

export function QuizRunnerPage() {
  const { companyId } = useParams<{ companyId: string }>();
  const { user } = useAuth();
  const { success, info } = useToast();

  const [company, setCompany] = useState<QuizCompanyMeta | null>(null);
  const [questions, setQuestions] = useState<QuizQuestionPublic[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const [secondsLeft, setSecondsLeft] = useState<number>(900);
  const [result, setResult] = useState<QuizAttemptResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoSubmittedRef = useRef(false);

  const loadQuiz = useCallback(async () => {
    if (!companyId) return;
    setIsLoading(true);
    setError(null);
    setResult(null);
    setAnswers({});
    setMarked(new Set());
    setCurrentIndex(0);
    autoSubmittedRef.current = false;
    try {
      const data = await careerPrepService.startQuiz(companyId as QuizCompanyId);
      setCompany(data.company);
      setQuestions(data.questions);
      setSecondsLeft(data.company.durationMinutes * 60);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start practice quiz.');
    } finally {
      setIsLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    void loadQuiz();
  }, [loadQuiz]);

  const handleSubmit = useCallback(
    async (auto = false) => {
      if (!user || !company || isSubmitting || result) return;
      setIsSubmitting(true);
      try {
        const res = await careerPrepService.submitQuiz(user.id, company.id, answers, auto);
        setResult(res);
        if (auto) {
          info('Time is up — auto-submitted', `You scored ${res.scorePercent}%.`);
        } else {
          success('Quiz submitted', `You scored ${res.scorePercent}% (${res.correctCount}/${res.totalQuestions}).`);
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [user, company, answers, isSubmitting, result, info, success],
  );

  // Countdown timer with automatic submission when hitting 0
  useEffect(() => {
    if (isLoading || result || !company) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (!autoSubmittedRef.current) {
            autoSubmittedRef.current = true;
            void handleSubmit(true);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isLoading, result, company, handleSubmit]);

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  if (isLoading) return <CardSkeleton rows={8} />;
  if (error || !company) {
    return (
      <div className="space-y-4">
        <Breadcrumbs
          items={[
            { label: 'Company Quizzes', to: '/candidate/career-prep/quizzes' },
            { label: 'Unavailable' },
          ]}
        />
        <ErrorState message={error ?? 'Quiz not found.'} />
      </div>
    );
  }

  // ---------------- Results View ----------------
  if (result) {
    return (
      <div className="space-y-6">
        <Breadcrumbs
          items={[
            { label: 'Company Quizzes', to: '/candidate/career-prep/quizzes' },
            { label: `${company.name} Results` },
          ]}
        />

        <Card className="p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="warning" size="xs">
                  Unofficial practice
                </Badge>
                {result.autoSubmitted && (
                  <Badge variant="danger" size="xs">
                    Auto-submitted on timeout
                  </Badge>
                )}
              </div>
              <h1 className="mt-2 text-2xl font-bold text-text sm:text-3xl">
                {company.fullName} — Results
              </h1>
              <p className="mt-1 text-sm text-text-muted">
                Answered {result.answeredCount} of {result.totalQuestions} · {result.correctCount} correct
              </p>
            </div>
            <div className="flex items-baseline gap-1 rounded-[12px] border border-primary-border bg-primary-soft px-5 py-3">
              <span className="text-3xl font-bold text-primary tabular-nums">
                {result.scorePercent}%
              </span>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {result.sectionScores.map((sec) => (
              <div key={sec.section} className="rounded-[10px] border border-border bg-bg-page p-4">
                <p className="text-xs font-semibold text-text-subtle uppercase">{sec.section}</p>
                <p className="mt-1 text-xl font-bold text-text tabular-nums">
                  {sec.correct}/{sec.total}{' '}
                  <span className="text-xs font-medium text-text-muted">({sec.percent}%)</span>
                </p>
              </div>
            ))}
          </div>

          {result.weakTopics.length > 0 && (
            <div className="mt-5 rounded-[10px] border border-warning-border bg-warning-soft/60 p-4">
              <p className="text-xs font-semibold text-warning uppercase">Weak Topics to Review</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {result.weakTopics.map((topic) => (
                  <Badge key={topic} variant="warning" size="xs">
                    {topic}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={() => void loadQuiz()}
            >
              Retake quiz
            </Button>
            <Link to="/candidate/career-prep/progress">
              <Button variant="outline" size="sm">
                View My Progress
              </Button>
            </Link>
            <Link to="/candidate/career-prep/quizzes">
              <Button variant="ghost" size="sm">
                Back to all quizzes
              </Button>
            </Link>
          </div>
        </Card>

        <Card>
          <CardHeader title="Answer Explanations" description="Review each question carefully." />
          <div className="mt-5 space-y-4">
            {result.review.map((item, idx) => (
              <div
                key={item.questionId}
                className={cn(
                  'rounded-[10px] border p-4',
                  item.isCorrect ? 'border-success-border bg-success-soft/30' : 'border-danger-border bg-danger-soft/30',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-text-subtle">
                    Q{idx + 1} · {item.section} · {item.topic}
                  </span>
                  {item.isCorrect ? (
                    <Badge variant="success" size="xs">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Correct
                    </Badge>
                  ) : (
                    <Badge variant="danger" size="xs">
                      <XCircle className="h-3 w-3" aria-hidden="true" />
                      {item.selectedIndex === null ? 'Unanswered' : 'Incorrect'}
                    </Badge>
                  )}
                </div>
                <p className="mt-2 text-sm font-semibold text-text">{item.question}</p>
                <div className="mt-2 grid gap-1.5 text-xs">
                  <p className="text-text-muted">
                    <span className="font-semibold text-text">Your answer: </span>
                    {item.selectedIndex !== null ? item.options[item.selectedIndex] : 'Not answered'}
                  </p>
                  <p className="text-success">
                    <span className="font-semibold">Correct answer: </span>
                    {item.options[item.correctIndex]}
                  </p>
                </div>
                <p className="mt-2.5 rounded-[8px] border border-border bg-surface px-3 py-2 text-xs leading-relaxed text-text-muted">
                  <span className="font-semibold text-text">Explanation: </span>
                  {item.explanation}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  // ---------------- Active Quiz View ----------------
  const currentQ = questions[currentIndex];
  const isMarked = currentQ ? marked.has(currentQ.id) : false;
  const isLowTime = secondsLeft <= 120;

  const toggleMark = () => {
    if (!currentQ) return;
    setMarked((prev) => {
      const next = new Set(prev);
      if (next.has(currentQ.id)) next.delete(currentQ.id);
      else next.add(currentQ.id);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Company Quizzes', to: '/candidate/career-prep/quizzes' },
          { label: company.name },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-border bg-surface px-5 py-4 shadow-[var(--shadow-card)]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-bold text-text">{company.fullName}</h1>
            <Badge variant="warning" size="xs">
              Unofficial practice
            </Badge>
          </div>
          <p className="text-xs text-text-muted">
            Answers are scored after submission. Auto-submits when the timer reaches 00:00.
          </p>
        </div>

        <div
          aria-live="off"
          className={cn(
            'inline-flex items-center gap-2 rounded-[8px] border px-3.5 py-2 text-sm font-bold tabular-nums',
            isLowTime
              ? 'border-danger-border bg-danger-soft text-danger'
              : 'border-primary-border bg-primary-soft text-primary',
          )}
        >
          <Clock className="h-4 w-4" aria-hidden="true" />
          {formatTimer(secondsLeft)}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        {/* Question panel */}
        <Card className="p-6 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Badge variant="primary" size="xs">
                {currentQ.section}
              </Badge>
              <span className="text-xs font-medium text-text-subtle">
                Question {currentIndex + 1} of {questions.length} · {currentQ.topic}
              </span>
            </div>
            <Button
              size="sm"
              variant={isMarked ? 'secondary' : 'outline'}
              leftIcon={<Flag className="h-3.5 w-3.5" />}
              onClick={toggleMark}
            >
              {isMarked ? 'Marked for review' : 'Mark for review'}
            </Button>
          </div>

          <h2 className="mt-5 text-lg font-semibold leading-relaxed text-text">
            {currentQ.question}
          </h2>

          <div className="mt-5 space-y-2.5" role="radiogroup" aria-label={currentQ.question}>
            {currentQ.options.map((opt, idx) => {
              const selected = answers[currentQ.id] === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: idx }))}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-3 rounded-[10px] border px-4 py-3 text-left text-sm transition-colors',
                    selected
                      ? 'border-primary bg-primary-soft font-medium text-text'
                      : 'border-border bg-surface text-text-muted hover:bg-sidebar-hover hover:text-text',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
                      selected
                        ? 'border-primary bg-primary text-white'
                        : 'border-border-strong bg-bg-page text-text-subtle',
                    )}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
            <Button
              variant="outline"
              size="sm"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            >
              Previous
            </Button>

            <div className="flex gap-2">
              {currentIndex < questions.length - 1 ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                >
                  Next Question
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  isLoading={isSubmitting}
                  onClick={() => void handleSubmit(false)}
                >
                  Submit Quiz
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Navigator palette */}
        <Card className="h-fit p-5 xl:col-span-4">
          <h3 className="text-sm font-semibold text-text">Question Palette</h3>
          <p className="mt-0.5 text-xs text-text-muted">
            {Object.keys(answers).length} answered · {marked.size} marked for review
          </p>

          <div className="mt-4 grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isAnswered = typeof answers[q.id] === 'number';
              const isFlagged = marked.has(q.id);
              const isCurrent = idx === currentIndex;

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Question ${idx + 1}${isFlagged ? ', marked for review' : ''}${isAnswered ? ', answered' : ''}`}
                  className={cn(
                    'flex h-10 cursor-pointer items-center justify-center rounded-[8px] border text-xs font-semibold transition-colors',
                    isCurrent && 'ring-2 ring-primary ring-offset-1',
                    isFlagged
                      ? 'border-warning bg-warning-soft text-warning'
                      : isAnswered
                        ? 'border-success-border bg-success-soft text-success'
                        : 'border-border bg-bg-page text-text-muted hover:bg-sidebar-hover',
                  )}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-text-muted">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-success-soft border border-success-border" />
              Answered
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-warning-soft border border-warning" />
              Marked
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-bg-page border border-border" />
              Unanswered
            </span>
          </div>

          <Button
            variant="primary"
            className="mt-5 w-full"
            isLoading={isSubmitting}
            onClick={() => void handleSubmit(false)}
          >
            Submit Quiz Now
          </Button>
        </Card>
      </div>
    </div>
  );
}
