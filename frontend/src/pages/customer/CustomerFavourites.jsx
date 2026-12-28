import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import ChargingStationCard from '../../components/charging/ChargingStationCard';
import { CardSkeleton, EmptyState } from '../../components/common/Feedback';

export default function CustomerFavourites() {
  const toast = useToast();
  const [favourites, setFavourites] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/favourites');
      setFavourites(data.data.favourites || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRemove = async (chargingPointId) => {
    try {
      await api.delete(`/favourites/${chargingPointId}`);
      setFavourites((prev) => prev.filter((f) => f.chargingPointId?._id !== chargingPointId));
      toast.success('Removed from favourites.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-ink">Favourite Charging Stations</h2>
        <p className="text-sm text-ink-secondary">Quick access to your saved EV charging locations.</p>
      </div>

      {loading ? (
        <CardSkeleton count={3} />
      ) : favourites.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No favourite stations yet"
          description="Tap the heart icon on any charging station to save it here for quick booking later."
          action={<Link to="/find-charging" className="btn-primary">Browse Stations</Link>}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {favourites.map((fav) => (
            <ChargingStationCard
              key={fav._id}
              station={fav.chargingPointId}
              showFavouriteButton
              isFavourite
              onToggleFavourite={handleRemove}
            />
          ))}
        </div>
      )}
    </div>
  );
}
