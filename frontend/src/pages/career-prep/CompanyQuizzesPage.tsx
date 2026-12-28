import { ArrowRight, BookOpenCheck, Clock, Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, CardSkeleton } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { careerPrepService } from '../../services';
import type { QuizAttemptResult, QuizCompanyMeta } from '../../types/careerPrep';
import { formatDate } from '../../utils';

export function CompanyQuizzesPage() {
  const { user } = useAuth();
  const [companies, setCompanies] = useState<QuizCompanyMeta[]>([]);
  const [attempts, setAttempts] = useState<QuizAttemptResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      careerPrepService.listQuizCompanies(),
      careerPrepService.listQuizAttempts(user.id),
    ])
      .then(([c, a]) => {
        setCompanies(c);
        setAttempts(a);
      })
      .finally(() => setIsLoading(false));
  }, [user]);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="warning" size="xs">
            Unofficial practice
          </Badge>
          <Badge variant="neutral" size="xs">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Private to you
          </Badge>
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-text sm:text-3xl">
          Company-Style Quizzes
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-text-muted">
          Original timed practice sets covering Aptitude, Reasoning, Verbal, and Technical topics.
          Unofficial practice only—not affiliated with or endorsed by any company.
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton rows={4} />
          <CardSkeleton rows={4} />
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {companies.map((company) => {
            const companyAttempts = attempts.filter((a) => a.companyId === company.id);
            const bestScore =
              companyAttempts.length > 0
                ? Math.max(...companyAttempts.map((a) => a.scorePercent))
                : null;

            return (
              <Card key={company.id} interactive className="flex flex-col justify-between p-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-[8px] border border-primary-border bg-primary-soft px-3 py-1 text-sm font-bold tracking-wide text-primary">
                      {company.name}
                    </span>
                    <Badge variant="warning" size="xs">
                      Unofficial practice
                    </Badge>
                  </div>

                  <h2 className="mt-4 text-lg font-semibold text-text">{company.fullName}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                    {company.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {company.sections.map((section) => (
                      <Badge key={section} variant="neutral" size="xs">
                        {section}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <div className="flex items-center gap-4 text-xs text-text-muted">
                    <span className="inline-flex items-center gap-1">
                      <BookOpenCheck className="h-3.5 w-3.5 text-text-subtle" aria-hidden="true" />
                      {company.questionCount} questions
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-text-subtle" aria-hidden="true" />
                      {company.durationMinutes} min
                    </span>
                    {bestScore !== null && (
                      <span className="font-semibold text-success">Best: {bestScore}%</span>
                    )}
                  </div>
                  <Link to={`/candidate/career-prep/quizzes/${company.id}`}>
                    <Button size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                      {companyAttempts.length > 0 ? 'Retake Quiz' : 'Start Quiz'}
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {attempts.length > 0 && (
        <Card padding="none" className="overflow-hidden">
          <div className="border-b border-border px-6 py-4">
            <h2 className="text-lg font-semibold text-text">Recent Practice Attempts</h2>
            <p className="text-xs text-text-muted">Visible only to you. Never shared with recruiters.</p>
          </div>
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-bg-page text-xs font-semibold text-text-subtle uppercase">
                  <th className="px-6 py-3">Practice Set</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Correct</th>
                  <th className="px-4 py-3">Weak Topics</th>
                  <th className="px-6 py-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {attempts.slice(0, 6).map((attempt) => (
                  <tr key={attempt.id}>
                    <td className="px-6 py-3.5 font-semibold text-text">
                      {attempt.companyName}{' '}
                      <span className="text-xs font-normal text-text-subtle">
                        (Unofficial practice)
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        size="xs"
                        variant={
                          attempt.scorePercent >= 75
                            ? 'success'
                            : attempt.scorePercent >= 50
                              ? 'warning'
                              : 'danger'
                        }
                      >
                        {attempt.scorePercent}%
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-text-muted tabular-nums">
                      {attempt.correctCount} / {attempt.totalQuestions}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-text-muted">
                      {attempt.weakTopics.length > 0
                        ? attempt.weakTopics.slice(0, 2).join(', ')
                        : 'None — clean run!'}
                    </td>
                    <td className="px-6 py-3.5 text-right text-xs text-text-subtle">
                      {formatDate(attempt.submittedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
