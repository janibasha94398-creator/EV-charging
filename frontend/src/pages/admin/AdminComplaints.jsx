import { useEffect, useState } from 'react';
import { Flag } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import { EmptyState, LoadingSpinner } from '../../components/common/Feedback';
import { Modal } from '../../components/common/Modal';
import { formatDateTime } from '../../utils/format';

export default function AdminComplaints() {
  const toast = useToast();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);
  const [status, setStatus] = useState('resolved');
  const [adminResponse, setAdminResponse] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/complaints');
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

  const handleResolve = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/admin/complaints/${active._id}`, { status, adminResponse });
      toast.success('Complaint updated.');
      setActive(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading complaints..." />;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-ink">Complaints &amp; Safety Reports</h2>
        <p className="text-sm text-ink-secondary">Investigate user-reported issues and send official responses.</p>
      </div>

      {complaints.length === 0 ? (
        <EmptyState icon={Flag} title="No complaints found" />
      ) : (
        <div className="space-y-3">
          {complaints.map((c) => (
            <div key={c._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-ink">{c.subject}</h3>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="mt-1 text-sm text-ink-secondary">{c.description}</p>
                  <p className="mt-2 text-xs text-ink-secondary">
                    Reported by <strong className="text-ink">{c.customerId?.name}</strong> ({c.customerId?.email}) · {formatDateTime(c.createdAt)}
                    {c.chargingPointId?.facilityName ? ` · Facility: ${c.chargingPointId.facilityName}` : ''}
                  </p>
                  {c.adminResponse && (
                    <p className="mt-2 rounded-lg bg-brand-soft px-3 py-2 text-xs text-brand-dark">
                      <strong>Admin Response:</strong> {c.adminResponse}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => {
                    setActive(c);
                    setStatus(c.status === 'open' ? 'resolved' : c.status);
                    setAdminResponse(c.adminResponse || '');
                  }}
                  className="btn-outline-green px-3.5 py-1.5 text-xs"
                >
                  Respond / Update
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(active)} onClose={() => setActive(null)} title="Update Complaint" subtitle={active?.subject}>
        <form onSubmit={handleResolve} className="space-y-4">
          <div>
            <label className="label-text">Status</label>
            <select className="input-field" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="open">Open</option>
              <option value="in_review">In Review</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </div>
          <div>
            <label className="label-text">Admin Response</label>
            <textarea
              rows={4}
              required
              className="input-field"
              placeholder="Explain action taken..."
              value={adminResponse}
              onChange={(e) => setAdminResponse(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setActive(null)}>Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save Update'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
