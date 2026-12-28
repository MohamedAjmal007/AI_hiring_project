import {
  ArrowRight,
  CheckCircle2,
  Lock,
  MessageSquareText,
  Send,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  AdvisoryBanner,
  Badge,
  Button,
  Card,
  CardHeader,
  Textarea,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { careerPrepService } from '../../services';
import type { MockInterviewQuestion, MockInterviewSubmission } from '../../types/careerPrep';
import { formatDateTime } from '../../utils';

export function MockInterviewPage() {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();

  const [questions, setQuestions] = useState<MockInterviewQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [latestFeedback, setLatestFeedback] = useState<MockInterviewSubmission | null>(null);
  const [history, setHistory] = useState<MockInterviewSubmission[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      careerPrepService.listMockQuestions(),
      careerPrepService.listMockSubmissions(user.id),
    ]).then(([q, h]) => {
      setQuestions(q);
      setHistory(h);
    });
  }, [user]);

  const currentQuestion = questions[currentIndex] ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !currentQuestion) return;
    if (answer.trim().length < 20) {
      toastError('Write a slightly longer answer', 'Include at least 20 characters so feedback is useful.');
      return;
    }
    setIsSubmitting(true);
    try {
      const submission = await careerPrepService.submitMockAnswer(
        user.id,
        currentQuestion.id,
        answer,
      );
      setLatestFeedback(submission);
      setHistory((prev) => [submission, ...prev]);
      success('Sample feedback ready', `Scored ${submission.score}/100 for this prompt.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNext = () => {
    setCurrentIndex((i) => (i + 1) % Math.max(1, questions.length));
    setAnswer('');
    setLatestFeedback(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary" size="xs">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Sample analysis
          </Badge>
          <Badge variant="neutral" size="xs">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Private to you
          </Badge>
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-text sm:text-3xl">
          Mock Interview
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Practice one text question at a time. Receive instant sample feedback and compare with a
          clearer example response.
        </p>
      </div>

      <AdvisoryBanner
        compact
        label="Sample analysis"
        text="Mock interview scoring is rule-based practice feedback. Sessions remain strictly private to your account."
      />

      {currentQuestion && (
        <Card className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Badge variant="primary" size="xs">
                {currentQuestion.category}
              </Badge>
              <span className="text-xs font-medium text-text-subtle">
                Question {currentIndex + 1} of {questions.length}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              onClick={handleNext}
            >
              Next question
            </Button>
          </div>

          <h2 className="mt-5 text-xl font-semibold leading-snug text-text">
            {currentQuestion.prompt}
          </h2>

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
            <Textarea
              label="Your written response"
              rows={5}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Outline the situation, what actions you took, trade-offs, and the real outcome..."
              hint="Aim for 45–90 clear words."
            />
            <div className="flex justify-end">
              <Button
                type="submit"
                size="lg"
                leftIcon={<Send className="h-4 w-4" />}
                isLoading={isSubmitting}
              >
                Get Sample Feedback
              </Button>
            </div>
          </form>

          {latestFeedback && (
            <div className="mt-6 space-y-4 border-t border-border pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-text">
                  Sample analysis · Practice Score
                </p>
                <Badge
                  variant={
                    latestFeedback.score >= 75
                      ? 'success'
                      : latestFeedback.score >= 55
                        ? 'warning'
                        : 'danger'
                  }
                >
                  {latestFeedback.score} / 100
                </Badge>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-[10px] border border-success-border bg-success-soft/50 p-4">
                  <p className="text-xs font-semibold text-success uppercase">Strengths</p>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-text-muted">
                    {latestFeedback.strengths.map((s, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-[10px] border border-warning-border bg-warning-soft/50 p-4">
                  <p className="text-xs font-semibold text-warning uppercase">How to Strengthen</p>
                  <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-text-muted">
                    {latestFeedback.improvements.map((imp, idx) => (
                      <li key={idx}>{imp}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-[10px] border border-primary-border bg-primary-soft/60 p-4">
                <p className="text-xs font-semibold text-primary uppercase">
                  Sample Stronger Answer
                </p>
                <p className="mt-2 text-sm leading-relaxed text-text">
                  {latestFeedback.betterAnswer}
                </p>
              </div>
            </div>
          )}
        </Card>
      )}

      {history.length > 0 && (
        <Card>
          <CardHeader
            title="Past Practice Responses"
            description="Private history across your mock interview drills."
          />
          <div className="mt-4 space-y-3">
            {history.slice(0, 5).map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-2 rounded-[10px] border border-border bg-bg-page p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <MessageSquareText className="h-4 w-4 text-primary" aria-hidden="true" />
                    <span className="text-xs font-semibold text-text-subtle">
                      {item.category} · {formatDateTime(item.submittedAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-text">{item.prompt}</p>
                </div>
                <Badge
                  size="xs"
                  variant={item.score >= 75 ? 'success' : item.score >= 55 ? 'warning' : 'danger'}
                >
                  {item.score}/100
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
