import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Save, ArrowLeft, ShieldCheck, Upload } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  CONNECTOR_TYPES,
  VEHICLE_TYPES,
  FACILITY_TYPES,
  INDIAN_STATES,
} from '../../utils/constants';
import { LoadingSpinner } from '../../components/common/Feedback';

export default function ProviderFacilityForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [imageFiles, setImageFiles] = useState([]);

  const [form, setForm] = useState({
    facilityName: '',
    description: '',
    facilityType: 'Residential',
    address: '',
    state: 'Kerala',
    district: '',
    city: '',
    area: '',
    pinCode: '',
    latitude: '',
    longitude: '',
    connectorTypes: ['Type 2 AC'],
    supportedVehicles: ['4-Wheeler (Car)'],
    powerKW: 7.4,
    pricePerKWh: 10,
    chargingPointCount: 1,
    parkingAvailable: true,
    parkingDetails: '',
    availabilityStatus: 'available',
    operatingHours: {
      openTime: '06:00',
      closeTime: '22:00',
      is24Hours: false,
    },
    safetyDetails: {
      equipmentType: '',
      chargerBrandModel: '',
      hasDedicatedCircuit: false,
      hasEarthing: false,
      hasRccbOrMcb: false,
      hasWeatherProtection: false,
      hasPropertyPermission: false,
      safetyNotes: '',
    },
  });

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/charging-points/${id}`)
      .then((res) => {
        const cp = res.data.data.chargingPoint;
        const coords = cp.locationCoordinates?.coordinates;
        setForm({
          facilityName: cp.facilityName || '',
          description: cp.description || '',
          facilityType: cp.facilityType || 'Residential',
          address: cp.address || '',
          state: cp.state || '',
          district: cp.district || '',
          city: cp.city || '',
          area: cp.area || '',
          pinCode: cp.pinCode || '',
          latitude: coords && coords.length === 2 ? String(coords[1]) : '',
          longitude: coords && coords.length === 2 ? String(coords[0]) : '',
          connectorTypes: cp.connectorTypes || [],
          supportedVehicles: cp.supportedVehicles || [],
          powerKW: cp.powerKW || 7.4,
          pricePerKWh: cp.pricePerKWh || 10,
          chargingPointCount: cp.chargingPointCount || 1,
          parkingAvailable: cp.parkingAvailable !== false,
          parkingDetails: cp.parkingDetails || '',
          availabilityStatus: cp.availabilityStatus || 'available',
          operatingHours: {
            openTime: cp.operatingHours?.openTime || '06:00',
            closeTime: cp.operatingHours?.closeTime || '22:00',
            is24Hours: Boolean(cp.operatingHours?.is24Hours),
          },
          safetyDetails: {
            equipmentType: cp.safetyDetails?.equipmentType || '',
            chargerBrandModel: cp.safetyDetails?.chargerBrandModel || '',
            hasDedicatedCircuit: Boolean(cp.safetyDetails?.hasDedicatedCircuit),
            hasEarthing: Boolean(cp.safetyDetails?.hasEarthing),
            hasRccbOrMcb: Boolean(cp.safetyDetails?.hasRccbOrMcb),
            hasWeatherProtection: Boolean(cp.safetyDetails?.hasWeatherProtection),
            hasPropertyPermission: Boolean(cp.safetyDetails?.hasPropertyPermission),
            safetyNotes: cp.safetyDetails?.safetyNotes || '',
          },
        });
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const toggleMulti = (field, val) => {
    setForm((prev) => {
      const exists = prev[field].includes(val);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((x) => x !== val) : [...prev[field], val],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.connectorTypes.length === 0) {
      toast.error('Please select at least one connector type.');
      return;
    }
    if (form.supportedVehicles.length === 0) {
      toast.error('Please select at least one supported EV type.');
      return;
    }
    if (!form.safetyDetails.equipmentType.trim()) {
      toast.error('Please describe your installed charging equipment for safety review.');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('facilityName', form.facilityName);
      fd.append('description', form.description);
      fd.append('facilityType', form.facilityType);
      fd.append('address', form.address);
      fd.append('state', form.state);
      fd.append('district', form.district);
      fd.append('city', form.city);
      fd.append('area', form.area);
      fd.append('pinCode', form.pinCode);
      fd.append('latitude', form.latitude);
      fd.append('longitude', form.longitude);
      fd.append('connectorTypes', JSON.stringify(form.connectorTypes));
      fd.append('supportedVehicles', JSON.stringify(form.supportedVehicles));
      fd.append('powerKW', form.powerKW);
      fd.append('pricePerKWh', form.pricePerKWh);
      fd.append('chargingPointCount', form.chargingPointCount);
      fd.append('parkingAvailable', form.parkingAvailable);
      fd.append('parkingDetails', form.parkingDetails);
      fd.append('availabilityStatus', form.availabilityStatus);
      fd.append('operatingHours', JSON.stringify(form.operatingHours));
      fd.append('safetyDetails', JSON.stringify(form.safetyDetails));
      imageFiles.forEach((file) => fd.append('images', file));

      if (isEdit) {
        await api.put(`/charging-points/${id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Charging facility updated successfully.');
      } else {
        await api.post('/charging-points', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Charging facility added! It is pending admin verification.');
      }
      navigate('/provider/facilities');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading facility details..." />;

  return (
    <div className="space-y-5">
      <Link to="/provider/facilities" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-brand">
        <ArrowLeft className="h-4 w-4" /> Back to My Facilities
      </Link>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="card p-6">
          <h2 className="text-lg font-bold text-ink">{isEdit ? 'Edit Charging Facility' : 'Add New Charging Facility'}</h2>
          <p className="mt-0.5 text-xs text-ink-secondary">Provide accurate information so EV owners can easily find and trust your facility.</p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Facility Name *</label>
              <input required className="input-field" placeholder="e.g. GreenDrive 7.4kW Carport" value={form.facilityName} onChange={(e) => setForm({ ...form, facilityName: e.target.value })} />
            </div>
            <div>
              <label className="label-text">Facility Type *</label>
              <select className="input-field" value={form.facilityType} onChange={(e) => setForm({ ...form, facilityType: e.target.value })}>
                {FACILITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Description</label>
              <textarea rows={3} className="input-field" placeholder="Access instructions, amenities, nearby landmarks..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
          </div>
        </div>

        {/* Location */}
        <div className="card p-6">
          <h3 className="text-base font-bold text-ink">Location Details</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-text">Full Address *</label>
              <input required className="input-field" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div>
              <label className="label-text">State *</label>
              <select required className="input-field" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })}>
                <option value="">Select state</option>
                {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text">District *</label>
              <input required className="input-field" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
            </div>
            <div>
              <label className="label-text">City *</label>
              <input required className="input-field" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div>
              <label className="label-text">Area / Locality *</label>
              <input required className="input-field" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
            </div>
            <div>
              <label className="label-text">PIN Code (6 digits) *</label>
              <input required maxLength={6} className="input-field" value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value.replace(/\D/g, '') })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-text">Latitude (optional)</label>
                <input type="number" step="any" className="input-field" placeholder="e.g. 10.0261" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} />
              </div>
              <div>
                <label className="label-text">Longitude (optional)</label>
                <input type="number" step="any" className="input-field" placeholder="e.g. 76.3083" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} />
              </div>
            </div>
          </div>
        </div>

        {/* Technical & Pricing */}
        <div className="card p-6">
          <h3 className="text-base font-bold text-ink">Charging Specifications &amp; Pricing</h3>

          <div className="mt-4">
            <label className="label-text">Available Connectors *</label>
            <div className="flex flex-wrap gap-2">
              {CONNECTOR_TYPES.map((ct) => {
                const active = form.connectorTypes.includes(ct);
                return (
                  <button
                    key={ct}
                    type="button"
                    onClick={() => toggleMulti('connectorTypes', ct)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      active ? 'border-brand bg-brand-soft text-brand-dark' : 'border-line bg-white text-ink-secondary'
                    }`}
                  >
                    {ct}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4">
            <label className="label-text">Supported EV Types *</label>
            <div className="flex flex-wrap gap-2">
              {VEHICLE_TYPES.map((vt) => {
                const active = form.supportedVehicles.includes(vt);
                return (
                  <button
                    key={vt}
                    type="button"
                    onClick={() => toggleMulti('supportedVehicles', vt)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      active ? 'border-brand bg-brand-soft text-brand-dark' : 'border-line bg-white text-ink-secondary'
                    }`}
                  >
                    {vt}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-4">
            <div>
              <label className="label-text">Power (kW) *</label>
              <input required type="number" min="0.5" max="500" step="0.1" className="input-field" value={form.powerKW} onChange={(e) => setForm({ ...form, powerKW: e.target.value })} />
            </div>
            <div>
              <label className="label-text">Price per kWh (₹) *</label>
              <input required type="number" min="1" max="200" step="0.5" className="input-field" value={form.pricePerKWh} onChange={(e) => setForm({ ...form, pricePerKWh: e.target.value })} />
            </div>
            <div>
              <label className="label-text">Charging Bays *</label>
              <input required type="number" min="1" max="50" className="input-field" value={form.chargingPointCount} onChange={(e) => setForm({ ...form, chargingPointCount: e.target.value })} />
            </div>
            <div>
              <label className="label-text">Availability</label>
              <select className="input-field" value={form.availabilityStatus} onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })}>
                <option value="available">Available</option>
                <option value="unavailable">Unavailable</option>
                <option value="temporarily_closed">Temporarily Closed</option>
              </select>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label-text">Opening Time</label>
              <input type="time" disabled={form.operatingHours.is24Hours} className="input-field" value={form.operatingHours.openTime} onChange={(e) => setForm({ ...form, operatingHours: { ...form.operatingHours, openTime: e.target.value } })} />
            </div>
            <div>
              <label className="label-text">Closing Time</label>
              <input type="time" disabled={form.operatingHours.is24Hours} className="input-field" value={form.operatingHours.closeTime} onChange={(e) => setForm({ ...form, operatingHours: { ...form.operatingHours, closeTime: e.target.value } })} />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                <input type="checkbox" checked={form.operatingHours.is24Hours} onChange={(e) => setForm({ ...form, operatingHours: { ...form.operatingHours, is24Hours: e.target.checked } })} className="h-4 w-4 rounded border-line text-brand" />
                Open 24 Hours
              </label>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink mb-2">
                <input type="checkbox" checked={form.parkingAvailable} onChange={(e) => setForm({ ...form, parkingAvailable: e.target.checked })} className="h-4 w-4 rounded border-line text-brand" />
                Parking Available
              </label>
              <input className="input-field" placeholder="e.g. Covered carport fits 1 SUV" value={form.parkingDetails} onChange={(e) => setForm({ ...form, parkingDetails: e.target.value })} />
            </div>
            <div>
              <label className="label-text flex items-center gap-1.5"><Upload className="h-4 w-4 text-brand" /> Facility Photographs (up to 5)</label>
              <input type="file" multiple accept=".jpg,.jpeg,.png,.webp" className="input-field py-2 text-xs" onChange={(e) => setImageFiles(Array.from(e.target.files || []))} />
            </div>
          </div>
        </div>

        {/* Mandatory Safety Details */}
        <div className="card border-brand-border p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-brand" />
            <h3 className="text-base font-bold text-ink">Equipment &amp; Electrical Safety Declaration *</h3>
          </div>
          <p className="mt-1 text-xs text-ink-secondary">
            Ordinary household plug sockets are not assumed safe for EV charging. Describe your dedicated charging setup accurately for verification.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Installed Charging Equipment *</label>
              <input required className="input-field" placeholder="e.g. 7.4 kW AC Smart Wallbox Charger" value={form.safetyDetails.equipmentType} onChange={(e) => setForm({ ...form, safetyDetails: { ...form.safetyDetails, equipmentType: e.target.value } })} />
            </div>
            <div>
              <label className="label-text">Brand / Model</label>
              <input className="input-field" placeholder="e.g. Tata Power EZ / Exicom / ABB" value={form.safetyDetails.chargerBrandModel} onChange={(e) => setForm({ ...form, safetyDetails: { ...form.safetyDetails, chargerBrandModel: e.target.value } })} />
            </div>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {[
              ['hasDedicatedCircuit', 'Dedicated EV charging circuit installed'],
              ['hasEarthing', 'Proper copper earthing verified'],
              ['hasRccbOrMcb', 'MCB / RCCB protection fitted'],
              ['hasWeatherProtection', 'Weatherproof / covered enclosure'],
              ['hasPropertyPermission', 'Owner / society permission obtained'],
            ].map(([key, label]) => (
              <label key={key} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-surface-secondary px-3.5 py-2.5 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={form.safetyDetails[key]}
                  onChange={(e) => setForm({ ...form, safetyDetails: { ...form.safetyDetails, [key]: e.target.checked } })}
                  className="h-4 w-4 rounded border-line text-brand"
                />
                {label}
              </label>
            ))}
          </div>

          <div className="mt-4">
            <label className="label-text">Additional Safety Notes</label>
            <textarea rows={2} className="input-field" placeholder="Electrician inspection details, IP rating, fire safety..." value={form.safetyDetails.safetyNotes} onChange={(e) => setForm({ ...form, safetyDetails: { ...form.safetyDetails, safetyNotes: e.target.value } })} />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Link to="/provider/facilities" className="btn-secondary">Cancel</Link>
          <button type="submit" disabled={saving} className="btn-primary px-6">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Register Facility'}
          </button>
        </div>
      </form>
    </div>
  );
}
