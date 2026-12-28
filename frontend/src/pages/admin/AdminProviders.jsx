import { useEffect, useState } from 'react';
import { Check, X, Ban, FileText, ShieldCheck } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import { EmptyState, LoadingSpinner } from '../../components/common/Feedback';
import { Modal } from '../../components/common/Modal';

export default function AdminProviders() {
  const toast = useToast();
  const [providers, setProviders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [reviewItem, setReviewItem] = useState(null);
  const [notes, setNotes] = useState('');
  const [verifyFacilities, setVerifyFacilities] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/providers', {
        params: statusFilter ? { status: statusFilter } : {},
      });
      setProviders(data.data.providers || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleAction = async (providerId, verificationStatus) => {
    setSubmitting(true);
    try {
      await api.patch(`/admin/providers/${providerId}/verification`, {
        verificationStatus,
        verificationNotes: notes,
        verifyFacilities: verificationStatus === 'approved' ? verifyFacilities : false,
      });
      toast.success(`Provider status updated to ${verificationStatus}.`);
      setReviewItem(null);
      setNotes('');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const viewDocument = async (filename) => {
    try {
      const res = await api.get(`/admin/documents/${encodeURIComponent(filename)}`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">Provider Verification &amp; Management</h2>
          <p className="text-sm text-ink-secondary">Review private submitted documents and approve, reject, or suspend providers.</p>
        </div>
        <select className="input-field w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="pending">Pending Review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading providers..." />
      ) : providers.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="No providers match this filter" />
      ) : (
        <div className="space-y-4">
          {providers.map((p) => (
            <div key={p._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-ink">{p.businessName}</h3>
                    <StatusBadge status={p.verificationStatus} />
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Owner: <strong className="text-ink">{p.userId?.name}</strong> ({p.userId?.email}) · Phone: {p.contactNumber}
                  </p>
                  <p className="text-xs text-ink-secondary">
                    {p.address}, {p.area}, {p.city}, {p.district}, {p.state} – <strong>{p.pinCode}</strong>
                  </p>
                </div>
                <button
                  onClick={() => {
                    setReviewItem(p);
                    setNotes(p.verificationNotes || '');
                    setVerifyFacilities(true);
                  }}
                  className="btn-outline-green px-4 py-2 text-xs"
                >
                  Review &amp; Decide
                </button>
              </div>

              {(p.verificationDocuments || []).length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                  {p.verificationDocuments.map((doc) => (
                    <button
                      key={doc._id}
                      onClick={() => viewDocument(doc.filePath)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-secondary px-3 py-1.5 text-xs font-medium text-ink hover:border-brand hover:text-brand"
                    >
                      <FileText className="h-3.5 w-3.5 text-brand" />
                      {doc.label || doc.documentType}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(reviewItem)}
        onClose={() => setReviewItem(null)}
        title={`Review Provider: ${reviewItem?.businessName}`}
        subtitle={`Current Status: ${reviewItem?.verificationStatus}`}
      >
        <div className="space-y-4">
          <div>
            <label className="label-text">Verification Notes / Feedback</label>
            <textarea
              rows={3}
              className="input-field"
              placeholder="Document review findings or reason for rejection/suspension..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={verifyFacilities}
              onChange={(e) => setVerifyFacilities(e.target.checked)}
              className="h-4 w-4 rounded border-line text-brand"
            />
            When approving, also mark this provider&apos;s pending charging facilities as Verified
          </label>

          <div className="grid grid-cols-3 gap-2 pt-2">
            <button disabled={submitting} onClick={() => handleAction(reviewItem._id, 'approved')} className="btn-primary text-xs">
              <Check className="h-4 w-4" /> Approve
            </button>
            <button disabled={submitting} onClick={() => handleAction(reviewItem._id, 'rejected')} className="btn-danger text-xs">
              <X className="h-4 w-4" /> Reject
            </button>
            <button disabled={submitting} onClick={() => handleAction(reviewItem._id, 'suspended')} className="btn-secondary text-xs">
              <Ban className="h-4 w-4" /> Suspend
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
