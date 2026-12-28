import { Link } from 'react-router-dom';
import {
  MapPin,
  Zap,
  Clock,
  BadgeCheck,
  Star,
  Phone,
  MessageCircle,
  Heart,
  Car,
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { resolveAssetUrl } from '../../services/api';
import { formatCurrency, formatOperatingHours } from '../../utils/format';
import { buildWhatsAppUrl, buildTelUrl } from '../../utils/whatsapp';

export default function ChargingStationCard({
  station,
  isFavourite = false,
  onToggleFavourite,
  showFavouriteButton = false,
}) {
  const provider = station.providerId && typeof station.providerId === 'object' ? station.providerId : null;
  const coverImage = station.images && station.images.length > 0 ? resolveAssetUrl(station.images[0]) : '';
  const contactPhone = station.contact?.allowed
    ? station.contact.phoneDisplay
    : provider?.publicContactAllowed !== false
    ? provider?.contactNumber
    : null;
  const whatsappUrl = station.contact?.whatsappLink || buildWhatsAppUrl(contactPhone, station.facilityName);
  const telUrl = station.contact?.telLink || buildTelUrl(contactPhone);

  return (
    <article className="card-hover flex h-full flex-col overflow-hidden">
      {/* Header Image / Clean EV Graphic */}
      <div className="relative h-40 w-full overflow-hidden border-b border-line bg-gradient-to-br from-brand-soft via-white to-surface-secondary">
        {coverImage ? (
          <img
            src={coverImage}
            alt={station.facilityName}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-brand">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-brand-border bg-white shadow-soft">
              <Zap className="h-6 w-6 fill-brand/20 text-brand" />
            </div>
            <span className="text-xs font-medium text-ink-secondary">{station.facilityType}</span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <StatusBadge status={station.availabilityStatus} />
          {station.verificationStatus === 'verified' && (
            <span className="badge border border-green-200 bg-white/95 text-brand-dark shadow-sm">
              <BadgeCheck className="h-3.5 w-3.5 text-brand" />
              Verified
            </span>
          )}
        </div>

        {showFavouriteButton && onToggleFavourite && (
          <button
            onClick={() => onToggleFavourite(station._id)}
            className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border bg-white/95 shadow-sm transition ${
              isFavourite
                ? 'border-red-200 text-red-500'
                : 'border-line text-ink-secondary hover:text-red-500'
            }`}
            aria-label={isFavourite ? 'Remove from favourites' : 'Add to favourites'}
          >
            <Heart className={`h-4 w-4 ${isFavourite ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-ink">{station.facilityName}</h3>
            {provider?.businessName && (
              <p className="mt-0.5 truncate text-xs font-medium text-brand-dark">
                {provider.businessName}
              </p>
            )}
          </div>
          {station.reviewCount > 0 && (
            <div className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
              <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
              {station.averageRating.toFixed(1)}
            </div>
          )}
        </div>

        <p className="mt-2.5 flex items-start gap-1.5 text-xs text-ink-secondary">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
          <span className="line-clamp-2">
            {station.address}, {station.area}, {station.city} – <strong className="text-ink">{station.pinCode}</strong>
          </span>
        </p>

        {/* Key Specs */}
        <div className="mt-3.5 grid grid-cols-2 gap-2 rounded-xl border border-line bg-surface-secondary p-3">
          <div>
            <p className="text-[11px] text-ink-secondary">Power Output</p>
            <p className="text-sm font-bold text-ink">{station.powerKW} kW</p>
          </div>
          <div>
            <p className="text-[11px] text-ink-secondary">Price per kWh</p>
            <p className="text-sm font-bold text-brand">{formatCurrency(station.pricePerKWh)} / kWh</p>
          </div>
        </div>

        {/* Connectors */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {(station.connectorTypes || []).slice(0, 3).map((c) => (
            <span
              key={c}
              className="rounded-md border border-line bg-white px-2 py-0.5 text-[11px] font-medium text-ink"
            >
              {c}
            </span>
          ))}
          {(station.connectorTypes || []).length > 3 && (
            <span className="rounded-md border border-line bg-surface-secondary px-2 py-0.5 text-[11px] text-ink-secondary">
              +{station.connectorTypes.length - 3}
            </span>
          )}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-brand" />
            {formatOperatingHours(station.operatingHours)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Car className="h-3.5 w-3.5 text-brand" />
            {(station.supportedVehicles || []).slice(0, 2).join(', ')}
            {(station.supportedVehicles || []).length > 2 ? '…' : ''}
          </span>
        </div>

        {/* Actions */}
        <div className="mt-auto pt-4">
          <div className="grid grid-cols-2 gap-2">
            <Link
              to={`/charging/${station._id}`}
              className="btn-secondary px-3 py-2 text-xs"
            >
              View Details
            </Link>
            <Link
              to={`/charging/${station._id}#book`}
              className="btn-primary px-3 py-2 text-xs"
            >
              Book Now
            </Link>
          </div>

          {(whatsappUrl || telUrl) && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-green-200 bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand-dark transition hover:bg-green-100"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
              )}
              {telUrl && (
                <a
                  href={telUrl}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-brand hover:text-brand"
                >
                  <Phone className="h-3.5 w-3.5" />
                  Call Provider
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
