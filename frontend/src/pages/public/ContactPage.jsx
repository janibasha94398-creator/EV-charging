import { useState } from 'react';
import { Mail, MapPin, ShieldCheck, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { getErrorMessage } from '../../services/api';
import { Link } from 'react-router-dom';

export default function ContactPage() {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info('Please log in to submit a support ticket or complaint.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/complaints', { subject, description });
      toast.success('Your message has been submitted to the ChargeShare admin team.');
      setSubject('');
      setDescription('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white py-14">
      <div className="container-page max-w-5xl">
        <div className="text-center">
          <span className="badge border border-brand-border bg-brand-soft text-brand-dark">Support</span>
          <h1 className="mt-3 text-4xl font-bold text-ink">Contact ChargeShare</h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Have a question about provider verification, bookings, or safety? Reach out to our team.
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="card p-5">
              <Mail className="h-5 w-5 text-brand" />
              <h3 className="mt-2 text-sm font-semibold text-ink">Email Support</h3>
              <p className="text-sm text-ink-secondary">support@chargeshare.in</p>
            </div>
            <div className="card p-5">
              <MapPin className="h-5 w-5 text-brand" />
              <h3 className="mt-2 text-sm font-semibold text-ink">Service Area</h3>
              <p className="text-sm text-ink-secondary">Peer-to-peer EV charging network across Indian states &amp; cities</p>
            </div>
            <div className="card border-brand-border bg-brand-soft/60 p-5">
              <ShieldCheck className="h-5 w-5 text-brand" />
              <h3 className="mt-2 text-sm font-semibold text-ink">Safety &amp; Moderation</h3>
              <p className="text-sm text-ink-secondary">
                Logged-in users can file complaints linked directly to bookings or facilities for immediate administrator review.
              </p>
            </div>
          </div>

          <div className="card p-6 lg:col-span-7">
            <h2 className="text-lg font-semibold text-ink">Send a Support Message / Complaint</h2>
            {!isAuthenticated && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                Please{' '}
                <Link to="/login" className="font-semibold underline">
                  log in
                </Link>{' '}
                to track your message and receive admin responses in your dashboard.
              </div>
            )}
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="label-text">Subject</label>
                <input
                  type="text"
                  required
                  className="input-field"
                  placeholder="How can we help?"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>
              <div>
                <label className="label-text">Message</label>
                <textarea
                  rows={5}
                  required
                  className="input-field"
                  placeholder="Include booking code or facility details if applicable..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <button type="submit" disabled={loading || !isAuthenticated} className="btn-primary">
                <Send className="h-4 w-4" />
                {loading ? 'Sending...' : 'Submit Message'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
