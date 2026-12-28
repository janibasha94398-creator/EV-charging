import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { User, Mail, Phone, Lock, Car, Zap } from 'lucide-react';
import Logo from '../../components/common/Logo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../services/api';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'provider' ? 'provider' : 'customer';

  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: initialRole,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        role: form.role, // Strictly 'customer' or 'provider'
      });
      toast.success('Account created successfully!');
      navigate(form.role === 'provider' ? '/provider/setup' : '/customer', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-surface-secondary px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="card p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <Link to="/">
              <Logo />
            </Link>
            <h1 className="mt-4 text-2xl font-bold text-ink">Create your ChargeShare account</h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Choose whether you want to charge your EV or share a charging facility.
            </p>
          </div>

          {/* Role Selection (Never includes Admin) */}
          <div className="mb-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setForm({ ...form, role: 'customer' })}
              className={`flex flex-col items-center gap-1.5 rounded-xl border p-3.5 text-center transition ${
                form.role === 'customer'
                  ? 'border-brand bg-brand-soft text-brand-dark'
                  : 'border-line bg-white text-ink-secondary hover:border-brand/40'
              }`}
            >
              <Car className="h-5 w-5" />
              <span className="text-sm font-semibold">EV Owner</span>
              <span className="text-[11px]">Find &amp; book chargers</span>
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, role: 'provider' })}
              className={`flex flex-col items-center gap-1.5 rounded-xl border p-3.5 text-center transition ${
                form.role === 'provider'
                  ? 'border-brand bg-brand-soft text-brand-dark'
                  : 'border-line bg-white text-ink-secondary hover:border-brand/40'
              }`}
            >
              <Zap className="h-5 w-5" />
              <span className="text-sm font-semibold">Provider</span>
              <span className="text-[11px]">Share your EV charger</span>
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label-text">Full Name</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
                <input
                  type="text"
                  required
                  className="input-field pl-10"
                  placeholder="e.g. Arjun Menon"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-text">Email Address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
                  <input
                    type="email"
                    required
                    className="input-field pl-10"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="label-text">Mobile Number (India)</label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
                  <input
                    type="tel"
                    required
                    className="input-field pl-10"
                    placeholder="10-digit number"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-text">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    className="input-field pl-10"
                    placeholder="Min. 8 characters"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="label-text">Confirm Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
                  <input
                    type="password"
                    required
                    className="input-field pl-10"
                    placeholder="Repeat password"
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading
                ? 'Creating Account...'
                : form.role === 'provider'
                ? 'Continue to Provider Setup'
                : 'Register as EV Owner'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-secondary">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-brand hover:underline">
              Login here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
