import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Card } from '../../components/ui';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-xl items-center justify-center px-4 py-16">
      <Card className="w-full p-8 text-center sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-5 text-sm font-semibold text-primary">Error 404</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-text">Page not found</h1>
        <p className="mt-3 text-sm leading-relaxed text-text-muted">
          The page you are looking for does not exist or may have moved. Head back to the homepage
          or browse open positions.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link to="/">
            <Button variant="primary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to Home
            </Button>
          </Link>
          <Link to="/jobs">
            <Button variant="outline">Browse Jobs</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
