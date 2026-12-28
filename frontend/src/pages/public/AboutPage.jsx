import { ShieldCheck, Zap, Users, Leaf } from 'lucide-react';
import CostCalculator from '../../components/booking/CostCalculator';

export default function AboutPage() {
  return (
    <div className="bg-white py-14">
      <div className="container-page space-y-12">
        <div className="mx-auto max-w-3xl text-center">
          <span className="badge border border-brand-border bg-brand-soft text-brand-dark">About ChargeShare</span>
          <h1 className="mt-4 text-4xl font-bold text-ink">Expanding EV Charging Access Through Community Sharing</h1>
          <p className="mt-4 text-base leading-relaxed text-ink-secondary">
            Across India, electric vehicle adoption is growing rapidly while public charging infrastructure is still expanding. ChargeShare bridges that gap by connecting EV owners with verified individuals and businesses who share suitable charging equipment.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Zap, title: 'Accessible', desc: 'Locate charging points down to exact areas and 6-digit PIN codes.' },
            { icon: ShieldCheck, title: 'Safety-Focused', desc: 'Admin verification reviews equipment details and permissions.' },
            { icon: Users, title: 'Role-Based', desc: 'Dedicated workflows for Customers, Providers, and Administrators.' },
            { icon: Leaf, title: 'Sustainable', desc: 'Better utilization of existing residential and solar EV chargers.' },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.title} className="card p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-ink">{c.title}</h3>
                <p className="mt-1.5 text-sm text-ink-secondary">{c.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mx-auto max-w-2xl">
          <CostCalculator defaultUnits={20} defaultPrice={10} />
        </div>
      </div>
    </div>
  );
}
