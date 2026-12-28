import {
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  MapPin,
  Phone,
  Video,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  EmptyState,
  ErrorState,
  Modal,
  Textarea,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { interviewService } from '../../services';
import type { Interview } from '../../types';
import { formatDateTime, INTERVIEW_STATUS_META } from '../../utils';

export function CandidateInterviewsPage() {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<Interview | null>(null);
  const [rescheduleNote, setRescheduleNote] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await interviewService.listInterviews({ candidateId: user.id });
      setInterviews(data);
    } catch (err) {
      setError(
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Unable to load interviews.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const handleConfirm = async (interview: Interview) => {
    setBusyId(interview.id);
    try {
      const updated = await interviewService.updateInterviewStatus(interview.id, 'confirmed');
      setInterviews((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      success('Attendance confirmed', `${interview.roundName} is confirmed on your schedule.`);
    } catch {
      toastError('Could not confirm interview');
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyLink = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      success('Link copied', 'Google Meet link copied to clipboard.');
    } catch {
      toastError('Copy failed', 'Select and copy the link manually.');
    }
  };

  const handleRescheduleSubmit = async () => {
    if (!rescheduleTarget) return;
    setBusyId(rescheduleTarget.id);
    try {
      const updated = await interviewService.updateInterviewStatus(
        rescheduleTarget.id,
        'reschedule_requested',
        rescheduleNote || 'Candidate requested an alternative time slot.',
      );
      setInterviews((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      success('Reschedule requested', 'The recruiter has been notified with your note.');
      setRescheduleTarget(null);
      setRescheduleNote('');
    } catch {
      toastError('Could not request reschedule');
    } finally {
      setBusyId(null);
    }
  };

  const renderFormatIcon = (format: Interview['format']) => {
    if (format === 'video') return <Video className="h-4 w-4 text-primary" aria-hidden="true" />;
    if (format === 'phone') return <Phone className="h-4 w-4 text-primary" aria-hidden="true" />;
    return <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />;
  };

  const upcoming = interviews.filter((i) => i.status !== 'completed' && i.status !== 'cancelled');
  const past = interviews.filter((i) => i.status === 'completed' || i.status === 'cancelled');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
          Interview Schedule
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Review upcoming sessions, join Google Meet calls, confirm attendance, or request a new
          time slot if needed.
        </p>
      </div>

      {isLoading ? (
        <CardSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title="No interviews scheduled yet"
          description="When a recruiter invites you to an interview, details and confirmation controls will appear here."
        />
      ) : (
        <div className="space-y-8">
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-text">Upcoming ({upcoming.length})</h2>
            {upcoming.length === 0 ? (
              <p className="rounded-[12px] border border-border bg-surface p-6 text-sm text-text-muted">
                No upcoming interviews right now.
              </p>
            ) : (
              upcoming.map((interview) => {
                const statusMeta = INTERVIEW_STATUS_META[interview.status];
                const hasMeetLink = Boolean(interview.meetingLink);

                return (
                  <Card key={interview.id} className="p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                          <span className="text-xs font-medium text-text-subtle">
                            {interview.company}
                          </span>
                        </div>
                        <h3 className="text-lg font-semibold text-text">{interview.roundName}</h3>
                        <p className="text-sm text-text-muted">
                          {interview.jobTitle} · With {interview.interviewerName} (
                          {interview.interviewerTitle})
                        </p>
                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-sm text-text">
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <Calendar className="h-4 w-4 text-primary" aria-hidden="true" />
                            {formatDateTime(interview.scheduledAt)}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-text-muted">
                            <Clock className="h-4 w-4 text-text-subtle" aria-hidden="true" />
                            {interview.durationMinutes} min
                          </span>
                          <span className="inline-flex min-w-0 items-center gap-1.5 text-text-muted break-all">
                            {renderFormatIcon(interview.format)}
                            <span className="capitalize shrink-0">{interview.format}</span>
                            {interview.format !== 'video' && interview.locationOrLink && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{interview.locationOrLink}</span>
                              </>
                            )}
                          </span>
                        </div>

                        {/* Google Meet actions */}
                        <div className="flex flex-wrap items-center gap-2 pt-2">
                          {hasMeetLink && interview.meetingLink ? (
                            <>
                              <a
                                href={interview.meetingLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[8px] bg-primary px-3.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-primary-hover"
                              >
                                <Video className="h-4 w-4" aria-hidden="true" />
                                Join Google Meet
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                              <Button
                                size="sm"
                                variant="outline"
                                leftIcon={<Copy className="h-3.5 w-3.5" />}
                                onClick={() => void handleCopyLink(interview.meetingLink!)}
                              >
                                Copy link
                              </Button>
                              <span className="text-xs text-text-subtle break-all">
                                {interview.meetingLink}
                              </span>
                            </>
                          ) : (
                            <span className="text-xs font-medium text-text-subtle">
                              Meeting link not added yet
                            </span>
                          )}
                        </div>

                        {interview.notes && (
                          <p className="mt-2 rounded-[8px] bg-bg-page px-3.5 py-2.5 text-xs leading-relaxed text-text-muted">
                            <span className="font-semibold text-text">Prep notes: </span>
                            {interview.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-2">
                        {interview.status !== 'confirmed' && (
                          <Button
                            size="sm"
                            variant="primary"
                            leftIcon={<CheckCircle2 className="h-4 w-4" />}
                            isLoading={busyId === interview.id}
                            onClick={() => void handleConfirm(interview)}
                          >
                            Confirm slot
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setRescheduleTarget(interview);
                            setRescheduleNote(interview.candidateResponseNote ?? '');
                          }}
                        >
                          Request reschedule
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </section>

          {past.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-text">Past Sessions ({past.length})</h2>
              {past.map((interview) => (
                <Card key={interview.id} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-text">{interview.roundName}</p>
                      <p className="text-xs text-text-muted">
                        {interview.jobTitle} · {formatDateTime(interview.scheduledAt)}
                      </p>
                      {!interview.meetingLink && (
                        <p className="mt-1 text-xs text-text-subtle">Meeting link not added yet</p>
                      )}
                    </div>
                    <Badge variant={INTERVIEW_STATUS_META[interview.status].variant}>
                      {INTERVIEW_STATUS_META[interview.status].label}
                    </Badge>
                  </div>
                </Card>
              ))}
            </section>
          )}
        </div>
      )}

      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Request a different time"
        description={
          rescheduleTarget
            ? `${rescheduleTarget.roundName} · ${rescheduleTarget.jobTitle}`
            : undefined
        }
        size="sm"
      >
        <div className="space-y-4">
          <Textarea
            label="Preferred availability"
            rows={3}
            placeholder="e.g. Available Tuesday or Wednesday between 10am and 2pm PT."
            value={rescheduleNote}
            onChange={(e) => setRescheduleNote(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRescheduleTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isLoading={busyId === rescheduleTarget?.id}
              onClick={() => void handleRescheduleSubmit()}
            >
              Send request
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
