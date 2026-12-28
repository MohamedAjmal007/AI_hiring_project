import {
  BarChart3,
  BookOpenCheck,
  Briefcase,
  Calendar,
  FileSearch,
  FileText,
  Home,
  Kanban,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  MessageSquareText,
  RotateCcw,
  Sparkles,
  TrendingUp,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { cn } from '../../utils';
import { Badge, Button } from '../ui';
import { BrandLogo } from './BrandLogo';

interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
  end?: boolean;
  onClick?: () => void;
}

const candidatePrimaryNav: NavItem[] = [
  { label: 'Dashboard', to: '/candidate/dashboard', icon: <LayoutDashboard className="h-[18px] w-[18px]" />, end: true },
  { label: 'Browse Jobs', to: '/jobs', icon: <Briefcase className="h-[18px] w-[18px]" /> },
  { label: 'My Applications', to: '/candidate/applications', icon: <FileText className="h-[18px] w-[18px]" /> },
  { label: 'Interviews', to: '/candidate/interviews', icon: <Calendar className="h-[18px] w-[18px]" /> },
  { label: 'Profile and Resume', to: '/candidate/profile', icon: <UserCircle2 className="h-[18px] w-[18px]" /> },
];

const candidateCareerPrepNav: NavItem[] = [
  { label: 'Resume Analyzer', to: '/candidate/career-prep/resume-analyzer', icon: <FileSearch className="h-[18px] w-[18px]" /> },
  { label: 'Company Quizzes', to: '/candidate/career-prep/quizzes', icon: <BookOpenCheck className="h-[18px] w-[18px]" /> },
  { label: 'Skill Roadmap', to: '/candidate/career-prep/roadmap', icon: <Map className="h-[18px] w-[18px]" /> },
  { label: 'Mock Interview', to: '/candidate/career-prep/mock-interview', icon: <MessageSquareText className="h-[18px] w-[18px]" /> },
  { label: 'My Progress', to: '/candidate/career-prep/progress', icon: <TrendingUp className="h-[18px] w-[18px]" /> },
];

const recruiterNav: NavItem[] = [
  { label: 'Dashboard', to: '/recruiter/dashboard', icon: <LayoutDashboard className="h-[18px] w-[18px]" />, end: true },
  { label: 'Jobs', to: '/recruiter/jobs', icon: <Briefcase className="h-[18px] w-[18px]" /> },
  { label: 'Applicants', to: '/recruiter/applicants', icon: <Users className="h-[18px] w-[18px]" /> },
  { label: 'Pipeline', to: '/recruiter/pipeline', icon: <Kanban className="h-[18px] w-[18px]" /> },
  { label: 'Interviews', to: '/recruiter/interviews', icon: <Calendar className="h-[18px] w-[18px]" /> },
  { label: 'Analytics', to: '/recruiter/analytics', icon: <BarChart3 className="h-[18px] w-[18px]" /> },
];

