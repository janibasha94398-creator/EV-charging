import { useState } from 'react';
import { Car, Plus, Trash2, Save } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { VEHICLE_TYPES, CONNECTOR_TYPES, INDIAN_STATES } from '../../utils/constants';

export default function CustomerProfile() {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: {
      state: user?.address?.state || '',
      district: user?.address?.district || '',
      city: user?.address?.city || '',
      area: user?.address?.area || '',
      pinCode: user?.address?.pinCode || '',
    },
  });
  const [saving, setSaving] = useState(false);

  const [vehicleForm, setVehicleForm] = useState({
    vehicleType: '4-Wheeler (Car)',
    brand: '',
    model: '',
    registrationNumber: '',
    batteryCapacityKWh: '',
    connectorType: 'Type 2 AC',
    isDefault: true,
  });
  const [addingVehicle, setAddingVehicle] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/users/profile', profile);
      setUser(data.data.user);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    setAddingVehicle(true);
    try {
      const { data } = await api.post('/users/vehicles', vehicleForm);
      setUser(data.data.user);
      setVehicleForm({
        vehicleType: '4-Wheeler (Car)',
        brand: '',
        model: '',
        registrationNumber: '',
        batteryCapacityKWh: '',
        connectorType: 'Type 2 AC',
        isDefault: false,
      });
      toast.success('EV added to your profile.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAddingVehicle(false);
    }
  };

  const handleDeleteVehicle = async (vehicleId) => {
    try {
      const { data } = await api.delete(`/users/vehicles/${vehicleId}`);
      setUser(data.data.user);
      toast.success('Vehicle removed.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h2 className="text-lg font-bold text-ink">Personal Information</h2>
        <p className="text-xs text-ink-secondary">Keep your contact and address information up to date.</p>

        <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Full Name</label>
              <input
                type="text"
                required
                className="input-field"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Email (read-only)</label>
              <input type="email" disabled className="input-field" value={user?.email || ''} />
            </div>
            <div>
              <label className="label-text">Phone Number</label>
              <input
                type="tel"
                required
                className="input-field"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">State</label>
              <select
                className="input-field"
                value={profile.address.state}
                onChange={(e) =>
                  setProfile({ ...profile, address: { ...profile.address, state: e.target.value } })
                }
              >
                <option value="">Select state</option>
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">District</label>
              <input
                className="input-field"
                value={profile.address.district}
                onChange={(e) =>
                  setProfile({ ...profile, address: { ...profile.address, district: e.target.value } })
                }
              />
            </div>
            <div>
              <label className="label-text">City</label>
              <input
                className="input-field"
                value={profile.address.city}
                onChange={(e) =>
                  setProfile({ ...profile, address: { ...profile.address, city: e.target.value } })
                }
              />
            </div>
            <div>
              <label className="label-text">Area / Locality</label>
              <input
                className="input-field"
                value={profile.address.area}
                onChange={(e) =>
                  setProfile({ ...profile, address: { ...profile.address, area: e.target.value } })
                }
              />
            </div>
            <div>
              <label className="label-text">PIN Code</label>
              <input
                maxLength={6}
                className="input-field"
                value={profile.address.pinCode}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    address: { ...profile.address, pinCode: e.target.value.replace(/\D/g, '') },
                  })
                }
              />
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </div>

      {/* EV Vehicles */}
      <div className="card p-6">
        <div className="flex items-center gap-2">
          <Car className="h-5 w-5 text-brand" />
          <h2 className="text-lg font-bold text-ink">My Electric Vehicles</h2>
        </div>
        <p className="text-xs text-ink-secondary">Saved EVs are auto-filled when you request a charging slot.</p>

        <div className="mt-4 space-y-3">
          {(user?.vehicles || []).length === 0 ? (
            <p className="text-sm text-ink-secondary">No vehicles added yet.</p>
          ) : (
            user.vehicles.map((v) => (
              <div
                key={v._id}
                className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-secondary p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-ink">
                      {v.brand} {v.model}
                    </p>
                    {v.isDefault && (
                      <span className="badge border border-brand-border bg-brand-soft text-brand-dark text-[10px]">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ink-secondary">
                    {v.vehicleType} · {v.connectorType || 'Standard'}
                    {v.batteryCapacityKWh ? ` · ${v.batteryCapacityKWh} kWh` : ''}
                    {v.registrationNumber ? ` · ${v.registrationNumber}` : ''}
                  </p>
                </div>
                <button
                  onClick={() => handleDeleteVehicle(v._id)}
                  className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                  aria-label="Remove vehicle"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAddVehicle} className="mt-6 border-t border-line pt-5">
          <h3 className="text-sm font-semibold text-ink">Add Another Vehicle</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label-text text-xs">EV Type</label>
              <select
                className="input-field"
                value={vehicleForm.vehicleType}
                onChange={(e) => setVehicleForm({ ...vehicleForm, vehicleType: e.target.value })}
              >
                {VEHICLE_TYPES.map((vt) => (
                  <option key={vt} value={vt}>{vt}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text text-xs">Brand</label>
              <input
                required
                className="input-field"
                placeholder="e.g. Tata / Ather"
                value={vehicleForm.brand}
                onChange={(e) => setVehicleForm({ ...vehicleForm, brand: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text text-xs">Model</label>
              <input
                required
                className="input-field"
                placeholder="e.g. Nexon EV / 450X"
                value={vehicleForm.model}
                onChange={(e) => setVehicleForm({ ...vehicleForm, model: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text text-xs">Connector Type</label>
              <select
                className="input-field"
                value={vehicleForm.connectorType}
                onChange={(e) => setVehicleForm({ ...vehicleForm, connectorType: e.target.value })}
              >
                {CONNECTOR_TYPES.map((ct) => (
                  <option key={ct} value={ct}>{ct}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text text-xs">Battery Capacity (kWh)</label>
              <input
                type="number"
                step="0.1"
                className="input-field"
                placeholder="e.g. 40.5"
                value={vehicleForm.batteryCapacityKWh}
                onChange={(e) => setVehicleForm({ ...vehicleForm, batteryCapacityKWh: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text text-xs">Registration No.</label>
              <input
                className="input-field uppercase"
                placeholder="KL07CX4021"
                value={vehicleForm.registrationNumber}
                onChange={(e) =>
                  setVehicleForm({ ...vehicleForm, registrationNumber: e.target.value.toUpperCase() })
                }
              />
            </div>
          </div>
          <button type="submit" disabled={addingVehicle} className="btn-outline-green mt-4 text-xs">
            <Plus className="h-4 w-4" />
            {addingVehicle ? 'Adding...' : 'Add Vehicle'}
          </button>
        </form>
      </div>
    </div>
  );
}
