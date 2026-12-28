import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Zap,
  ShieldCheck,
  Users,
  Wallet,
  Clock,
  CheckCircle2,
  ChevronDown,
  ArrowRight,
  Star,
  Building2,
  MessageCircle,
  AlertTriangle,
} from 'lucide-react';
import api from '../../services/api';
import ChargingStationCard from '../../components/charging/ChargingStationCard';
import { CardSkeleton } from '../../components/common/Feedback';

const FAQS = [
  {
    q: 'How does ChargeShare work?',
    a: 'EV owners search for nearby registered charging facilities by PIN code, area, or city. Once they find a suitable charger, they can view specifications, contact the provider directly via WhatsApp or phone, and request a booking slot online.',
  },
  {
    q: 'Can any ordinary household plug be listed on ChargeShare?',
    a: 'No. We prioritize electrical safety. Providers must describe their installed charging equipment, earthing, circuit breaker (MCB/RCCB) protection, and property permissions. Facilities only receive a Verified badge after platform review.',
  },
  {
    q: 'How is the charging cost calculated?',
    a: 'Total Charging Cost = Electricity Consumed (kWh) × Price per kWh. Before booking, you see an estimated cost based on your requested units. After charging completes, the provider records actual consumed units (clearly labeled as manual entry unless meter-verified).',
  },
  {
    q: 'How do payments work?',
    a: 'ChargeShare supports direct cash or UPI payment arrangements with UPI reference tracking inside each booking. The platform architecture is also prepared for future payment gateway integration.',
  },
  {
    q: 'Can I become both a customer and a provider?',
    a: 'Yes. Any registered EV owner can submit a provider profile and list one or multiple charging facilities, subject to admin verification.',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .get('/public/overview')
      .then((res) => {
        if (active) setOverview(res.data.data);
      })
      .catch(() => {
        if (active) setOverview(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (pinCode.trim()) params.set('pinCode', pinCode.trim());
    navigate(`/find-charging?${params.toString()}`);
  };

  const stats = overview?.stats;
  const featured = overview?.featuredFacilities || [];
  const testimonials = overview?.testimonials || [];

  return (
    <div className="bg-white">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden border-b border-line bg-gradient-to-b from-brand-soft/60 via-white to-white py-16 sm:py-24">
        <div className="container-page">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-border bg-white px-4 py-1.5 text-xs font-semibold text-brand-dark shadow-soft">
              <Zap className="h-3.5 w-3.5 fill-brand text-brand" />
              Peer-to-Peer EV Charging Network for India
            </span>

            <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Charge Anywhere.{' '}
              <span className="text-brand">Share Everywhere.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
              ChargeShare connects EV owners with verified homes, apartments, shops, and offices offering suitable EV charging facilities across India.
            </p>

            {/* Search Box */}
            <form
              onSubmit={handleSearch}
              className="mx-auto mt-9 max-w-2xl rounded-2xl border border-line bg-white p-2.5 shadow-card"
            >
              <div className="grid gap-2.5 sm:grid-cols-12">
                <div className="relative sm:col-span-5">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="City or area (e.g. Kochi, Adyar)"
                    className="input-field border-transparent bg-surface-secondary pl-10 focus:bg-white"
                  />
                </div>
                <div className="relative sm:col-span-4">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand" />
                  <input
                    type="text"
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="PIN Code (6 digits)"
                    className="input-field border-transparent bg-surface-secondary pl-10 focus:bg-white"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button type="submit" className="btn-primary h-full w-full py-2.5">
                    Search
                  </button>
                </div>
              </div>
            </form>

            {/* CTA Buttons */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link to="/find-charging" className="btn-primary px-6 py-3 text-sm">
                Find Charging Stations
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/become-provider" className="btn-outline-green px-6 py-3 text-sm">
                Become a Provider
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Real Platform Statistics (only from live MongoDB) */}
      <section className="border-b border-line bg-surface-secondary py-10">
        <div className="container-page">
          {stats ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
              {[
                { label: 'Charging Facilities', value: stats.totalFacilities, icon: Zap },
                { label: 'Verified Providers', value: stats.verifiedProviders, icon: ShieldCheck },
                { label: 'Registered EV Owners', value: stats.totalCustomers, icon: Users },
                { label: 'Completed Sessions', value: stats.completedSessions, icon: CheckCircle2 },
                { label: 'Cities Covered', value: stats.citiesCovered, icon: Building2 },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="card flex flex-col items-center p-5 text-center">
                    <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className="text-2xl font-bold text-ink">{stat.value}</p>
                    <p className="mt-0.5 text-xs font-medium text-ink-secondary">{stat.label}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center text-sm text-ink-secondary">
              {loading
                ? 'Loading live platform metrics from MongoDB...'
                : 'Live platform metrics will appear once the backend server and MongoDB database are connected.'}
            </div>
          )}
        </div>
      </section>

      {/* 3. How It Works */}
      <section className="bg-white py-16 sm:py-20">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">Simple Process</p>
            <h2 className="mt-2 text-3xl font-bold text-ink">How ChargeShare Works</h2>
            <p className="mt-2 text-sm text-ink-secondary">
              Three straightforward steps to find, book, and share reliable EV charging facilities.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Search by Location or PIN',
                desc: 'Filter facilities by state, district, city, area, PIN code, connector type, charging power, price, and availability.',
                icon: Search,
              },
              {
                step: '02',
                title: 'Contact & Book a Slot',
                desc: 'Check provider verification, safety details, and reviews. Reach out via WhatsApp or phone and request a time slot.',
                icon: MessageCircle,
              },
              {
                step: '03',
                title: 'Charge & Track Units',
                desc: 'Once accepted, complete your charging session. Costs are transparently calculated from kWh consumed × price per kWh.',
                icon: Zap,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="card relative p-6">
                  <span className="text-xs font-bold text-brand">STEP {item.step}</span>
                  <div className="mt-3 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-ink">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Featured Charging Facilities (real database records) */}
      <section className="border-y border-line bg-surface-secondary py-16 sm:py-20">
        <div className="container-page">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">Live Listings</p>
              <h2 className="mt-1 text-3xl font-bold text-ink">Featured Charging Facilities</h2>
              <p className="mt-1.5 text-sm text-ink-secondary">
                Loaded directly from registered ChargeShare providers in MongoDB.
              </p>
            </div>
            <Link to="/find-charging" className="btn-outline-green">
              View All Stations
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10">
            {loading ? (
              <CardSkeleton count={3} />
            ) : featured.length > 0 ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {featured.map((station) => (
                  <ChargingStationCard key={station._id} station={station} />
                ))}
              </div>
            ) : (
              <div className="card p-10 text-center">
                <Zap className="mx-auto h-8 w-8 text-brand" />
                <h3 className="mt-3 text-base font-semibold text-ink">No charging facilities listed yet</h3>
                <p className="mt-1 text-sm text-ink-secondary">
                  Be the first in your area to register a verified EV charging facility on ChargeShare.
                </p>
                <Link to="/become-provider" className="btn-primary mt-5">
                  List Your Charging Facility
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. Customer & Provider Benefits */}
      <section className="bg-white py-16 sm:py-20">
        <div className="container-page">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="card p-7">
              <span className="badge border border-brand-border bg-brand-soft text-brand-dark">For EV Owners</span>
              <h3 className="mt-3 text-2xl font-bold text-ink">Charge with confidence wherever you travel</h3>
              <ul className="mt-5 space-y-3 text-sm text-ink-secondary">
                {[
                  'Search exact PIN codes, neighbourhoods, cities, and districts.',
                  'Transparent per-kWh pricing with built-in cost estimator.',
                  'Direct WhatsApp and phone links to registered providers.',
                  'Track pending, confirmed, and completed charging bookings.',
                  'Save favourites, rate completed sessions, and submit complaints.',
                ].map((text) => (
                  <li key={text} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
              <Link to="/register" className="btn-primary mt-6">
                Create EV Owner Account
              </Link>
            </div>

            <div className="card border-brand-border bg-brand-soft/40 p-7">
              <span className="badge border border-brand-border bg-white text-brand-dark">For Charging Providers</span>
              <h3 className="mt-3 text-2xl font-bold text-ink">Turn your EV charger into a community resource</h3>
              <ul className="mt-5 space-y-3 text-sm text-ink-secondary">
                {[
                  'List one or multiple residential, office, or commercial chargers.',
                  'Set your own price per kWh, operating hours, and availability.',
                  'Accept or reject booking requests with double-booking protection.',
                  'Start and complete sessions with consumed unit recording.',
                  'Track estimated earnings, delivered kWh, and real reviews.',
                ].map((text) => (
                  <li key={text} className="flex items-start gap-2.5">
                    <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
              <Link to="/become-provider" className="btn-outline-green mt-6 bg-white">
                Register as a Provider
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Safety & Verification Section */}
      <section className="border-y border-line bg-surface-secondary py-16">
        <div className="container-page">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-white px-3 py-1 text-xs font-semibold text-brand-dark">
                <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                Safety & Verification First
              </div>
              <h2 className="mt-3 text-3xl font-bold text-ink">Structured safety review before Verified badges</h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                An ordinary household plug socket is <strong>not</strong> assumed to be a safe EV charging point. Every ChargeShare provider must declare their charging equipment, dedicated circuit, earthing, MCB/RCCB protection, and property permissions. Administrators review verification documents before issuing a verified status.
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {[
                  { icon: ShieldCheck, title: 'Admin Document Review', desc: 'Private verification docs reviewed securely by admins.' },
                  { icon: Clock, title: 'Double-Booking Guard', desc: 'Overlapping confirmed slots are blocked server-side.' },
                  { icon: AlertTriangle, title: 'Complaint Moderation', desc: 'Customers can flag unsafe or misleading listings.' },
                  { icon: Star, title: 'Verified Booking Reviews', desc: 'Only completed bookings can post ratings & feedback.' },
                ].map((f) => {
                  const Icon = f.icon;
                  return (
                    <div key={f.title} className="flex items-start gap-3 rounded-xl border border-line bg-white p-3.5">
                      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                      <div>
                        <p className="text-sm font-semibold text-ink">{f.title}</p>
                        <p className="text-xs text-ink-secondary">{f.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="card p-6">
                <h3 className="text-base font-semibold text-ink">Provider Safety Checklist</h3>
                <p className="mt-1 text-xs text-ink-secondary">Collected during every facility registration</p>
                <div className="mt-4 space-y-2.5 text-sm">
                  {[
                    'Dedicated EV charging circuit & wiring',
                    'Proper copper earthing installation',
                    'MCB / RCCB fault protection',
                    'Weather-protected enclosure / covered parking',
                    'Owner or society permission confirmed',
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-2.5 rounded-xl bg-surface-secondary px-3.5 py-2.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-brand" />
                      <span className="text-ink">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Real Testimonials (only shown when real review records exist) */}
      {testimonials.length > 0 && (
        <section className="bg-white py-16">
          <div className="container-page">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">Verified Feedback</p>
              <h2 className="mt-1 text-3xl font-bold text-ink">Recent EV Owner Reviews</h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Submitted directly by customers after completed charging sessions.
              </p>
            </div>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((rev) => (
                <div key={rev._id} className="card flex flex-col p-6">
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-secondary">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                  <div className="mt-4 border-t border-line pt-3">
                    <p className="text-sm font-semibold text-ink">{rev.customerId?.name || 'EV Owner'}</p>
                    <p className="text-xs text-ink-secondary">
                      {rev.chargingPointId?.facilityName} · {rev.chargingPointId?.city}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. FAQ Section */}
      <section className="border-t border-line bg-surface-secondary py-16">
        <div className="container-page max-w-3xl">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">Questions</p>
            <h2 className="mt-1 text-3xl font-bold text-ink">Frequently Asked Questions</h2>
          </div>

          <div className="mt-8 space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="card overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="text-sm font-semibold text-ink">{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-ink-secondary transition-transform ${
                        isOpen ? 'rotate-180 text-brand' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-line bg-surface-secondary/50 px-5 py-3.5 text-sm leading-relaxed text-ink-secondary">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
