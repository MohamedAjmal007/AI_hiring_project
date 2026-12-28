import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SidebarShell } from './SidebarShell';

function getPageTitle(pathname: string, isRecruiter: boolean): string {
  if (pathname.includes('/career-prep/resume-analyzer')) return 'Career Prep · Resume Analyzer';
  if (pathname.includes('/career-prep/quizzes')) return 'Career Prep · Company Quizzes';
  if (pathname.includes('/career-prep/roadmap')) return 'Career Prep · Skill Roadmap';
  if (pathname.includes('/career-prep/mock-interview')) return 'Career Prep · Mock Interview';
  if (pathname.includes('/career-prep/progress')) return 'Career Prep · My Progress';
  if (pathname.includes('/jobs/new')) return 'Create Job Posting';
  if (pathname.includes('/edit')) return 'Edit Job Posting';
  if (pathname.includes('/apply')) return 'Apply to Job';
  if (pathname.includes('/candidates/')) return 'Candidate Detail';
  if (pathname.includes('/applicants')) return 'Ranked Applicants';
  if (pathname.includes('/pipeline')) return 'Pipeline Board';
  if (pathname.includes('/analytics')) return 'Hiring Analytics';
  if (pathname.includes('/interviews')) return 'Interview Schedule';
  if (pathname.includes('/applications/')) return 'Application Tracker';
  if (pathname.includes('/applications')) return 'My Applications';
  if (pathname.includes('/resume') || pathname.includes('/profile')) return 'Profile and Resume';
  if (pathname.includes('/jobs')) return isRecruiter ? 'Manage Jobs' : 'Browse Jobs';
  return isRecruiter ? 'Recruiter Dashboard' : 'Candidate Dashboard';
}

export function AppLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const title = getPageTitle(location.pathname, user?.role === 'recruiter');

  return (
    <SidebarShell topBarTitle={title}>
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Outlet />
      </div>
    </SidebarShell>
  );
}
