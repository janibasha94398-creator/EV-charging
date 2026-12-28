import { Link } from 'react-router-dom';
import { ShieldAlert, Compass } from 'lucide-react';

export function UnauthorizedPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center bg-white px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <h1 className="mt-5 text-3xl font-bold text-ink">Access Restricted</h1>
      <p className="mt-2 max-w-md text-sm text-ink-secondary">
        You do not have permission to view this page with your current account role.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="btn-primary">Go Home</Link>
        <Link to="/login" className="btn-secondary">Switch Account</Link>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center bg-white px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-brand">
        <Compass className="h-8 w-8" />
      </div>
      <h1 className="mt-5 text-3xl font-bold text-ink">Page Not Found</h1>
      <p className="mt-2 max-w-md text-sm text-ink-secondary">
        The page you are looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="btn-primary">Back to Home</Link>
        <Link to="/find-charging" className="btn-secondary">Find Charging</Link>
      </div>
    </div>
  );
}
