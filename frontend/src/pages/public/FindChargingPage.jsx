import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  MapPin,
  Map as MapIcon,
  LayoutGrid,
  Navigation,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import useDebounce from '../../hooks/useDebounce';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CONNECTOR_TYPES, VEHICLE_TYPES, INDIAN_STATES } from '../../utils/constants';
import ChargingStationCard from '../../components/charging/ChargingStationCard';
import StationMap from '../../components/map/StationMap';
import { CardSkeleton, EmptyState, Pagination } from '../../components/common/Feedback';

const INITIAL_FILTERS = {
  q: '',
  pinCode: '',
  state: '',
  district: '',
  city: '',
  area: '',
  vehicleType: '',
  connectorType: '',
  maxPrice: '',
  minPower: '',
  availability: '',
  verifiedOnly: false,
  minRating: '',
  sortBy: 'recommended',
};

export default function FindChargingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const toast = useToast();

  const [filters, setFilters] = useState({
    ...INITIAL_FILTERS,
    q: searchParams.get('q') || '',
    pinCode: searchParams.get('pinCode') || '',
    city: searchParams.get('city') || '',
    state: searchParams.get('state') || '',
  });
  const [page, setPage] = useState(1);
  const [stations, setStations] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [favIds, setFavIds] = useState(new Set());
  const [geoCoords, setGeoCoords] = useState(null);
  const [geoLoading, setGeoLoading] = useState(false);

  const debouncedQ = useDebounce(filters.q, 350);
  const debouncedCity = useDebounce(filters.city, 350);
  const debouncedArea = useDebounce(filters.area, 350);
  const debouncedDistrict = useDebounce(filters.district, 350);
  const debouncedPin = useDebounce(filters.pinCode, 300);

  const fetchStations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 12 };
      if (debouncedQ) params.q = debouncedQ;
      if (debouncedPin) params.pinCode = debouncedPin;
      if (filters.state) params.state = filters.state;
      if (debouncedDistrict) params.district = debouncedDistrict;
      if (debouncedCity) params.city = debouncedCity;
      if (debouncedArea) params.area = debouncedArea;
      if (filters.vehicleType) params.vehicleType = filters.vehicleType;
      if (filters.connectorType) params.connectorType = filters.connectorType;
      if (filters.maxPrice) params.maxPrice = filters.maxPrice;
      if (filters.minPower) params.minPower = filters.minPower;
      if (filters.availability) params.availability = filters.availability;
      if (filters.verifiedOnly) params.verifiedOnly = true;
      if (filters.minRating) params.minRating = filters.minRating;
      if (filters.sortBy && filters.sortBy !== 'recommended') params.sortBy = filters.sortBy;
      if (geoCoords) {
        params.lat = geoCoords.lat;
        params.lng = geoCoords.lng;
        params.radiusKm = 30;
      }

      const { data } = await api.get('/charging-points', { params });
      setStations(data.data.chargingPoints || []);
      setPagination(data.data.pagination || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [
    page,
    debouncedQ,
    debouncedPin,
    filters.state,
    debouncedDistrict,
    debouncedCity,
    debouncedArea,
    filters.vehicleType,
    filters.connectorType,
    filters.maxPrice,
    filters.minPower,
    filters.availability,
    filters.verifiedOnly,
    filters.minRating,
    filters.sortBy,
    geoCoords,
  ]);

  useEffect(() => {
    fetchStations();
  }, [fetchStations]);

  useEffect(() => {
    if (!isAuthenticated) {
      setFavIds(new Set());
      return;
    }
    api
      .get('/favourites')
      .then((res) => {
        const ids = new Set((res.data.data.favourites || []).map((f) => f.chargingPointId?._id));
        setFavIds(ids);
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const handleFilterChange = (key, value) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setGeoCoords(null);
    setPage(1);
    setSearchParams({});
  };

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setPage(1);
        setGeoLoading(false);
        toast.success('Filtering stations within 30 km with registered GPS coordinates.');
      },
      () => {
        setGeoLoading(false);
        toast.error('Unable to access your location. Search using city or PIN code instead.');
      },
      { timeout: 10000 }
    );
  };

  const handleToggleFavourite = async (chargingPointId) => {
    if (!isAuthenticated) {
      toast.info('Please log in to save favourite charging stations.');
      return;
    }
    try {
      if (favIds.has(chargingPointId)) {
        await api.delete(`/favourites/${chargingPointId}`);
        setFavIds((prev) => {
          const next = new Set(prev);
          next.delete(chargingPointId);
          return next;
        });
        toast.success('Removed from favourites.');
      } else {
        await api.post('/favourites', { chargingPointId });
        setFavIds((prev) => new Set(prev).add(chargingPointId));
        toast.success('Added to favourites.');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="bg-white py-10">
      <div className="container-page">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="text-3xl font-bold text-ink">Find EV Charging Facilities</h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Search live charging points by state, district, city, area, or 6-digit PIN code.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleUseGPS}
              disabled={geoLoading}
              className={`btn-secondary px-3.5 py-2 text-xs ${geoCoords ? 'border-brand bg-brand-soft text-brand-dark' : ''}`}
            >
              <Navigation className="h-3.5 w-3.5" />
              {geoLoading ? 'Locating...' : geoCoords ? 'GPS Active (30 km)' : 'Use GPS'}
            </button>
            <div className="inline-flex rounded-xl border border-line bg-surface-secondary p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === 'grid' ? 'bg-white text-brand shadow-soft' : 'text-ink-secondary'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Grid
              </button>
              <button
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === 'map' ? 'bg-white text-brand shadow-soft' : 'text-ink-secondary'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                Map
              </button>
            </div>
          </div>
        </div>

        {/* Primary Search Bar */}
        <div className="card mt-6 p-4">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
              <input
                type="text"
                className="input-field pl-10"
                placeholder="Facility name, area, city, or landmark..."
                value={filters.q}
                onChange={(e) => handleFilterChange('q', e.target.value)}
              />
            </div>
            <div className="relative md:col-span-3">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand" />
              <input
                type="text"
                maxLength={6}
                className="input-field pl-10"
                placeholder="PIN code (e.g. 682024)"
                value={filters.pinCode}
                onChange={(e) => handleFilterChange('pinCode', e.target.value.replace(/\D/g, ''))}
              />
            </div>
            <div className="md:col-span-3">
              <select
                className="input-field"
                value={filters.sortBy}
                onChange={(e) => handleFilterChange('sortBy', e.target.value)}
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="power_desc">Power: Highest First</option>
                <option value="rating_desc">Rating: Highest First</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <button
                onClick={() => setShowFilters((v) => !v)}
                className={`btn-secondary w-full ${showFilters ? 'border-brand bg-brand-soft text-brand-dark' : ''}`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </button>
            </div>
          </div>

          {/* Expanded Location & Equipment Filters */}
          {showFilters && (
            <div className="mt-4 border-t border-line pt-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="label-text text-xs">State</label>
                  <select
                    className="input-field"
                    value={filters.state}
                    onChange={(e) => handleFilterChange('state', e.target.value)}
                  >
                    <option value="">All States</option>
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-text text-xs">District</label>
                  <input
                    className="input-field"
                    placeholder="e.g. Ernakulam"
                    value={filters.district}
                    onChange={(e) => handleFilterChange('district', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label-text text-xs">City</label>
                  <input
                    className="input-field"
                    placeholder="e.g. Kochi"
                    value={filters.city}
                    onChange={(e) => handleFilterChange('city', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label-text text-xs">Area / Locality</label>
                  <input
                    className="input-field"
                    placeholder="e.g. Edappally"
                    value={filters.area}
                    onChange={(e) => handleFilterChange('area', e.target.value)}
                  />
                </div>

                <div>
                  <label className="label-text text-xs">Vehicle Type</label>
                  <select
                    className="input-field"
                    value={filters.vehicleType}
                    onChange={(e) => handleFilterChange('vehicleType', e.target.value)}
                  >
                    <option value="">All EV Types</option>
                    {VEHICLE_TYPES.map((vt) => (
                      <option key={vt} value={vt}>{vt}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-text text-xs">Connector Type</label>
                  <select
                    className="input-field"
                    value={filters.connectorType}
                    onChange={(e) => handleFilterChange('connectorType', e.target.value)}
                  >
                    <option value="">All Connectors</option>
                    {CONNECTOR_TYPES.map((ct) => (
                      <option key={ct} value={ct}>{ct}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-text text-xs">Max Price (₹ / kWh)</label>
                  <input
                    type="number"
                    min="1"
                    className="input-field"
                    placeholder="e.g. 15"
                    value={filters.maxPrice}
                    onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label-text text-xs">Min Power (kW)</label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    className="input-field"
                    placeholder="e.g. 7.4"
                    value={filters.minPower}
                    onChange={(e) => handleFilterChange('minPower', e.target.value)}
                  />
                </div>

                <div>
                  <label className="label-text text-xs">Availability</label>
                  <select
                    className="input-field"
                    value={filters.availability}
                    onChange={(e) => handleFilterChange('availability', e.target.value)}
                  >
                    <option value="">Any Status</option>
                    <option value="available">Available</option>
                    <option value="unavailable">Unavailable</option>
                    <option value="temporarily_closed">Temporarily Closed</option>
                  </select>
                </div>
                <div>
                  <label className="label-text text-xs">Minimum Rating</label>
                  <select
                    className="input-field"
                    value={filters.minRating}
                    onChange={(e) => handleFilterChange('minRating', e.target.value)}
                  >
                    <option value="">Any Rating</option>
                    <option value="4">4★ and above</option>
                    <option value="3">3★ and above</option>
                  </select>
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={filters.verifiedOnly}
                      onChange={(e) => handleFilterChange('verifiedOnly', e.target.checked)}
                      className="h-4 w-4 rounded border-line text-brand focus:ring-brand"
                    />
                    Verified facilities only
                  </label>
                </div>
                <div className="flex items-end justify-end">
                  <button onClick={resetFilters} className="btn-secondary w-full text-xs sm:w-auto">
                    <X className="h-3.5 w-3.5" />
                    Clear All
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Results Meta */}
        {!loading && !error && (
          <div className="mt-5 flex items-center justify-between text-xs text-ink-secondary">
            <span>
              Showing <strong className="text-ink">{stations.length}</strong>
              {pagination ? ` of ${pagination.total}` : ''} charging facilities
            </span>
            {geoCoords && (
              <button
                onClick={() => setGeoCoords(null)}
                className="font-semibold text-brand hover:underline"
              >
                Clear GPS filter
              </button>
            )}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Content */}
        <div className="mt-6">
          {loading ? (
            <CardSkeleton count={6} />
          ) : stations.length === 0 ? (
            <EmptyState
              icon={MapPin}
              title="No matching charging facilities found"
              description="Try widening your PIN code, clearing some filters, or searching another nearby city."
              action={
                <button onClick={resetFilters} className="btn-primary">
                  Reset Search Filters
                </button>
              }
            />
          ) : viewMode === 'map' ? (
            <div className="space-y-6">
              <StationMap stations={stations} height="460px" />
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {stations.map((st) => (
                  <ChargingStationCard
                    key={st._id}
                    station={st}
                    showFavouriteButton
                    isFavourite={favIds.has(st._id)}
                    onToggleFavourite={handleToggleFavourite}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {stations.map((st) => (
                <ChargingStationCard
                  key={st._id}
                  station={st}
                  showFavouriteButton
                  isFavourite={favIds.has(st._id)}
                  onToggleFavourite={handleToggleFavourite}
                />
              ))}
            </div>
          )}
        </div>

        <Pagination pagination={pagination} onPageChange={(p) => setPage(p)} />
      </div>
    </div>
  );
}
