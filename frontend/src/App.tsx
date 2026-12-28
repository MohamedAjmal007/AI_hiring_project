import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { PublicLayout } from './components/layout/PublicLayout';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ApplicationDetailPage } from './pages/candidate/ApplicationDetailPage';
import { ApplyJobPage } from './pages/candidate/ApplyJobPage';
import { CandidateDashboardPage } from './pages/candidate/CandidateDashboardPage';
import { CandidateInterviewsPage } from './pages/candidate/CandidateInterviewsPage';
import { MyApplicationsPage } from './pages/candidate/MyApplicationsPage';
import { ProfileAndResumePage } from './pages/candidate/ProfileAndResumePage';
import { CompanyQuizzesPage } from './pages/career-prep/CompanyQuizzesPage';
import { MockInterviewPage } from './pages/career-prep/MockInterviewPage';
import { MyProgressPage } from './pages/career-prep/MyProgressPage';
import { QuizRunnerPage } from './pages/career-prep/QuizRunnerPage';
import { ResumeAnalyzerPage } from './pages/career-prep/ResumeAnalyzerPage';
import { SkillRoadmapPage } from './pages/career-prep/SkillRoadmapPage';
import { JobDetailsPage } from './pages/public/JobDetailsPage';
import { JobsListPage } from './pages/public/JobsListPage';
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { NotFoundPage } from './pages/public/NotFoundPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { AnalyticsPage } from './pages/recruiter/AnalyticsPage';
import { ApplicantsPage } from './pages/recruiter/ApplicantsPage';
import { CandidateDetailPage } from './pages/recruiter/CandidateDetailPage';
import { JobFormPage } from './pages/recruiter/JobFormPage';
import { ManageJobsPage } from './pages/recruiter/ManageJobsPage';
import { PipelineBoardPage } from './pages/recruiter/PipelineBoardPage';
import { RecruiterDashboardPage } from './pages/recruiter/RecruiterDashboardPage';
import { RecruiterInterviewsPage } from './pages/recruiter/RecruiterInterviewsPage';
import { pingHealthSilent } from './services';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [pathname, hash]);
  return null;
}

export default function App() {
  useEffect(() => {
    // Silently wake a sleeping backend when the app opens
    pingHealthSilent();
  }, []);

  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* Public routes (now also inside 260px white left sidebar) */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/jobs" element={<JobsListPage />} />
              <Route path="/jobs/:id" element={<JobDetailsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            {/* Candidate routes */}
            <Route element={<ProtectedRoute allowedRole="candidate" />}>
              <Route element={<AppLayout />}>
                <Route path="/candidate/dashboard" element={<CandidateDashboardPage />} />
                <Route path="/candidate/profile" element={<ProfileAndResumePage />} />
                <Route path="/candidate/resume" element={<ProfileAndResumePage />} />
                <Route path="/candidate/jobs/:id/apply" element={<ApplyJobPage />} />
                <Route path="/candidate/applications" element={<MyApplicationsPage />} />
                <Route path="/candidate/applications/:id" element={<ApplicationDetailPage />} />
                <Route path="/candidate/interviews" element={<CandidateInterviewsPage />} />

                {/* Private Career Prep suite */}
                <Route
                  path="/candidate/career-prep/resume-analyzer"
                  element={<ResumeAnalyzerPage />}
                />
                <Route
                  path="/candidate/career-prep/quizzes"
                  element={<CompanyQuizzesPage />}
                />
                <Route
                  path="/candidate/career-prep/quizzes/:companyId"
                  element={<QuizRunnerPage />}
                />
                <Route
                  path="/candidate/career-prep/roadmap"
                  element={<SkillRoadmapPage />}
                />
                <Route
                  path="/candidate/career-prep/mock-interview"
                  element={<MockInterviewPage />}
                />
                <Route
                  path="/candidate/career-prep/progress"
                  element={<MyProgressPage />}
                />
              </Route>
            </Route>

            {/* Recruiter routes */}
            <Route element={<ProtectedRoute allowedRole="recruiter" />}>
              <Route element={<AppLayout />}>
                <Route path="/recruiter/dashboard" element={<RecruiterDashboardPage />} />
                <Route path="/recruiter/jobs" element={<ManageJobsPage />} />
                <Route path="/recruiter/jobs/new" element={<JobFormPage />} />
                <Route path="/recruiter/jobs/:id/edit" element={<JobFormPage />} />
                <Route path="/recruiter/applicants" element={<ApplicantsPage />} />
                <Route path="/recruiter/jobs/:id/applicants" element={<ApplicantsPage />} />
                <Route path="/recruiter/candidates/:id" element={<CandidateDetailPage />} />
                <Route path="/recruiter/pipeline" element={<PipelineBoardPage />} />
                <Route path="/recruiter/interviews" element={<RecruiterInterviewsPage />} />
                <Route path="/recruiter/analytics" element={<AnalyticsPage />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
