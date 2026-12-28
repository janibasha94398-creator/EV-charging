import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit3, Trash2, MapPin, Zap, Eye } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import { EmptyState, LoadingSpinner } from '../../components/common/Feedback';
import { formatCurrency } from '../../utils/format';

export default function ProviderFacilities() {
  const toast = useToast();
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/charging-points/my-facilities');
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

  const updateAvailability = async (id, availabilityStatus) => {
    try {
      await api.patch(`/charging-points/${id}/availability`, { availabilityStatus });
      setFacilities((prev) => prev.map((f) => (f._id === id ? { ...f, availabilityStatus } : f)));
      toast.success('Availability status updated.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeactivate = async (id) => {
    if (!window.confirm('Deactivate this charging facility listing?')) return;
    try {
      await api.delete(`/charging-points/${id}`);
      load();
      toast.success('Facility deactivated.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">My Charging Facilities</h2>
          <p className="text-sm text-ink-secondary">Manage availability, pricing, specs, and safety info.</p>
        </div>
        <Link to="/provider/facilities/new" className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Facility
        </Link>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your facilities..." />
      ) : facilities.length === 0 ? (
        <EmptyState
          icon={Zap}
          title="No facilities listed yet"
          description="Add your first EV charging facility with complete location, equipment, and safety details."
          action={<Link to="/provider/facilities/new" className="btn-primary">Add Charging Facility</Link>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {facilities.map((f) => (
            <div key={f._id} className={`card p-5 ${!f.isActive ? 'opacity-65 bg-surface-secondary' : ''}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={f.availabilityStatus} />
                    <StatusBadge status={f.verificationStatus} />
                    {!f.isActive && <span className="badge bg-slate-200 text-slate-700">Deactivated</span>}
                  </div>
                  <h3 className="mt-2 text-base font-bold text-ink">{f.facilityName}</h3>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-secondary">
                    <MapPin className="h-3.5 w-3.5 text-brand" />
                    {f.area}, {f.city} – {f.pinCode}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-base font-bold text-brand">{formatCurrency(f.pricePerKWh)}/kWh</p>
                  <p className="text-xs text-ink-secondary">{f.powerKW} kW · {f.chargingPointCount} bay(s)</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {(f.connectorTypes || []).map((c) => (
                  <span key={c} className="rounded-md border border-line bg-surface-secondary px-2 py-0.5 text-[11px] font-medium">
                    {c}
                  </span>
                ))}
              </div>

              {f.isActive && (
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                  <select
                    className="input-field w-auto py-1.5 text-xs"
                    value={f.availabilityStatus}
                    onChange={(e) => updateAvailability(f._id, e.target.value)}
                  >
                    <option value="available">Available</option>
                    <option value="unavailable">Unavailable</option>
                    <option value="temporarily_closed">Temporarily Closed</option>
                  </select>
                  <Link to={`/charging/${f._id}`} className="btn-secondary px-3 py-1.5 text-xs">
                    <Eye className="h-3.5 w-3.5" /> View
                  </Link>
                  <Link to={`/provider/facilities/${f._id}/edit`} className="btn-outline-green px-3 py-1.5 text-xs">
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </Link>
                  <button onClick={() => handleDeactivate(f._id)} className="btn-danger px-3 py-1.5 text-xs ml-auto">
                    <Trash2 className="h-3.5 w-3.5" /> Deactivate
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
