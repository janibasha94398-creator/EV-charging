import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Wallet,
  CalendarCheck,
  Zap,
  CheckCircle2,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function BecomeProviderPage() {
  const { isAuthenticated, user } = useAuth();

  const ctaPath = !isAuthenticated
    ? '/register?role=provider'
    : user?.role === 'provider'
    ? '/provider'
    : '/customer/become-provider';

  return (
    <div className="bg-white">
      <section className="border-b border-line bg-gradient-to-b from-brand-soft/60 to-white py-16 sm:py-20">
        <div className="container-page max-w-4xl text-center">
          <span className="badge border border-brand-border bg-white text-brand-dark">Provider Program</span>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            Share Your EV Charger &amp; <span className="text-brand">Earn Responsibly</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-ink-secondary">
            Homes, apartments, shops, hotels, and offices with dedicated EV charging equipment can join ChargeShare, manage bookings, and support India&apos;s electric mobility ecosystem.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to={ctaPath} className="btn-primary px-6 py-3">
              {user?.role === 'provider' ? 'Go to Provider Dashboard' : 'Register as a Provider'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/find-charging" className="btn-secondary px-6 py-3">
              Explore Active Stations
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="container-page">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Zap, title: 'Multiple Facilities', desc: 'Register and manage one or several charging locations under one account.' },
              { icon: Wallet, title: 'Set Your Tariff', desc: 'Choose your own price per kWh and track completed session earnings.' },
              { icon: CalendarCheck, title: 'Control Bookings', desc: 'Accept or reject requests and toggle availability anytime.' },
              { icon: ShieldCheck, title: 'Verified Trust', desc: 'Complete admin verification to display the official Verified badge.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-ink">{item.title}</h3>
                  <p className="mt-1.5 text-sm text-ink-secondary">{item.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-12 rounded-2xl border border-amber-200 bg-amber-50/60 p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
              <div>
                <h2 className="text-lg font-bold text-ink">Electrical Safety Requirement</h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Standard unverified household sockets are not automatically approved as EV charging points. Before listing a facility, providers must declare:
                </p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {[
                    'Installed EV charger / socket specification & brand',
                    'Dedicated electrical circuit & adequate wiring gauge',
                    'Proper earthing and MCB / RCCB protection',
                    'Weather protection and safe parking area',
                    'Owner, landlord, or housing society permission',
                    'Supporting verification documents for admin review',
                  ].map((req) => (
                    <div key={req} className="flex items-center gap-2 text-sm text-ink">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-brand" />
                      {req}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
