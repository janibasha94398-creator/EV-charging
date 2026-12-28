import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, Upload, FileText, ShieldCheck } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { INDIAN_STATES } from '../../utils/constants';
import StatusBadge from '../../components/common/StatusBadge';
import { LoadingSpinner } from '../../components/common/Feedback';

export default function ProviderSetup({ mode = 'auto' }) {
  const { user, refreshUser, setProviderProfile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [existing, setExisting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [docUploading, setDocUploading] = useState(false);
  const [docType, setDocType] = useState('equipment_certificate');
  const [docLabel, setDocLabel] = useState('');
  const [docFiles, setDocFiles] = useState([]);

  const [form, setForm] = useState({
    businessName: '',
    description: '',
    contactNumber: user?.phone || '',
    publicContactAllowed: true,
    upiId: '',
    address: '',
    state: 'Kerala',
    district: '',
    city: '',
    area: '',
    pinCode: '',
  });

  useEffect(() => {
    if (user?.role === 'customer') {
      setLoading(false);
      return;
    }
    api
      .get('/providers/profile')
      .then((res) => {
        const p = res.data.data.provider;
        setExisting(p);
        setForm({
          businessName: p.businessName || '',
          description: p.description || '',
          contactNumber: p.contactNumber || '',
          publicContactAllowed: p.publicContactAllowed !== false,
          upiId: p.upiId || '',
          address: p.address || '',
          state: p.state || '',
          district: p.district || '',
          city: p.city || '',
          area: p.area || '',
          pinCode: p.pinCode || '',
        });
      })
      .catch(() => {
        setExisting(null);
      })
      .finally(() => setLoading(false));
  }, [user?.role]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (existing) {
        const { data } = await api.put('/providers/profile', form);
        setExisting(data.data.provider);
        setProviderProfile(data.data.provider);
        toast.success('Provider profile updated successfully.');
      } else {
        const { data } = await api.post('/providers/register', form);
        setExisting(data.data.provider);
        await refreshUser();
        toast.success('Provider profile created! It is now pending admin verification.');
        navigate('/provider/facilities/new');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDocUpload = async (e) => {
    e.preventDefault();
    if (!docFiles.length) {
      toast.error('Please select at least one document file.');
      return;
    }
    setDocUploading(true);
    try {
      const fd = new FormData();
      fd.append('documentType', docType);
      fd.append('label', docLabel || docType.replace(/_/g, ' '));
      docFiles.forEach((f) => fd.append('documents', f));
      const { data } = await api.post('/providers/documents', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setExisting((prev) => ({
        ...prev,
        verificationDocuments: data.data.verificationDocuments,
      }));
      setDocFiles([]);
      setDocLabel('');
      toast.success('Verification document(s) uploaded securely.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDocUploading(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading provider profile..." />;

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
          <div>
            <h2 className="text-xl font-bold text-ink">
              {existing ? 'Provider Profile' : 'Register Your Provider Profile'}
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {existing
                ? 'Manage your public business information, contact number, and location.'
                : 'Complete this form to list EV charging facilities and receive bookings.'}
            </p>
          </div>
          {existing && <StatusBadge status={existing.verificationStatus} />}
        </div>

        {existing?.verificationNotes && (
          <div className="mt-4 rounded-xl border border-brand-border bg-brand-soft p-3.5 text-xs text-brand-dark">
            <strong>Admin Review Note:</strong> {existing.verificationNotes}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-text">Provider / Business Display Name *</label>
              <input
                required
                className="input-field"
                placeholder="e.g. GreenDrive Home Hub"
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="label-text">Description</label>
              <textarea
                rows={3}
                className="input-field"
                placeholder="Describe your charging location, accessibility, parking, etc."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div>
              <label className="label-text">Contact Number (WhatsApp &amp; Calls) *</label>
              <input
                required
                type="tel"
                className="input-field"
                placeholder="10-digit Indian mobile number"
                value={form.contactNumber}
                onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
              />
            </div>

            <div>
              <label className="label-text">UPI ID (Optional, for direct payments)</label>
              <input
                className="input-field"
                placeholder="yourname@okaxis"
                value={form.upiId}
                onChange={(e) => setForm({ ...form, upiId: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={form.publicContactAllowed}
                  onChange={(e) => setForm({ ...form, publicContactAllowed: e.target.checked })}
                  className="h-4 w-4 rounded border-line text-brand focus:ring-brand"
                />
                Show WhatsApp and Call buttons on my public charging facility listings
              </label>
            </div>

            <div className="sm:col-span-2">
              <label className="label-text">Full Address *</label>
              <input
                required
                className="input-field"
                placeholder="House/Building number, street, landmark"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>

            <div>
              <label className="label-text">State *</label>
              <select
                required
                className="input-field"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
              >
                <option value="">Select state</option>
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">District *</label>
              <input
                required
                className="input-field"
                placeholder="e.g. Ernakulam"
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">City *</label>
              <input
                required
                className="input-field"
                placeholder="e.g. Kochi"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Area / Locality *</label>
              <input
                required
                className="input-field"
                placeholder="e.g. Edappally"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">PIN Code (6 digits) *</label>
              <input
                required
                maxLength={6}
                className="input-field"
                placeholder="e.g. 682024"
                value={form.pinCode}
                onChange={(e) => setForm({ ...form, pinCode: e.target.value.replace(/\D/g, '') })}
              />
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : existing ? 'Update Provider Profile' : 'Submit Provider Profile'}
          </button>
        </form>
      </div>

      {/* Private Verification Documents */}
      {existing && (
        <div className="card p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-brand" />
            <h3 className="text-lg font-bold text-ink">Verification Documents (Private)</h3>
          </div>
          <p className="mt-1 text-xs text-ink-secondary">
            Documents are stored privately and visible <strong>only</strong> to administrators during verification. Never exposed on public APIs.
          </p>

          {(existing.verificationDocuments || []).length > 0 && (
            <div className="mt-4 space-y-2">
              {existing.verificationDocuments.map((doc) => (
                <div
                  key={doc._id}
                  className="flex items-center justify-between rounded-xl border border-line bg-surface-secondary px-4 py-2.5 text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <FileText className="h-4 w-4 text-brand" />
                    <div>
                      <p className="font-medium text-ink">{doc.label || doc.documentType}</p>
                      <p className="text-[11px] uppercase text-ink-secondary">{doc.documentType.replace(/_/g, ' ')}</p>
                    </div>
                  </div>
                  <span className="badge border border-green-200 bg-brand-soft text-brand-dark text-[10px]">Uploaded</span>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleDocUpload} className="mt-5 grid gap-3 border-t border-line pt-4 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label className="label-text text-xs">Document Type</label>
              <select
                className="input-field"
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
              >
                <option value="equipment_certificate">Charger / Equipment Proof</option>
                <option value="property_permission">Property / Society Permission</option>
                <option value="electricity_bill">Electricity Bill (Address)</option>
                <option value="id_proof">ID Proof</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="sm:col-span-4">
              <label className="label-text text-xs">Label</label>
              <input
                className="input-field"
                placeholder="e.g. Wallbox Invoice"
                value={docLabel}
                onChange={(e) => setDocLabel(e.target.value)}
              />
            </div>
            <div className="sm:col-span-4">
              <label className="label-text text-xs">File(s) (PDF/JPG/PNG)</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                multiple
                className="input-field py-2 text-xs"
                onChange={(e) => setDocFiles(Array.from(e.target.files || []))}
              />
            </div>
            <div className="sm:col-span-12">
              <button type="submit" disabled={docUploading} className="btn-outline-green text-xs">
                <Upload className="h-4 w-4" />
                {docUploading ? 'Uploading...' : 'Upload Verification Document'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
