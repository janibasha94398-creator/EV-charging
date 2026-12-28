import { Link } from 'react-router-dom';
import { Mail, MapPin, ShieldCheck } from 'lucide-react';
import Logo from '../common/Logo';

export default function Footer() {
  return (
    <footer className="border-t border-line bg-surface-secondary">
      <div className="container-page py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Logo />
            <p className="text-sm leading-relaxed text-ink-secondary">
              India&apos;s community-driven peer-to-peer EV charging network connecting EV owners with verified charging facilities.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-3 py-1 text-xs font-medium text-brand-dark">
              <ShieldCheck className="h-3.5 w-3.5" />
              Safety-First Verification
            </div>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-ink">Platform</h4>
            <ul className="space-y-2 text-sm text-ink-secondary">
              <li><Link to="/" className="hover:text-brand">Home</Link></li>
              <li><Link to="/find-charging" className="hover:text-brand">Find Charging</Link></li>
              <li><Link to="/become-provider" className="hover:text-brand">Become a Provider</Link></li>
              <li><Link to="/about" className="hover:text-brand">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-brand">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-ink">Accounts</h4>
            <ul className="space-y-2 text-sm text-ink-secondary">
              <li><Link to="/login" className="hover:text-brand">Login</Link></li>
              <li><Link to="/register" className="hover:text-brand">Register as EV Owner</Link></li>
              <li><Link to="/register?role=provider" className="hover:text-brand">Register as Provider</Link></li>
              <li><Link to="/forgot-password" className="hover:text-brand">Reset Password</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-ink">Contact</h4>
            <ul className="space-y-2.5 text-sm text-ink-secondary">
              <li className="flex items-start gap-2">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <span>support@chargeshare.in</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <span>Serving EV communities across India</span>
              </li>
            </ul>
            <p className="mt-4 text-xs text-ink-secondary">
              Always confirm charger compatibility and electrical safety ratings before charging.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-line pt-6 text-xs text-ink-secondary sm:flex-row">
          <p>© {new Date().getFullYear()} ChargeShare. Peer-to-Peer EV Charging Platform.</p>
          <p>Charge Anywhere. Share Everywhere.</p>
        </div>
      </div>
    </footer>
  );
}
