import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { MapPin } from 'lucide-react';
import { formatCurrency } from '../../utils/format';

/**
 * OpenStreetMap + Leaflet viewer.
 * ONLY displays facilities that have genuine registered coordinates (never fabricates locations).
 */
export default function StationMap({ stations = [], height = '360px', focusSingle = false }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);

  const mappedStations = stations.filter(
    (s) =>
      s?.locationCoordinates?.coordinates &&
      s.locationCoordinates.coordinates.length === 2 &&
      !Number.isNaN(s.locationCoordinates.coordinates[0]) &&
      !Number.isNaN(s.locationCoordinates.coordinates[1])
  );

  useEffect(() => {
    if (!containerRef.current || mappedStations.length === 0) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const first = mappedStations[0].locationCoordinates.coordinates;
    const map = L.map(containerRef.current, {
      center: [first[1], first[0]],
      zoom: focusSingle ? 14 : 11,
      scrollWheelZoom: false,
    });
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const bounds = [];
    mappedStations.forEach((st) => {
      const [lng, lat] = st.locationCoordinates.coordinates;
      bounds.push([lat, lng]);

      const markerIcon = L.divIcon({
        className: 'chargeshare-marker',
        html: `<div style="background:#16A34A;color:#fff;border:2px solid #fff;border-radius:9999px;width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;box-shadow:0 3px 10px rgba(0,0,0,0.22);">⚡</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const popupHtml = `
        <div style="font-family:Inter,sans-serif;min-width:180px;">
          <div style="font-weight:700;color:#111827;font-size:13px;">${st.facilityName}</div>
          <div style="color:#64748B;font-size:11px;margin-top:2px;">${st.area}, ${st.city} - ${st.pinCode}</div>
          <div style="color:#16A34A;font-weight:600;font-size:12px;margin-top:4px;">${st.powerKW} kW · ${formatCurrency(st.pricePerKWh)}/kWh</div>
          <a href="/charging/${st._id}" style="display:inline-block;margin-top:6px;color:#15803D;font-weight:600;font-size:12px;text-decoration:underline;">View Facility</a>
        </div>
      `;

      L.marker([lat, lng], { icon: markerIcon }).addTo(map).bindPopup(popupHtml);
    });

    if (!focusSingle && bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [mappedStations.map((s) => `${s._id}:${s.locationCoordinates.coordinates.join(',')}`).join('|'), focusSingle]);

  if (mappedStations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface-secondary p-8 text-center">
        <MapPin className="mb-2 h-7 w-7 text-brand" />
        <p className="text-sm font-medium text-ink">No GPS coordinates available for these results</p>
        <p className="mt-1 text-xs text-ink-secondary">
          Only verified provider-supplied coordinates are displayed on the map. Use the address and PIN code listed on each card.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
      <div ref={containerRef} style={{ height, width: '100%' }} />
      <div className="border-t border-line bg-surface-secondary px-4 py-2 text-xs text-ink-secondary">
        Showing {mappedStations.length} {mappedStations.length === 1 ? 'facility' : 'facilities'} with provider-supplied coordinates (OpenStreetMap).
      </div>
    </div>
  );
}
