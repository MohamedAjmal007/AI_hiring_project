import { FileText, UserCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { cn } from '../../utils';
import { CandidateProfilePage } from './CandidateProfilePage';
import { ResumeUploadPage } from './ResumeUploadPage';

export function ProfileAndResumePage() {
  const location = useLocation();
  const [tab, setTab] = useState<'profile' | 'resume'>(() =>
    location.pathname.includes('/resume') ? 'resume' : 'profile',
  );

  useEffect(() => {
    setTab(location.pathname.includes('/resume') ? 'resume' : 'profile');
  }, [location.pathname]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
            Profile and Resume
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Manage your candidate details, core skills, and saved resumes in one place.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Profile and resume sections"
          className="inline-flex rounded-[10px] border border-border bg-surface p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'profile'}
            onClick={() => setTab('profile')}
            className={cn(
              'inline-flex cursor-pointer items-center gap-2 rounded-[8px] px-3.5 py-2 text-sm font-medium transition-colors',
              tab === 'profile'
                ? 'bg-primary-soft text-primary'
                : 'text-text-muted hover:bg-sidebar-hover hover:text-text',
            )}
          >
            <UserCircle2 className="h-4 w-4" aria-hidden="true" />
            Profile Details
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'resume'}
            onClick={() => setTab('resume')}
            className={cn(
              'inline-flex cursor-pointer items-center gap-2 rounded-[8px] px-3.5 py-2 text-sm font-medium transition-colors',
              tab === 'resume'
                ? 'bg-primary-soft text-primary'
                : 'text-text-muted hover:bg-sidebar-hover hover:text-text',
            )}
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            Resumes & Parsing
          </button>
        </div>
      </div>

      {tab === 'profile' ? <CandidateProfilePage /> : <ResumeUploadPage />}
    </div>
  );
}
