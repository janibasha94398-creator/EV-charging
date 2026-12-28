import { useEffect, useState } from 'react';
import { Flag, Send } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import { EmptyState, LoadingSpinner } from '../../components/common/Feedback';
import { formatDateTime } from '../../utils/format';

export default function CustomerComplaints() {
  const toast = useToast();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/complaints/my-complaints');
      setComplaints(data.data.complaints || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/complaints', { subject, description });
      toast.success('Complaint submitted successfully.');
      setSubject('');
      setDescription('');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h2 className="text-lg font-bold text-ink">Submit a Complaint or Support Request</h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="label-text">Subject</label>
            <input
              required
              className="input-field"
              placeholder="Summarize the issue"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
          <div>
            <label className="label-text">Description</label>
            <textarea
              required
              rows={3}
              className="input-field"
              placeholder="Share details so the administrator can assist..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary">
            <Send className="h-4 w-4" />
            {submitting ? 'Submitting...' : 'Submit Complaint'}
          </button>
        </form>
      </div>

      <div>
        <h3 className="mb-3 text-base font-semibold text-ink">My Submitted Complaints</h3>
        {loading ? (
          <LoadingSpinner label="Loading complaints..." />
        ) : complaints.length === 0 ? (
          <EmptyState icon={Flag} title="No complaints submitted" description="Any issues you report will be tracked here with admin responses." />
        ) : (
          <div className="space-y-3">
            {complaints.map((c) => (
              <div key={c._id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-ink">{c.subject}</h4>
                    <p className="mt-1 text-sm text-ink-secondary">{c.description}</p>
                    <p className="mt-1.5 text-[11px] text-ink-secondary">{formatDateTime(c.createdAt)}</p>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
                {c.adminResponse && (
                  <div className="mt-3 rounded-xl border border-brand-border bg-brand-soft p-3 text-xs text-brand-dark">
                    <strong>Admin Response:</strong> {c.adminResponse}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