export function SidebarShell({
  children,
  topBarTitle,
  showFooter = false,
}: {
  children: ReactNode;
  topBarTitle?: string;
  showFooter?: boolean;
}) {
  const { user, isAuthenticated, logout, resetDemo } = useAuth();
  const { info } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const handleHowItWorksClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setDrawerOpen(false);
    if (location.pathname === '/') {
      window.history.replaceState(null, '', '/#how-it-works');
      const target = document.getElementById('how-it-works');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      navigate('/#how-it-works');
      window.setTimeout(() => {
        document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleResetDemo = async () => {
    await resetDemo();
    info('Demo data reset', 'Sample jobs, applications, interviews, and practice data restored.');
    navigate('/login');
  };

  const navLinkClass = (isActive: boolean) =>
    cn(
      'flex items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-medium transition-colors',
      isActive
        ? 'bg-primary-soft text-primary'
        : 'text-text-muted hover:bg-sidebar-hover hover:text-text',
    );

  const renderSidebarContent = (isDrawer = false) => (
    <div className="flex h-full w-full flex-col border-r border-sidebar-border bg-sidebar text-text">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-5">
        <BrandLogo
          to={
            user?.role === 'recruiter'
              ? '/recruiter/dashboard'
              : user?.role === 'candidate'
                ? '/candidate/dashboard'
                : '/'
          }
          tone="dark"
        />
        {isDrawer && (
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-text-muted hover:bg-sidebar-hover hover:text-text"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Scrollable navigation area */}
      <nav
        aria-label={isDrawer ? 'Mobile navigation' : 'Primary sidebar navigation'}
        className="thin-scroll flex-1 overflow-y-auto px-3 py-4"
      >
        {!isAuthenticated || !user ? (
          <div className="space-y-1">
            <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-text-subtle uppercase">
              Explore
            </p>
            <NavLink to="/" end className={({ isActive }) => navLinkClass(isActive && !location.hash)}>
              <Home className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span>Home</span>
            </NavLink>
            <NavLink to="/jobs" className={({ isActive }) => navLinkClass(isActive)}>
              <Briefcase className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span>Browse Jobs</span>
            </NavLink>
            <a
              href="/#how-it-works"
              onClick={handleHowItWorksClick}
              className={navLinkClass(location.pathname === '/' && location.hash === '#how-it-works')}
            >
              <Sparkles className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span>How it works</span>
            </a>
          </div>
        ) : user.role === 'candidate' ? (
          <div className="space-y-6">
            <div className="space-y-1">
              <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-text-subtle uppercase">
                Candidate
              </p>
              {candidatePrimaryNav.map((item) => {
                const isProfileGroup =
                  item.to === '/candidate/profile' && location.pathname === '/candidate/resume';
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => navLinkClass(isActive || isProfileGroup)}
                  >
                    <span className="shrink-0">{item.icon}</span>
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>

            <div className="space-y-1 border-t border-border pt-4">
              <p className="mb-2 flex items-center justify-between px-3 text-[11px] font-semibold tracking-wider text-text-subtle uppercase">
                <span>Career Prep</span>
                <span className="rounded-full bg-bg-page px-1.5 py-0.5 text-[10px] font-medium tracking-normal text-text-subtle normal-case">
                  Private
                </span>
              </p>
              {candidateCareerPrepNav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => navLinkClass(isActive)}
                >
                  <span className="shrink-0">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-text-subtle uppercase">
              Recruiter Workspace
            </p>
            {recruiterNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => navLinkClass(isActive)}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </NavLink>
            ))}
          </div>
        )}
      </nav>

      {/* Bottom account / auth section */}
      <div className="shrink-0 border-t border-sidebar-border p-4">
        {!isAuthenticated || !user ? (
          <div className="flex flex-col gap-2">
            <Link
              to="/login"
              className={cn(
                'flex h-10 items-center justify-center rounded-[8px] px-3 text-sm font-semibold transition-colors',
                location.pathname === '/login'
                  ? 'bg-primary-soft text-primary'
                  : 'text-text-muted hover:bg-sidebar-hover hover:text-text',
              )}
            >
              Sign in
            </Link>
            <Link to="/register" className="block">
              <Button variant="primary" className="w-full">
                Get started
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 rounded-[10px] bg-bg-page px-3 py-2.5">
              <div
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary-border bg-primary-soft text-xs font-bold text-primary"
              >
                {user.avatarInitials}
              </div>
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-sm font-semibold text-text">{user.name}</p>
                <p className="truncate text-xs text-text-muted capitalize">
                  {user.company ?? user.role}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[8px] border border-border bg-surface px-3 text-xs font-semibold text-text-muted transition-colors hover:bg-sidebar-hover hover:text-text"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Logout
              </button>
              <button
                type="button"
                onClick={() => void handleResetDemo()}
                title="Reset demo data"
                aria-label="Reset demo data"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-border bg-surface text-text-muted transition-colors hover:bg-sidebar-hover hover:text-text"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-bg-page text-text">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Fixed 260px desktop sidebar (>= 1024px) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[260px] lg:block">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile drawer (< 1024px) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Dismiss navigation drawer"
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 h-full w-[260px] max-w-[85vw] shadow-[var(--shadow-modal)]">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main wrapper cleanly offset so content never sits under fixed sidebar */}
      <div className="flex min-h-screen flex-col lg:pl-[260px]">
        {/* Mobile header bar (< 1024px) */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface px-4 sm:px-6 lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-border text-text hover:bg-sidebar-hover"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <BrandLogo to="/" tone="dark" />
          </div>
          {isAuthenticated && user ? (
            <Badge variant={user.role === 'recruiter' ? 'primary' : 'success'} size="xs">
              {user.role === 'recruiter' ? 'Recruiter' : 'Candidate'}
            </Badge>
          ) : (
            <Link to="/login" className="text-sm font-semibold text-primary hover:text-primary-hover">
              Sign in
            </Link>
          )}
        </header>

        {/* Optional subtle page context header on desktop for authenticated routes */}
        {topBarTitle && (
          <div className="hidden h-14 items-center justify-between border-b border-border bg-surface px-8 lg:flex">
            <span className="text-sm font-semibold text-text">{topBarTitle}</span>
            {user && (
              <div className="flex items-center gap-2.5">
                <Badge variant={user.role === 'recruiter' ? 'primary' : 'success'} size="xs">
                  {user.role === 'recruiter' ? 'Recruiter' : 'Candidate'}
                </Badge>
                <span className="text-xs text-text-muted">{user.email}</span>
              </div>
            )}
          </div>
        )}

        <main id="main-content" className="flex-1">
          {children}
        </main>

        {showFooter && (
          <footer className="border-t border-border bg-surface">
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
                <div className="lg:col-span-2">
                  <BrandLogo to="/" tone="dark" />
                  <p className="mt-3 max-w-md text-sm leading-relaxed text-text-muted">
                    Calm, explainable hiring and private Career Prep. AI insights are sample
                    advisory analyses—human recruiters make every hiring decision.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-text">Explore</h3>
                  <ul className="mt-3 space-y-2 text-sm text-text-muted">
                    <li>
                      <Link to="/jobs" className="hover:text-primary">
                        Browse open roles
                      </Link>
                    </li>
                    <li>
                      <a href="/#features" className="hover:text-primary">
                        Platform features
                      </a>
                    </li>
                    <li>
                      <a href="/#how-it-works" onClick={handleHowItWorksClick} className="hover:text-primary">
                        How it works
                      </a>
                    </li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-text">Get started</h3>
                  <ul className="mt-3 space-y-2 text-sm text-text-muted">
                    <li>
                      <Link to="/login" className="hover:text-primary">
                        Sign in
                      </Link>
                    </li>
                    <li>
                      <Link to="/register?role=candidate" className="hover:text-primary">
                        Candidate signup
                      </Link>
                    </li>
                    <li>
                      <Link to="/register?role=recruiter" className="hover:text-primary">
                        Recruiter signup
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>
              <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-border pt-6 text-xs text-text-subtle sm:flex-row sm:items-center">
                <p>© 2026 HireSense AI. Excludes name, gender, age, photo, religion, caste, and address from scoring.</p>
                <p>Sample analysis · Human-led hiring</p>
              </div>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
