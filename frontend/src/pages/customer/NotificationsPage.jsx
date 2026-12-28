import { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/format';
import { EmptyState, LoadingSpinner } from '../../components/common/Feedback';

export default function NotificationsPage() {
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.data.notifications || []);
      setUnreadCount(data.data.unreadCount || 0);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (_) {}
  };

  const markAll = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingSpinner label="Loading notifications..." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">Notifications</h2>
          <p className="text-sm text-ink-secondary">{unreadCount} unread updates</p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAll} className="btn-secondary text-xs">
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Booking updates, session alerts, reviews, and verification notices will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              onClick={() => !n.isRead && markRead(n._id)}
              className={`card cursor-pointer p-4 transition ${
                n.isRead ? 'bg-white' : 'border-brand-border bg-brand-soft/40'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    {!n.isRead && <span className="h-2 w-2 rounded-full bg-brand" />}
                    <h3 className="text-sm font-semibold text-ink">{n.title}</h3>
                  </div>
                  <p className="mt-1 text-sm text-ink-secondary">{n.message}</p>
                  <p className="mt-1.5 text-[11px] text-ink-secondary">{formatDateTime(n.createdAt)}</p>
                </div>
                <span className="badge border border-line bg-white text-[10px] uppercase text-ink-secondary">
                  {n.type}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
