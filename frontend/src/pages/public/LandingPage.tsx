import {
  ArrowRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  FileSearch,
  Kanban,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdvisoryBanner, Badge, Button, Card } from '../../components/ui';

const features = [
  {
    icon: <FileSearch className="h-5 w-5" />,
    title: 'Explainable Match Insights',
    description:
      'Review matched and missing skills alongside weighted scoring factors so every evaluation stays transparent and easy to audit.',
  },
  {
    icon: <Kanban className="h-5 w-5" />,
    title: 'Calm Hiring Pipelines',
    description:
      'Move candidates smoothly from Applied through Screening, Interview, Offer, or Rejected with full stage history and notes.',
  },
  {
    icon: <ShieldCheck className="h-5 w-5" />,
    title: 'Human-Led Decisions',
    description:
      'AI scores are strictly advisory. Recruiters and hiring managers retain complete ownership of every shortlist and hiring decision.',
  },
  {
    icon: <BarChart3 className="h-5 w-5" />,
    title: 'Actionable Hiring Analytics',
    description:
      'Track open roles, funnel conversion, time-to-hire, and skill demand trends without cluttered dashboards.',
  },
];

const steps = [
  {
    number: '01',
    title: 'Candidates apply once with clarity',
    description:
      'Upload a PDF or DOCX resume, keep a structured profile of skills and experience, and track every application stage in real time.',
  },
  {
    number: '02',
    title: 'HireSense surfaces advisory context',
    description:
      'Skills overlap, experience alignment, and work mode preferences are summarized clearly—highlighting both strengths and gaps to discuss.',
  },
  {
    number: '03',
    title: 'Recruiters lead interviews & decisions',
    description:
      'Shortlist thoughtfully, schedule structured video or phone interviews, collaborate with notes, and record clear hiring decisions.',
  },
];

export function LandingPage() {
  return (
    <div className="bg-bg-page">
      {/* Hero section */}
      <section className="border-b border-border bg-surface">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:px-8 lg:py-20 xl:grid-cols-12">
          <div className="min-w-0 xl:col-span-7">
            <Badge variant="primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Explainable AI Hiring Workspace
            </Badge>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-text sm:text-5xl lg:leading-[1.12]">
              Hire with clarity, speed, and human judgment.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-text-muted sm:text-lg">
              HireSense AI connects thoughtful candidates with structured recruiting teams. Every
              resume insight and match score is explainable and advisory—so people always make the
              final decision.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/jobs">
                <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Explore open roles
                </Button>
              </Link>
              <Link to="/register?role=recruiter">
                <Button size="lg" variant="outline">
                  Start hiring
                </Button>
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-text-muted">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                Clear status tracking
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                Bias-aware advisory scores
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
                Demo candidate & recruiter logins
              </span>
            </div>
          </div>

          {/* Calm UI Preview Card */}
          <div className="min-w-0 xl:col-span-5">
            <Card className="p-6 shadow-[var(--shadow-card-hover)]">
              <div className="flex items-center justify-between gap-2 border-b border-border pb-4">
                <div className="min-w-0">
                  <p className="text-xs font-medium tracking-wide text-text-subtle uppercase">
                    Candidate Review
                  </p>
                  <p className="mt-0.5 truncate text-base font-semibold text-text">
                    Senior Frontend Engineer
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-success-border bg-success-soft px-3 py-1 text-xs font-semibold whitespace-nowrap text-success">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  93% sample
                </span>
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-text-muted">Required Skills Overlap</span>
                    <span className="text-text">6 / 6 matched</span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-slate-100">
                    <div className="h-2 w-full rounded-full bg-primary" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-text-muted">Experience Alignment</span>
                    <span className="text-text">89%</span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-slate-100">
                    <div className="h-2 w-[89%] rounded-full bg-success" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-text-muted">Work Mode Preference</span>
                    <span className="text-text">95%</span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-slate-100">
                    <div className="h-2 w-[95%] rounded-full bg-primary" />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-1.5">
                {['React', 'TypeScript', 'Tailwind CSS', 'Accessibility', 'REST APIs'].map((skill) => (
                  <Badge key={skill} variant="success" size="xs">
                    {skill}
                  </Badge>
                ))}
              </div>

              <AdvisoryBanner
                compact
                className="mt-5"
                text="Sample analysis highlights skill overlap only. Excludes name, gender, age, photo, religion, caste, and address. Final decisions belong to the recruiter."
              />
            </Card>
          </div>
        </div>
      </section>

      {/* Metrics strip */}
      <section className="border-b border-border bg-bg-page">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-10 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div>
            <p className="text-3xl font-bold text-text">19 days</p>
            <p className="mt-1 text-sm text-text-muted">Average time to hire</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-text">100%</p>
            <p className="mt-1 text-sm text-text-muted">Human-reviewed decisions</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-text">86%</p>
            <p className="mt-1 text-sm text-text-muted">Offer acceptance benchmark</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-text">5 stages</p>
            <p className="mt-1 text-sm text-text-muted">Transparent pipeline tracking</p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-primary">Platform Features</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-text">
            Built for calm, transparent hiring workflows
          </h2>
          <p className="mt-3 text-base text-text-muted">
            Everything candidates and recruiting teams need—without overwhelming screens or opaque
            black-box scoring.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <Card key={feature.title} interactive className="flex flex-col">
              <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-primary-soft text-primary">
                {feature.icon}
              </div>
              <h3 className="mt-4 text-base font-semibold text-text">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">{feature.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-y border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold text-primary">How It Works</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-text">
              Three clear steps from application to offer
            </h2>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {steps.map((step) => (
              <div
                key={step.number}
                className="rounded-[12px] border border-border bg-bg-page p-6"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] bg-primary text-sm font-bold text-white">
                  {step.number}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-text">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dual CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="flex flex-col justify-between p-8">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-success-soft text-success">
                <Briefcase className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-xl font-semibold text-text">For Candidates</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">
                Browse curated engineering, design, and data openings, upload your resume once, and
                follow every application milestone without guesswork.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/jobs">
                <Button variant="primary">Browse Jobs</Button>
              </Link>
              <Link to="/register?role=candidate">
                <Button variant="outline">Create Candidate Account</Button>
              </Link>
            </div>
          </Card>

          <Card className="flex flex-col justify-between p-8">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-primary-soft text-primary">
                <Users className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-xl font-semibold text-text">For Recruiters</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">
                Publish roles, review advisory skill-match breakdowns, coordinate interviews, and
                manage your entire hiring pipeline in one workspace.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/login">
                <Button variant="primary">Try Recruiter Demo</Button>
              </Link>
              <Link to="/register?role=recruiter">
                <Button variant="outline">Create Recruiter Account</Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
