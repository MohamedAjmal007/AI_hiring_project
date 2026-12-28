import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  MapPin,
  MessageSquarePlus,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AdvisoryBanner,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardHeader,
  CardSkeleton,
  ErrorState,
  MatchScoreBadge,
  Modal,
  Select,
  StatusStepper,
  Textarea,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { applicationService, type ApplicationWithJob } from '../../services';
import type { PipelineStage } from '../../types';
import { formatDate, formatDateTime, PIPELINE_STAGES, STAGE_META } from '../../utils';

export function CandidateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();

  const [app, setApp] = useState<ApplicationWithJob | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [decisionModal, setDecisionModal] = useState<PipelineStage | null>(null);
  const [decisionNote, setDecisionNote] = useState('');
  const [isUpdatingStage, setIsUpdatingStage] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    applicationService
      .getApplicationById(id)
      .then(setApp)
      .catch((err) => {
        setError(
          err && typeof err === 'object' && 'message' in err
            ? String(err.message)
            : 'Unable to load candidate detail.',
        );
      })
      .finally(() => setIsLoading(false));
  }, [id]);

  const handleStageUpdate = async (targetStage: PipelineStage, reason?: string) => {
    if (!app || !user) return;
    setIsUpdatingStage(true);
    try {
      const updated = await applicationService.updateStage(app.id, targetStage, user, reason);
      setApp(updated);
      success('Decision recorded', `${app.candidateName} moved to ${targetStage}.`);
      setDecisionModal(null);
      setDecisionNote('');
    } catch {
      toastError('Could not update candidate stage');
    } finally {
      setIsUpdatingStage(false);
    }
  };

  const handleAddNote = async () => {
    if (!app || !user || !noteDraft.trim()) return;
    setIsSavingNote(true);
    try {
      const updated = await applicationService.addRecruiterNote(app.id, user.name, noteDraft);
      setApp(updated);
      setNoteDraft('');
      success('Note added');
    } catch {
      toastError('Could not save note');
    } finally {
      setIsSavingNote(false);
    }
  };

  if (isLoading) return <CardSkeleton rows={8} />;
  if (error || !app) {
    return (
      <div className="space-y-4">
        <Breadcrumbs
          items={[
            { label: 'Applicants', to: '/recruiter/applicants' },
            { label: 'Not found' },
          ]}
        />
        <ErrorState message={error ?? 'Candidate application not found.'} />
      </div>
    );
  }

  const stageMeta = STAGE_META[app.stage];

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Applicants', to: '/recruiter/applicants' },
          ...(app.job
            ? [{ label: app.job.title, to: `/recruiter/jobs/${app.job.id}/applicants` }]
            : []),
          { label: app.candidateName },
        ]}
      />

      {/* Candidate header */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={stageMeta.badgeVariant}>{stageMeta.label}</Badge>
              <MatchScoreBadge score={app.aiMatch.overallScore} showLabel size="md" />
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-text sm:text-3xl">
              {app.candidateName}
            </h1>
            <p className="mt-1 text-base text-text-muted">{app.candidateHeadline}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-text-muted">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-text-subtle" aria-hidden="true" />
                {app.candidateLocation}
              </span>
              <span>{app.yearsExperience} years experience</span>
              <span>Applied {formatDate(app.appliedAt)}</span>
              {app.portfolioUrl && (
                <a
                  href={app.portfolioUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:text-primary-hover"
                >
                  Portfolio <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Calendar className="h-4 w-4" />}
              onClick={() => navigate(`/recruiter/interviews?applicationId=${app.id}`)}
            >
              Schedule Interview
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDecisionModal('Offer')}
            >
              Extend Offer
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDecisionModal('Rejected')}
              className="text-danger hover:bg-danger-soft"
            >
              Reject
            </Button>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-4 rounded-[10px] border border-border bg-bg-page p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <StatusStepper stage={app.stage} />
          </div>
          <div className="w-full shrink-0 sm:w-44">
            <Select
              label="Move stage"
              value={app.stage}
              disabled={isUpdatingStage}
              onChange={(e) => void handleStageUpdate(e.target.value as PipelineStage)}
            >
              {PIPELINE_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      <AdvisoryBanner />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left column: AI Breakdown & Skills */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader
              title="Explainable Advisory Match Breakdown"
              description={app.aiMatch.summary}
            />

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-[10px] border border-success-border bg-success-soft/60 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-success uppercase">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Skills Matched ({app.aiMatch.matchedSkills.length})
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {app.aiMatch.matchedSkills.length > 0 ? (
                    app.aiMatch.matchedSkills.map((skill) => (
                      <Badge key={skill} variant="success" size="xs">
                        {skill}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-text-muted">No listed skills matched yet.</span>
                  )}
                </div>
              </div>

              <div className="rounded-[10px] border border-danger-border bg-danger-soft/60 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-danger uppercase">
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  Skills Missing ({app.aiMatch.missingSkills.length})
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {app.aiMatch.missingSkills.length > 0 ? (
                    app.aiMatch.missingSkills.map((skill) => (
                      <Badge key={skill} variant="danger" size="xs">
                        {skill}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs font-medium text-success">
                      All listed core skills present!
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {app.aiMatch.factors.map((factor) => (
                <div key={factor.label} className="rounded-[10px] border border-border p-4">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-text">
                      {factor.label}{' '}
                      <span className="text-xs font-normal text-text-subtle">
                        (weight {factor.weight}%)
                      </span>
                    </span>
                    <span className="font-bold text-text tabular-nums">{factor.score}%</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-slate-100">
                    <div
                      className={`h-2 rounded-full ${
                        factor.score >= 80
                          ? 'bg-success'
                          : factor.score >= 60
                            ? 'bg-warning'
                            : 'bg-danger'
                      }`}
                      style={{ width: `${factor.score}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-text-muted">{factor.explanation}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Cover Note & Resume" />
            <div className="mt-4 space-y-4">
              <div className="flex items-center gap-2.5 rounded-[8px] border border-border bg-bg-page px-4 py-3 text-sm">
                <FileText className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="font-medium text-text">
                  {app.resumeFileName ?? 'No resume file attached'}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-text-muted">{app.coverNote}</p>
            </div>
          </Card>
        </div>

        {/* Right column: Recruiter notes & history */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader
              title="Recruiter Notes"
              description="Internal collaboration notes for hiring committee decisions."
            />
            <div className="mt-4 space-y-3">
              <Textarea
                label="Add internal note"
                rows={3}
                placeholder="Capture strengths, follow-up questions, or interview calibration notes..."
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
              />
              <Button
                size="sm"
                variant="primary"
                leftIcon={<MessageSquarePlus className="h-4 w-4" />}
                disabled={!noteDraft.trim()}
                isLoading={isSavingNote}
                onClick={() => void handleAddNote()}
              >
                Save note
              </Button>
            </div>

            <div className="mt-5 space-y-3 border-t border-border pt-4">
              {app.recruiterNotes.length === 0 ? (
                <p className="text-xs text-text-subtle">No internal notes recorded yet.</p>
              ) : (
                app.recruiterNotes.map((note) => (
                  <div key={note.id} className="rounded-[8px] bg-bg-page p-3.5 text-sm">
                    <p className="text-text">{note.content}</p>
                    <p className="mt-1.5 text-xs text-text-subtle">
                      {note.authorName} · {formatDateTime(note.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Decision & Stage History" />
            {app.decisionNote && (
              <div className="mt-4 rounded-[8px] border border-primary-border bg-primary-soft/60 p-3.5 text-xs text-text">
                <p className="font-semibold">Latest human decision note ({app.decidedBy})</p>
                <p className="mt-1 text-text-muted">{app.decisionNote}</p>
              </div>
            )}
            <ol className="mt-4 space-y-3">
              {[...app.stageHistory].reverse().map((event) => (
                <li key={event.id} className="border-b border-border pb-3 last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-text">{event.stage}</span>
                    <span className="text-text-subtle">{formatDateTime(event.timestamp)}</span>
                  </div>
                  <p className="mt-1 text-xs text-text-muted">{event.note}</p>
                  <p className="mt-0.5 text-[11px] text-text-subtle">By {event.actorName}</p>
                </li>
              ))}
            </ol>
            {app.job && (
              <Link to={`/recruiter/jobs/${app.job.id}/applicants`} className="mt-4 block">
                <Button variant="outline" size="sm" className="w-full">
                  Back to {app.job.title} applicants
                </Button>
              </Link>
            )}
          </Card>
        </div>
      </div>

      <Modal
        open={Boolean(decisionModal)}
        onClose={() => setDecisionModal(null)}
        title={decisionModal === 'Offer' ? 'Extend Offer Decision' : 'Record Rejection Decision'}
        description={`Human decision for ${app.candidateName} (${app.job?.title ?? 'Role'}).`}
        size="sm"
      >
        <div className="space-y-4">
          <Textarea
            label="Decision rationale (saved to audit trail)"
            rows={3}
            placeholder={
              decisionModal === 'Offer'
                ? 'e.g. Strong technical interview feedback and team alignment.'
                : 'e.g. Looking for deeper production experience with required stack.'
            }
            value={decisionNote}
            onChange={(e) => setDecisionNote(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDecisionModal(null)}>
              Cancel
            </Button>
            <Button
              variant={decisionModal === 'Rejected' ? 'danger' : 'primary'}
              isLoading={isUpdatingStage}
              onClick={() =>
                decisionModal && void handleStageUpdate(decisionModal, decisionNote)
              }
            >
              Confirm {decisionModal}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
