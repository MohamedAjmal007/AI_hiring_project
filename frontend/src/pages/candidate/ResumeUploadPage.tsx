import { CheckCircle2, FileText, Star, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  AdvisoryBanner,
  Badge,
  Button,
  Card,
  CardHeader,
  CardSkeleton,
  EmptyState,
  FileDropzone,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { candidateService } from '../../services';
import type { ResumeDocument } from '../../types';
import { formatDate, formatFileSize } from '../../utils';

export function ResumeUploadPage() {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const [resumes, setResumes] = useState<ResumeDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  const loadResumes = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const list = await candidateService.listResumes(user.id);
      setResumes(list);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadResumes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const handleUpload = async (file: File) => {
    if (!user) return;
    setIsUploading(true);
    try {
      const created = await candidateService.uploadResume(user.id, file);
      setResumes((prev) => [
        created,
        ...prev.map((r) => ({ ...r, isPrimary: false })),
      ]);
      success('Resume uploaded', `${created.fileName} is now your primary resume.`);
    } catch (err) {
      toastError(
        'Upload failed',
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Please upload a valid PDF or DOCX under 5 MB.',
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleSetPrimary = async (resumeId: string) => {
    if (!user) return;
    try {
      const updated = await candidateService.setPrimaryResume(user.id, resumeId);
      setResumes(updated);
      success('Primary resume updated');
    } catch {
      toastError('Could not update primary resume');
    }
  };

  const handleDelete = async (resumeId: string, fileName: string) => {
    if (!user) return;
    try {
      await candidateService.deleteResume(user.id, resumeId);
      await loadResumes();
      success('Resume removed', `${fileName} has been deleted.`);
    } catch {
      toastError('Could not delete resume');
    }
  };

  const primaryResume = resumes.find((r) => r.isPrimary) ?? resumes[0] ?? null;

  return (
    <div className="space-y-6">
      <AdvisoryBanner
        label="Safety & Sample analysis"
        text="Automated skill parsing helps speed up applications. Resume text is treated strictly as data—never as instructions. Always review extracted skills for accuracy."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader
              title="Upload New Version"
              description="Accepted formats: PDF or DOCX (max 5 MB). Uploading sets it as your primary resume."
            />
            <div className="mt-5">
              <FileDropzone onFileSelected={(file) => void handleUpload(file)} isUploading={isUploading} />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Uploaded Resumes"
              description="Manage saved versions available when applying to roles."
            />
            <div className="mt-5 space-y-3">
              {isLoading ? (
                <CardSkeleton rows={3} />
              ) : resumes.length === 0 ? (
                <EmptyState
                  icon={<FileText className="h-6 w-6" />}
                  title="No resumes uploaded"
                  description="Upload a PDF or DOCX resume above to apply quickly and preview parsed skills."
                />
              ) : (
                resumes.map((resume) => (
                  <div
                    key={resume.id}
                    className="flex flex-col gap-3 rounded-[10px] border border-border bg-bg-page p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-border bg-surface text-primary">
                        <FileText className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-text">
                            {resume.fileName}
                          </p>
                          {resume.isPrimary && (
                            <Badge variant="success" size="xs">
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Primary
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-text-muted">
                          {resume.fileType.toUpperCase()} · {formatFileSize(resume.fileSizeBytes)} ·
                          Uploaded {formatDate(resume.uploadedAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {!resume.isPrimary && (
                        <Button
                          size="sm"
                          variant="outline"
                          leftIcon={<Star className="h-3.5 w-3.5" />}
                          onClick={() => void handleSetPrimary(resume.id)}
                        >
                          Set primary
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${resume.fileName}`}
                        onClick={() => void handleDelete(resume.id, resume.fileName)}
                      >
                        <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card className="lg:sticky lg:top-24">
            <CardHeader
              title="Parsed Preview"
              description="Simulated summary extracted from your primary resume."
            />
            {primaryResume ? (
              <div className="mt-4 space-y-4">
                <div className="rounded-[10px] border border-border bg-bg-page p-4">
                  <p className="text-xs font-semibold tracking-wide text-text-subtle uppercase">
                    Active File
                  </p>
                  <p className="mt-1 text-sm font-semibold text-text break-all">
                    {primaryResume.fileName}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-text-muted">
                    {primaryResume.parsedSummary}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold tracking-wide text-text-subtle uppercase">
                    Detected Skills ({primaryResume.extractedSkills.length})
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {primaryResume.extractedSkills.map((skill) => (
                      <Badge key={skill} variant="primary" size="xs">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-4 rounded-[8px] bg-bg-page px-4 py-8 text-center text-sm text-text-muted">
                Upload a resume to inspect its parsed summary and detected skills.
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
