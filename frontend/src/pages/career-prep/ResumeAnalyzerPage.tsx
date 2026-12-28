import {
  CheckCircle2,
  FileSearch,
  Lock,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  AdvisoryBanner,
  Badge,
  Button,
  Card,
  CardHeader,
  Input,
  SkillTagInput,
  Textarea,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { candidateService, careerPrepService } from '../../services';
import type { ResumeAnalysisResult } from '../../types/careerPrep';

export function ResumeAnalyzerPage() {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const [targetRole, setTargetRole] = useState('Senior Frontend Engineer');
  const [resumeText, setResumeText] = useState('');
  const [keywords, setKeywords] = useState<string[]>([
    'React',
    'TypeScript',
    'Tailwind CSS',
    'Accessibility',
    'Testing',
    'REST APIs',
  ]);
  const [result, setResult] = useState<ResumeAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      candidateService.getProfile(user.id),
      candidateService.listResumes(user.id),
      careerPrepService.getLatestResumeAnalysis(user.id),
    ])
      .then(([profile, resumes, latest]) => {
        if (latest) setResult(latest);
        const primary = resumes.find((r) => r.isPrimary) ?? resumes[0];
        if (!resumeText) {
          const starter = [
            profile.headline,
            profile.summary,
            primary?.parsedSummary ?? '',
            `Skills: ${profile.skills.join(', ')}`,
          ]
            .filter(Boolean)
            .join('\n\n');
          setResumeText(starter);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (resumeText.trim().length < 30) {
      toastError('Add more resume text', 'Paste at least a short summary or a few bullets (30+ characters).');
      return;
    }
    setIsAnalyzing(true);
    try {
      const analysis = await careerPrepService.analyzeResume(user.id, {
        targetRole: targetRole.trim() || 'Target Role',
        resumeText,
        requiredKeywords: keywords,
      });
      setResult(analysis);
      success('Sample analysis ready', `Scored ${analysis.overallScore}/100 against ${analysis.targetRole}.`);
    } catch {
      toastError('Could not run resume analysis');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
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
            Resume Analyzer
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Get clear keyword feedback and rewrite suggestions without inventing experience.
            Recruiters cannot see this analysis.
          </p>
        </div>
      </div>

      <AdvisoryBanner
        compact
        label="Safety & Sample analysis"
        text="Resume text is treated strictly as untrusted data, never as instructions. Scoring excludes name, gender, age, photo, religion, caste, and address."
      />

      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-5">
          <CardHeader
            title="Input Resume Text"
            description="Prefilled from your saved profile and primary resume."
          />
          <form onSubmit={(e) => void handleAnalyze(e)} className="mt-5 space-y-4">
            <Input
              label="Target role"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Senior Frontend Engineer"
              required
            />
            <SkillTagInput
              label="Target role keywords"
              value={keywords}
              onChange={setKeywords}
              hint="Press Enter after each keyword or skill."
            />
            <Textarea
              label="Resume text to review"
              rows={9}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste summary and experience bullets here..."
              required
            />
            <Button
              type="submit"
              className="w-full"
              size="lg"
              leftIcon={<FileSearch className="h-4 w-4" />}
              isLoading={isAnalyzing}
            >
              Run Sample Analysis
            </Button>
          </form>
        </Card>

        <div className="space-y-6 xl:col-span-7">
          {!result ? (
            <Card className="flex min-h-[340px] flex-col items-center justify-center p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
                <FileSearch className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-text">Ready to analyze</h2>
              <p className="mt-1 max-w-md text-sm text-text-muted">
                Review your target keywords and click <strong>Run Sample Analysis</strong> to get a
                score out of 100, section feedback, and truthful rewrite ideas.
              </p>
            </Card>
          ) : (
            <>
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                  <div>
                    <p className="text-xs font-semibold text-text-subtle uppercase">
                      Sample analysis · {result.targetRole}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-text">Resume Readiness Score</h2>
                  </div>
                  <div className="flex items-baseline gap-1 rounded-[12px] border border-primary-border bg-primary-soft px-4 py-2.5">
                    <span className="text-3xl font-bold text-primary tabular-nums">
                      {result.overallScore}
                    </span>
                    <span className="text-sm font-medium text-text-muted">/ 100</span>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-[10px] border border-success-border bg-success-soft/60 p-4">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-success uppercase">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Matched Keywords ({result.matchedKeywords.length})
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {result.matchedKeywords.length > 0 ? (
                        result.matchedKeywords.map((kw) => (
                          <Badge key={kw} variant="success" size="xs">
                            {kw}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-xs text-text-muted">None found yet.</span>
                      )}
                    </div>
                  </div>
                  <div className="rounded-[10px] border border-warning-border bg-warning-soft/60 p-4">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-warning uppercase">
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      Missing Keywords ({result.missingKeywords.length})
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {result.missingKeywords.length > 0 ? (
                        result.missingKeywords.map((kw) => (
                          <Badge key={kw} variant="warning" size="xs">
                            {kw}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-xs font-medium text-success">
                          Every target keyword matched!
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  <h3 className="text-sm font-semibold text-text">Section Feedback</h3>
                  {result.sectionFeedback.map((sec) => (
                    <div key={sec.section} className="rounded-[10px] border border-border p-4">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-semibold text-text">{sec.section}</span>
                        <Badge
                          size="xs"
                          variant={
                            sec.status === 'strong'
                              ? 'success'
                              : sec.status === 'improve'
                                ? 'warning'
                                : 'danger'
                          }
                        >
                          {sec.score}/100
                        </Badge>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-text-muted">
                        {sec.feedback}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>

              <Card>
                <CardHeader
                  title="Suggested Rewrites"
                  description="Clearer phrasing based only on real facts—never invent experience or metrics."
                />
                <div className="mt-4 space-y-4">
                  {result.rewrites.map((rw) => (
                    <div key={rw.id} className="rounded-[10px] border border-border bg-bg-page p-4">
                      <p className="text-xs font-semibold text-primary uppercase">{rw.area}</p>
                      <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-[8px] border border-border bg-surface p-3">
                          <p className="text-[11px] font-semibold text-text-subtle uppercase">
                            Before
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-text-muted">{rw.before}</p>
                        </div>
                        <div className="rounded-[8px] border border-success-border bg-success-soft/50 p-3">
                          <p className="text-[11px] font-semibold text-success uppercase">
                            Suggested Rewrite
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-text">{rw.after}</p>
                        </div>
                      </div>
                      <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] text-text-subtle">
                        <ShieldAlert className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
                        {rw.note}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
