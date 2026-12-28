import { zodResolver } from '@hookform/resolvers/zod';
import {
  Calendar,
  Clock,
  Copy,
  Edit2,
  ExternalLink,
  MapPin,
  Phone,
  PlusCircle,
  Video,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Select,
  Textarea,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { interviewSchema, type InterviewFormValues } from '../../schemas';
import { applicationService, interviewService, type ApplicationWithJob } from '../../services';
import type { Interview, InterviewStatus } from '../../types';
import {
  formatDateTime,
  GOOGLE_MEET_NEW_URL,
  INTERVIEW_STATUS_META,
  normalizeGoogleMeetLink,
} from '../../utils';

export function RecruiterInterviewsPage() {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [applications, setApplications] = useState<ApplicationWithJob[]>([]);
  const [appsError, setAppsError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editLinkTarget, setEditLinkTarget] = useState<Interview | null>(null);
  const [editLinkValue, setEditLinkValue] = useState('');
  const [editLinkError, setEditLinkError] = useState<string | null>(null);
  const [isSavingLink, setIsSavingLink] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<InterviewFormValues>({
    resolver: zodResolver(interviewSchema),
    defaultValues: {
      applicationId: '',
      roundName: 'Technical Interview',
      interviewerName: user?.name ?? '',
      interviewerTitle: user?.title ?? 'Technical Recruiter',
      scheduledAt: '2027-01-06T10:00',
      durationMinutes: 45,
      format: 'video',
      locationOrLink: '',
      meetingLink: '',
      notes: '',
    },
  });

  const selectedFormat = useWatch({ control, name: 'format', defaultValue: 'video' });

  const loadApplications = async () => {
    setAppsError(null);
    try {
      const appData = await applicationService.listAllApplications({ sort: 'newest' });
      setApplications(appData);
    } catch (err) {
      setAppsError(
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Unable to load candidate applications.',
      );
    }
  };

  const load = async () => {
    setIsLoading(true);
    setError(null);
    setAppsError(null);
    try {
      const [intData, appData] = await Promise.all([
        interviewService.listInterviews(),
        applicationService.listAllApplications({ sort: 'newest' }),
      ]);
      setInterviews(intData);
      setApplications(appData);
    } catch (err) {
      setError(
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Unable to load interview schedule.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  const openScheduleModal = () => {
    setModalOpen(true);
    if (applications.length === 0 || appsError) {
      void loadApplications();
    }
  };

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    const appParam = searchParams.get('applicationId');
    if (appParam) {
      setValue('applicationId', appParam);
      setModalOpen(true);
    }
  }, [searchParams, setValue]);

  const onSchedule = async (values: InterviewFormValues) => {
    if (!user) return;
    try {
      const created = await interviewService.scheduleInterview(values, user);
      setInterviews((prev) =>
        [...prev, created].sort(
          (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
        ),
      );
      success('Interview scheduled', `Invite prepared for ${created.candidateName}.`);
      setModalOpen(false);
      reset({
        applicationId: '',
        roundName: 'Technical Interview',
        interviewerName: user.name,
        interviewerTitle: user.title,
        scheduledAt: '2027-01-06T10:00',
        durationMinutes: 45,
        format: 'video',
        locationOrLink: '',
        meetingLink: '',
        notes: '',
      });
      if (searchParams.has('applicationId')) {
        setSearchParams({});
      }
    } catch (err) {
      toastError(
        'Could not schedule interview',
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Please check all fields.',
      );
    }
  };

  const openEditLink = (interview: Interview) => {
    setEditLinkTarget(interview);
    setEditLinkValue(interview.meetingLink ?? '');
    setEditLinkError(null);
  };

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editLinkTarget) return;
    const check = normalizeGoogleMeetLink(editLinkValue);
    if (check.error) {
      setEditLinkError(check.error);
      return;
    }

    setIsSavingLink(true);
    setEditLinkError(null);
    try {
      const updated = await interviewService.updateMeetingLink(editLinkTarget.id, check.value);
      setInterviews((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      success(
        check.value ? 'Google Meet link saved' : 'Meeting link cleared',
        check.value
          ? `Link updated for ${editLinkTarget.candidateName}.`
          : `Removed meeting link for ${editLinkTarget.candidateName}.`,
      );
      setEditLinkTarget(null);
    } catch (err) {
      setEditLinkError(
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Could not save Google Meet link.',
      );
    } finally {
      setIsSavingLink(false);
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

  const handleStatusChange = async (interview: Interview, status: InterviewStatus) => {
    try {
      const updated = await interviewService.updateInterviewStatus(interview.id, status);
      setInterviews((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      success('Status updated', `${interview.candidateName} marked as ${INTERVIEW_STATUS_META[status].label}.`);
    } catch {
      toastError('Could not update interview status');
    }
  };

  const renderFormatIcon = (format: Interview['format']) => {
    if (format === 'video') return <Video className="h-4 w-4 text-primary" aria-hidden="true" />;
    if (format === 'phone') return <Phone className="h-4 w-4 text-primary" aria-hidden="true" />;
    return <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
            Interview Schedule
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Coordinate candidate interviews, add Google Meet links, and keep prep notes organized.
          </p>
        </div>
        <Button
          variant="primary"
          leftIcon={<PlusCircle className="h-4 w-4" />}
          onClick={openScheduleModal}
          disabled={Boolean(error)}
        >
          Schedule Interview
        </Button>
      </div>

      {isLoading ? (
        <CardSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title="No interviews scheduled"
          description="Schedule your first screening or technical interview to coordinate with candidates."
          action={
            <Button size="sm" onClick={openScheduleModal}>
              Schedule Interview
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {interviews.map((interview) => {
            const isClosed =
              interview.status === 'cancelled' || interview.status === 'completed';
            const hasMeetLink = Boolean(interview.meetingLink);

            return (
              <Card key={interview.id} className="p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={INTERVIEW_STATUS_META[interview.status].variant}>
                        {INTERVIEW_STATUS_META[interview.status].label}
                      </Badge>
                      <span className="text-xs font-medium text-text-subtle">
                        {interview.jobTitle}
                      </span>
                    </div>
                    <h2 className="text-lg font-semibold text-text">
                      {interview.roundName} —{' '}
                      <Link
                        to={`/recruiter/candidates/${interview.applicationId}`}
                        className="text-primary hover:text-primary-hover"
                      >
                        {interview.candidateName}
                      </Link>
                    </h2>
                    <p className="text-sm text-text-muted">
                      Interviewer: {interview.interviewerName} ({interview.interviewerTitle})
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

                    {/* Google Meet link actions */}
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      {hasMeetLink && interview.meetingLink ? (
                        <>
                          {!isClosed && (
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
                          )}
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
                      <Button
                        size="sm"
                        variant="ghost"
                        leftIcon={<Edit2 className="h-3.5 w-3.5" />}
                        onClick={() => openEditLink(interview)}
                      >
                        Edit link
                      </Button>
                    </div>

                    {interview.candidateResponseNote && (
                      <p className="mt-2 rounded-[8px] border border-warning-border bg-warning-soft px-3.5 py-2 text-xs text-text">
                        <span className="font-semibold">Candidate note: </span>
                        {interview.candidateResponseNote}
                      </p>
                    )}
                  </div>

                  <div className="w-full shrink-0 sm:w-48">
                    <Select
                      label="Update status"
                      value={interview.status}
                      onChange={(e) =>
                        void handleStatusChange(interview, e.target.value as InterviewStatus)
                      }
                    >
                      <option value="scheduled">Scheduled</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="reschedule_requested">Reschedule Requested</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </Select>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Schedule Interview Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule Interview"
        description="Scheduling automatically advances Applied or Screening candidates to the Interview stage."
        size="md"
      >
        <form onSubmit={handleSubmit(onSchedule)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Select
              label="Candidate & role"
              required
              disabled={applications.length === 0}
              error={errors.applicationId?.message}
              {...register('applicationId')}
            >
              <option value="">
                {applications.length === 0
                  ? 'No candidate applications available'
                  : 'Select candidate application...'}
              </option>
              {applications.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.candidateName} — {app.job?.title ?? 'Role'} ({app.stage})
                </option>
              ))}
            </Select>
            {appsError && (
              <div className="flex items-center justify-between gap-2 text-xs text-danger">
                <span>{appsError}</span>
                <button
                  type="button"
                  onClick={() => void loadApplications()}
                  className="cursor-pointer font-semibold underline"
                >
                  Retry
                </button>
              </div>
            )}
          </div>

          <Input
            label="Interview round name"
            placeholder="e.g. Hiring Manager Screen, Technical Pairing"
            required
            error={errors.roundName?.message}
            {...register('roundName')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Interviewer name"
              required
              error={errors.interviewerName?.message}
              {...register('interviewerName')}
            />
            <Input
              label="Interviewer title"
              required
              error={errors.interviewerTitle?.message}
              {...register('interviewerTitle')}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Input
                label="Date & time"
                type="datetime-local"
                required
                error={errors.scheduledAt?.message}
                {...register('scheduledAt')}
              />
            </div>
            <Input
              label="Duration (min)"
              type="number"
              min={15}
              max={180}
              required
              error={errors.durationMinutes?.message}
              {...register('durationMinutes', { valueAsNumber: true })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Select label="Format" required error={errors.format?.message} {...register('format')}>
              <option value="video">Video call</option>
              <option value="phone">Phone call</option>
              <option value="onsite">On-site</option>
            </Select>
            {selectedFormat !== 'video' && (
              <div className="sm:col-span-2">
                <Input
                  label={selectedFormat === 'phone' ? 'Phone number' : 'Office location / room'}
                  placeholder={selectedFormat === 'phone' ? '+1 (555) 123-4567' : 'Floor 3, Room B'}
                  error={errors.locationOrLink?.message}
                  {...register('locationOrLink')}
                />
              </div>
            )}
          </div>

          <div className="space-y-2 rounded-[10px] border border-border bg-bg-page p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-text">Google Meet</span>
              <a
                href={GOOGLE_MEET_NEW_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-primary-border bg-surface px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary-soft"
              >
                <Video className="h-3.5 w-3.5" aria-hidden="true" />
                Create new meeting
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
            <Input
              label="Google Meet link"
              type="text"
              placeholder="https://meet.google.com/abc-defg-hij"
              hint="Optional now — you can paste or edit the link anytime from the interview card."
              error={errors.meetingLink?.message}
              {...register('meetingLink')}
            />
          </div>

          <Textarea
            label="Prep notes (visible to candidate)"
            rows={3}
            placeholder="Share agenda, topics to discuss, and who they will meet..."
            error={errors.notes?.message}
            {...register('notes')}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              disabled={applications.length === 0}
            >
              Send invite
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Google Meet Link Modal */}
      <Modal
        open={Boolean(editLinkTarget)}
        onClose={() => setEditLinkTarget(null)}
        title="Edit Google Meet link"
        description={
          editLinkTarget
            ? `${editLinkTarget.roundName} — ${editLinkTarget.candidateName}`
            : undefined
        }
        size="sm"
      >
        <form onSubmit={(e) => void handleSaveLink(e)} className="space-y-4" noValidate>
          <div className="flex justify-end">
            <a
              href={GOOGLE_MEET_NEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-primary-border bg-primary-soft px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
            >
              <Video className="h-3.5 w-3.5" aria-hidden="true" />
              Create new meeting
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
          <Input
            label="Google Meet link"
            type="text"
            placeholder="https://meet.google.com/abc-defg-hij"
            hint="Leave empty to clear the link. https:// is added automatically if missing."
            value={editLinkValue}
            onChange={(e) => {
              setEditLinkValue(e.target.value);
              if (editLinkError) setEditLinkError(null);
            }}
            error={editLinkError ?? undefined}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditLinkTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSavingLink}>
              Save link
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
