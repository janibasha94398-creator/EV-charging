import { useEffect, useState } from 'react';
import { Search, ShieldCheck, Ban, CheckCircle2, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import { LoadingSpinner } from '../../components/common/Feedback';
import { formatCurrency, formatDate } from '../../utils/format';

export function AdminUsers() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/users', { params: { role: role || undefined, q: q || undefined } });
      setUsers(data.data.users || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [role]);

  const toggleStatus = async (user) => {
    try {
      await api.patch(`/admin/users/${user._id}/status`, { isActive: !user.isActive });
      toast.success(`User ${user.isActive ? 'suspended' : 'reactivated'}.`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">User Accounts</h2>
          <p className="text-sm text-ink-secondary">Manage customers, providers, and suspend suspicious accounts.</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
            <input
              className="input-field pl-9 py-2 text-xs"
              placeholder="Search name/email..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load()}
            />
          </div>
          <select className="input-field w-auto py-2 text-xs" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All Roles</option>
            <option value="customer">Customers</option>
            <option value="provider">Providers</option>
            <option value="admin">Admins</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading accounts..." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-line bg-surface-secondary text-xs uppercase text-ink-secondary">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-surface-secondary/50">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ink">{u.name}</p>
                    <p className="text-xs text-ink-secondary">{u.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">{u.phone}</td>
                  <td className="px-4 py-3">
                    <span className="badge border border-line bg-surface-secondary uppercase text-[10px]">{u.role}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-secondary">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.isActive ? 'available' : 'suspended'} label={u.isActive ? 'Active' : 'Suspended'} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.role !== 'admin' && (
                      <button
                        onClick={() => toggleStatus(u)}
                        className={u.isActive ? 'btn-danger px-3 py-1 text-xs' : 'btn-outline-green px-3 py-1 text-xs'}
                      >
                        {u.isActive ? <><Ban className="h-3 w-3" /> Suspend</> : <><CheckCircle2 className="h-3 w-3" /> Activate</>}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AdminFacilities() {
  const toast = useToast();
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/charging-points');
      setFacilities(data.data.chargingPoints || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateFacility = async (id, payload) => {
    try {
      await api.patch(`/admin/charging-points/${id}/verification`, payload);
      toast.success('Facility updated.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading charging facilities..." />;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-ink">Charging Facilities Moderation</h2>
        <p className="text-sm text-ink-secondary">Verify equipment declarations or remove unsafe/fraudulent listings.</p>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[740px] text-left text-sm">
          <thead className="border-b border-line bg-surface-secondary text-xs uppercase text-ink-secondary">
            <tr>
              <th className="px-4 py-3">Facility</th>
              <th className="px-4 py-3">Provider</th>
              <th className="px-4 py-3">Specs</th>
              <th className="px-4 py-3">Verification</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {facilities.map((f) => (
              <tr key={f._id} className={!f.isActive ? 'opacity-60' : ''}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-ink">{f.facilityName}</p>
                  <p className="text-xs text-ink-secondary">{f.area}, {f.city} – {f.pinCode}</p>
                </td>
                <td className="px-4 py-3 text-xs">{f.providerId?.businessName}</td>
                <td className="px-4 py-3 text-xs">
                  {f.powerKW} kW · {formatCurrency(f.pricePerKWh)}/kWh
                  <p className="text-[11px] text-ink-secondary">{f.safetyDetails?.equipmentType}</p>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={f.verificationStatus} />
                  {!f.isActive && <span className="ml-1 badge bg-slate-200 text-slate-700 text-[10px]">Removed</span>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1.5">
                    {f.verificationStatus !== 'verified' && (
                      <button
                        onClick={() => updateFacility(f._id, { verificationStatus: 'verified' })}
                        className="btn-primary px-2.5 py-1 text-xs"
                      >
                        <ShieldCheck className="h-3 w-3" /> Verify
                      </button>
                    )}
                    <button
                      onClick={() => updateFacility(f._id, { isActive: !f.isActive })}
                      className={f.isActive ? 'btn-danger px-2.5 py-1 text-xs' : 'btn-outline-green px-2.5 py-1 text-xs'}
                    >
                      {f.isActive ? <><Trash2 className="h-3 w-3" /> Disable</> : 'Restore'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/bookings')
      .then((res) => setBookings(res.data.data.bookings || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading bookings..." />;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-ink">All Platform Bookings</h2>
        <p className="text-sm text-ink-secondary">Monitor reservations, completed units, and payment states.</p>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[740px] text-left text-sm">
          <thead className="border-b border-line bg-surface-secondary text-xs uppercase text-ink-secondary">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Facility</th>
              <th className="px-4 py-3">Slot</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {bookings.map((b) => (
              <tr key={b._id}>
                <td className="px-4 py-3 font-semibold text-brand text-xs">{b.bookingCode}</td>
                <td className="px-4 py-3 text-xs">{b.customerId?.name}</td>
                <td className="px-4 py-3 text-xs">{b.chargingPointId?.facilityName}</td>
                <td className="px-4 py-3 text-xs text-ink-secondary">{b.bookingDate} {b.startTime}–{b.endTime}</td>
                <td className="px-4 py-3 font-bold text-xs">{formatCurrency(b.finalCost ?? b.estimatedCost)}</td>
                <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
