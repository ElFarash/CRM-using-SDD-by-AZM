import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { listNotifications, markNotificationRead, type Notification } from './api';

export function NotificationBell() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNotifications = async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await listNotifications(token);
      setNotifications(res.items);
      setUnreadCount(res.unread_count);
    } catch (err: any) {
      setError(err.message || t('notifications.loadError'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleMarkRead = async (notification: Notification) => {
    if (!token) return;
    try {
      const updated = await markNotificationRead(token, notification.id, true);
      setNotifications(notifications.map((n) => (n.id === updated.id ? updated : n)));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch {
      // best-effort; leave state as-is on failure
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    handleMarkRead(notification);
    if (notification.ticket_id) {
      navigate(`/tickets/${notification.ticket_id}`);
      setIsOpen(false);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="relative rounded border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100"
      >
        {t('notifications.title')}
        {unreadCount > 0 && (
          <span className="absolute -end-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute end-0 z-10 mt-2 w-[90vw] max-w-80 rounded-lg border border-gray-200 bg-white shadow-lg">
          <div className="max-h-96 overflow-y-auto p-3">
            {error && <div className="rounded-md bg-red-50 p-2 text-xs text-red-700">{error}</div>}
            {isLoading ? (
              <p className="p-3 text-center text-sm text-gray-500">{t('notifications.loading')}</p>
            ) : notifications.length === 0 ? (
              <p className="p-3 text-center text-sm text-gray-500">{t('notifications.empty')}</p>
            ) : (
              <div className="flex flex-col gap-2">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`cursor-pointer rounded-md border p-2.5 text-sm ${
                      notification.is_read
                        ? 'border-gray-100 bg-white text-gray-500'
                        : 'border-blue-100 bg-blue-50 font-medium text-gray-900'
                    }`}
                  >
                    <div className="mb-0.5 text-xs font-semibold uppercase text-gray-400">
                      {t(`notifications.type.${notification.type}`)}
                    </div>
                    <div>{notification.message}</div>
                    <div className="mt-1 text-xs text-gray-400">
                      {new Date(notification.created_at).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
